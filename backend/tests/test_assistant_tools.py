from app.assistant.schemas import ToolCall, ToolName
from app.assistant.tools import run_tool
from app.db.models import ProjectStatus, SkillStrength
from app.knowledge import retrieval
from app.knowledge.schemas import Evidence, ProjectSummary, SkillEvidenceHit


async def test_one_readme_mention_is_enough_to_count_as_verified(monkeypatch):
    project = ProjectSummary(
        slug="auralis",
        name="Auralis",
        tagline=None,
        status=ProjectStatus.active,
        attribution=None,
        is_featured=True,
        repo_full_name=None,
        repo_url="https://github.com/aayush2724/Auralis",
        repo_is_private=False,
        demo_url=None,
    )
    readme = Evidence(url="https://github.com/aayush2724/Auralis/blob/abc/README.md", title="Auralis", kind="readme")
    hit = SkillEvidenceHit(project=project, skill="FastAPI", strength=SkillStrength.weak, evidence=[readme])

    async def hits(*_, **__):
        return [hit]

    monkeypatch.setattr(retrieval, "search_skill_evidence", hits)
    result = await run_tool(None, ToolCall(name=ToolName.search_skill_evidence, args={"skill": "FastAPI"}))
    evidence = result.items[-1]
    assert evidence.url == readme.url and evidence.status == "implemented"
    assert "weak" not in evidence.text  # visitors were told "weak evidence" about real work
