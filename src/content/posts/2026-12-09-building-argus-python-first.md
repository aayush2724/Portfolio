---
title: "Building Argus: Evidence-Driven Auditing on a Python-First Stack"
date: 2026-12-09
summary: How Argus verifies scanner findings against code evidence and why I moved the application scaffold to Python.
tags: [AI Engineering, AppSec, Backend Development, Python, FastAPI, PostgreSQL, HTMX]
series: Argus
---

**Argus** is an agentic application-security auditor I'm developing to make automated vulnerability reports more reliable. Static scanners can identify suspicious patterns quickly, and reviewing the false positives still takes time.

## The core idea

Argus combines deterministic security scanners with an LLM-assisted verification process. The verifier uses restricted, read-only repository tools to inspect context, gather evidence, and assess whether the source supports a finding. A deterministic validator checks the evidence behind the conclusion. Versioned findings and reports, a CLI and an MCP interface are part of the design.

I plan to evaluate the system using SastBench, focusing on precision, recall, Matthews correlation coefficient, and analysis cost. The initial feasibility work included inspecting the benchmark structure, validating offline preprocessing and analysis helpers, and preparing a more isolated execution strategy.

## Moving to a Python-first architecture

The original architecture used a React dashboard, a Node.js and Express API, PostgreSQL, and a Python analysis engine. Running two ecosystems added integration and dependency maintenance. The repository incident gave me another reason to reduce the supply-chain surface.

I redesigned the application around:

- FastAPI and Pydantic for the backend.
- Jinja2 and HTMX for the dashboard.
- PostgreSQL for durable application state.
- SQLAlchemy and Alembic for persistence.
- An independent Python worker for background processing.
- uv for dependency management.

I deferred Redis and Celery until actual scalability requirements justify them. I recorded the decision in ADR-003, removed the obsolete TypeScript and npm scaffolding, and established the initial Python application structure. The research objectives, security boundaries and evaluation methodology carried through the migration.

## What I want Argus to explain

- What the suspected vulnerability is.
- Which code supports the finding.
- Why the relevant execution path matters.
- What evidence is missing.
- How confident the system should be in its conclusion.

Argus is still under development. The next milestone is a verified local environment that lets me continue implementing it while keeping untrusted repository analysis separate from the rest of the system.
