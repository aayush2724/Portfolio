---
title: "Building Argus: Evidence-Driven Auditing on a Python-First Stack"
date: 2026-12-11
summary: How Argus verifies scanner findings against code evidence and why I moved the application scaffold to Python.
tags: [AI Engineering, AppSec, Backend Development, Python, FastAPI, PostgreSQL, HTMX]
series: Argus
---

**Argus** is an agentic application-security auditor I'm developing to make automated vulnerability reports more reliable. Static scanners can identify suspicious patterns quickly, and reviewing the false positives still takes time.

## The report I want to read

Imagine two reports about the same line of code. The first gives it a severity and a paragraph of confident prose. The second points to the exact revision, identifies the assumption behind the warning and tells me which part of that assumption it couldn’t check.

I can work with the second report even if its conclusion turns out to be wrong. I know what to read next. If the code changes tomorrow, I can also tell whether the evidence still describes the version in front of me.

That’s the standard I want to hold Argus to. A well-written explanation can still leave the person reviewing it with all the original work.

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

## One scan, two clocks

The dashboard should be able to acknowledge a request quickly. The worker might still be busy when the user closes the tab. Moving both pieces to Python simplified how I describe the scan, but it left a question about who owns the work if a process disappears.

PostgreSQL was already going to keep the application’s records. Before adding a second service to coordinate jobs, I wanted to see how far I could get by keeping the job beside the report it produces. That became the next design decision.

## What I want Argus to explain

- What the suspected vulnerability is.
- Which code supports the finding.
- Why the relevant execution path matters.
- What evidence is missing.
- How confident the system should be in its conclusion.

Argus is still under development. The next milestone is a verified local environment that lets me continue implementing it while keeping untrusted repository analysis separate from the rest of the system.
