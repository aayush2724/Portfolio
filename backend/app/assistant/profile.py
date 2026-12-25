"""The owner's public profile, as the site states it. Items that the
repositories cannot confirm are labelled as portfolio claims so the
assistant phrases them as such."""

from __future__ import annotations

SITE_URL = "https://aayush-2724.vercel.app"

PROFILE_ITEMS: list[dict[str, str]] = [
    {
        "title": "Who",
        "text": (
            "Aayush Kumar — Computer Science undergraduate (B.E.) at The National Institute of Engineering, Mysore, "
            "based in Bengaluru. Focus: AI/ML, LLM applications and agentic AI, RAG systems, LangGraph, backend and "
            "full-stack engineering, REST APIs, database architecture, distributed systems, data structures and "
            "algorithms, software architecture, cybersecurity."
        ),
        "url": f"{SITE_URL}/#about",
    },
    {
        "title": "Roles",
        "text": (
            "President of the OWASP student chapter at NIE (leads the core team, runs security workshops; the "
            "chapter website was a team build). Backend & AI intern at HSH Technologies, building Translog, an "
            "LLM-assisted air-freight quotation desk (FastAPI, Redis + RQ, Playwright) that is live for client mailboxes, "
            "and Sunwai, a Telegram bot for advocates that is still being tested."
        ),
        "url": f"{SITE_URL}/#journey",
    },
    {
        "title": "Translog (internship project: site copy only)",
        "text": (
            "As the portfolio's timeline and Now page describe it: at HSH Technologies Aayush is building Translog, "
            "an LLM-assisted air-freight quotation desk that is live for two client mailboxes. It is built on "
            "FastAPI, with a Redis + RQ job pipeline, Playwright rate automation and a hand-labelled LLM "
            "evaluation harness. The code is public at github.com/aayush2724/Translog, but the assistant has "
            "only the site's own descriptions, not the architecture details, code or metrics."
        ),
        "url": f"{SITE_URL}/#journey",
    },
    {
        "title": "Sunwai (internship project: site copy only)",
        "text": (
            "At HSH Technologies Aayush is building Sunwai, a Telegram bot that alerts advocates when a court is close "
            "to reaching their case. It reads the Gujarat High Court's cause list PDF (about 840 pages) and follows the "
            "court's live display board. It uses Python, pdfplumber, SQLAlchemy and python-telegram-bot. It is still "
            "being tested, is not public yet and is not connected to the High Court. The blog post explains how it works."
        ),
        "url": f"{SITE_URL}/blog/building-sunwai-a-court-display-board-tracker",
    },
    {
        "title": "Argus (in progress: site copy only)",
        "text": (
            "Argus is an application security auditor Aayush is building to check scanner alerts against source code. "
            "So far it takes a sealed snapshot of a test repository and scans it with a pinned version of Semgrep in a "
            "sandbox. Reports come next, then a verifier that examines the code around each finding; those parts are "
            "not built yet. It uses Python, FastAPI and Semgrep. The code is public at github.com/aayush2724/Argus."
        ),
        "url": f"{SITE_URL}/work/argus",
    },
    {
        "title": "Skills (as listed on the site)",
        "text": (
            "Languages: Python, C++, Java, JavaScript, TypeScript, SQL, Bash. Backend and data: FastAPI, Node.js, "
            "Express, REST APIs, WebSockets, Server-Sent Events, PostgreSQL, Redis, MongoDB, RQ, JWT, OAuth 2.0, Nginx. "
            "AI: LangChain, LangGraph, RAG, embeddings, FAISS, Hugging Face Transformers, Gemini and Groq APIs, LLM "
            "evaluation, PyTorch, OpenCV. Frontend: React, Next.js, Tailwind CSS, Three.js, GSAP. Tooling: Docker, "
            "Linux, Git, GitHub Actions, Playwright, Railway, Render, Vercel, Firebase, Postman."
        ),
        "url": f"{SITE_URL}/#skills",
    },
    {
        "title": "AI and ML projects",
        "text": (
            "Checked against the public code on 24 December 2026. Main projects: Auralis (co-built), a sales assistant "
            "built on LangGraph that uses Gemini and searches a document knowledge base with FAISS; Translog (at HSH "
            "Technologies), where a language model turns shipment emails into the details an air-freight quote needs "
            "and a person approves each quote; and this site's assistant, which answers from stored project facts and "
            "cites its sources. In progress: Argus, whose AI reviewer is planned but not built yet. Projects with a "
            "smaller AI feature: AlgoVision, where a language model explains steps and looks for bugs in code; "
            "MindFlow (co-built), where Gemini writes short suggestions from a student's check-ins; and MedVerify, "
            "which reads documents with OCR and spaCy but decides with rules, not a model."
        ),
        "url": "https://github.com/aayush2724?tab=repositories",
    },
    {
        "title": "Links",
        "text": (
            "GitHub github.com/aayush2724 · LinkedIn linkedin.com/in/aayush2724 · Email aayush2615@gmail.com · "
            f"Resume {SITE_URL}/resume.pdf. Open to remote internships and freelance work."
        ),
        "url": f"{SITE_URL}/#contact",
    },
    {
        "title": "Hackathons (as stated on the portfolio; not verifiable from repositories)",
        "text": (
            "3rd place at ThinkRoot x Vortex'26 (NIT Trichy) with LeadForge, a B2B lead scoring pipeline, "
            "with teammate Kaki Harshita as team Panic-At-The-Deadline; further hackathon participations are "
            "listed on the site's Achievements section."
        ),
        "url": f"{SITE_URL}/#achievements",
    },
]
