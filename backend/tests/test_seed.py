import asyncio
import copy

from sqlalchemy import func, select

from app.db.models import FactStatus, FactType, KnowledgeVersion, Project, ProjectKnowledge, ProjectSource, SourceKind
from app.knowledge import retrieval
from app.knowledge.ingest import ingest_readme
from app.knowledge.seed import seed_all, seed_if_changed
from tests.conftest import mock_repo


async def test_seed_creates_projects_and_claimed_facts(db, seed_data):
    totals = await seed_all(db, seed_data)
    assert totals["projects"] == len(seed_data["projects"])
    projects = (await db.execute(select(Project))).scalars().all()
    assert {p.slug for p in projects} == {r["slug"] for r in seed_data["projects"]}

    auralis = next(p for p in projects if p.slug == "auralis")
    assert auralis.repo_full_name == "aayush2724/Auralis"
    assert auralis.attribution is not None and auralis.attribution.value == "co_built"
    facts = (
        (await db.execute(select(ProjectKnowledge).where(ProjectKnowledge.project_id == auralis.id))).scalars().all()
    )
    assert facts and all(f.status == FactStatus.claimed for f in facts)
    techs = {f.key for f in facts if f.fact_type == FactType.technology}
    assert "fastapi" in techs and "langgraph" in techs
    # Every claim cites the portfolio data file it came from.
    assert all(
        any(e["url"].startswith("https://github.com/aayush2724/Portfolio/blob/") for e in f.evidence) for f in facts
    )
    sources = (await db.execute(select(ProjectSource).where(ProjectSource.project_id == auralis.id))).scalars().all()
    assert {s.kind for s in sources} == {SourceKind.portfolio_copy}

    # Candidates (on GitHub, not on the site) are present but marked.
    vetra = next(p for p in projects if p.slug == "vetra")
    assert vetra.status.value == "candidate"
    checkmate = next(p for p in projects if p.slug == "checkmate")
    assert checkmate.repo_full_name is None


async def test_seed_is_idempotent(db, seed_data):
    await seed_all(db, seed_data)
    versions_before = (await db.execute(select(func.count()).select_from(KnowledgeVersion))).scalar_one()
    totals = await seed_all(db, seed_data)
    versions_after = (await db.execute(select(func.count()).select_from(KnowledgeVersion))).scalar_one()
    assert totals["facts_changed"] == 0
    assert versions_before == versions_after
    assert (await db.execute(select(func.count()).select_from(Project))).scalar_one() == len(seed_data["projects"])


async def test_what_the_site_drops_disappears_for_visitors_but_keeps_its_history(
    db, seed_data, github_mock, gh, auralis_readme
):
    old = copy.deepcopy(seed_data)
    auralis = next(r for r in old["projects"] if r["slug"] == "auralis")
    auralis["project"]["tags"] += ["AWS Lambda", "Kubernetes"]
    auralis["caseStudy"]["approach"]["keyFeatures"] += ["Zero-shot classifier"]
    await seed_all(db, old)
    project = (await db.execute(select(Project).where(Project.slug == "auralis"))).scalar_one()
    # The README confirms one of the two technologies, so dropping it from the site must not hide it.
    readme = auralis_readme + "\n## Tech Stack\n- **Infrastructure:** Kubernetes\n"
    mock_repo(github_mock, "aayush2724/Auralis", head_sha="abc", readme=readme)
    await ingest_readme(db, project, gh)
    await db.commit()
    before = await retrieval.get_project(db, "auralis")
    assert {"AWS Lambda", "Kubernetes"} <= set(before.technologies)

    await seed_all(db, seed_data)
    after = await retrieval.get_project(db, "auralis")
    assert "AWS Lambda" not in after.technologies and "Kubernetes" in after.technologies
    assert "Zero-shot classifier" not in {f.value["text"] for f in after.facts["feature"]}
    assert not await retrieval.search_skill_evidence(db, "AWS Lambda")
    # Nothing the site still says went missing.
    assert set(after.technologies) == set(before.technologies) - {"AWS Lambda"}

    row = (
        await db.execute(
            select(ProjectKnowledge).where(
                ProjectKnowledge.project_id == project.id, ProjectKnowledge.key == "aws-lambda"
            )
        )
    ).scalar_one()
    assert row.evidence == [] and row.current_version == 2
    versions = (
        (await db.execute(select(KnowledgeVersion).where(KnowledgeVersion.knowledge_id == row.id))).scalars().all()
    )
    assert {bool(v.evidence) for v in versions} == {True, False}


async def test_a_start_only_loads_a_seed_that_changed(db, seed_data):
    assert await seed_if_changed(db, seed_data) is True
    assert await seed_if_changed(db, {**seed_data, "generatedAt": "later"}) is False
    changed = copy.deepcopy(seed_data)
    changed["projects"][0]["tagline"] = "A new tagline"
    assert await seed_if_changed(db, changed) is True
    assert (await retrieval.list_projects(db))[0].tagline == "A new tagline"
    assert await seed_if_changed(db, seed_data) is True  # rolling a deploy back brings its copy back


async def _start(monkeypatch, **settings):
    from app import main

    for name, value in settings.items():
        monkeypatch.setattr(main.get_settings(), name, value)
    app = main.create_app()
    return app.router.lifespan_context(app)


async def test_a_deploy_brings_its_own_project_facts(db, monkeypatch):
    async with await _start(monkeypatch, seed_on_start=True):
        for _ in range(100):
            if await retrieval.list_projects(db):
                break
            await asyncio.sleep(0.1)
        assert {"translog", "argus"} <= {p.slug for p in await retrieval.list_projects(db)}


async def test_a_failing_seed_does_not_stop_the_app(db, monkeypatch):
    async with await _start(monkeypatch, seed_on_start=True, seed_file="no-such-file.json"):
        await asyncio.sleep(0)
        assert await retrieval.list_projects(db) == []


async def test_a_local_run_leaves_the_database_alone(db, monkeypatch):
    async with await _start(monkeypatch):
        await asyncio.sleep(0.2)
        assert await retrieval.list_projects(db) == []
