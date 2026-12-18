---
title: "A Fresh Start: Rebuilding My Development Environment on CachyOS"
date: 2026-12-10
summary: Rebuilding a Linux workstation selectively after a repository security investigation.
tags: [Linux, Developer Experience, Security, CachyOS]
series: Incident & recovery
---

After a recent security investigation involving my development repositories, I decided to rebuild my local environment from scratch. I moved to **CachyOS**, an Arch-based Linux distribution, and started setting up my development workflow again.

## Why I chose a fresh installation

I wanted a clean starting point where I could control which applications, extensions, credentials, and project configurations were introduced. I began with a minimal environment and rebuilt it selectively.

## My new setup

My workstation is an ASUS TUF Gaming laptop with 16 GB RAM and a GTX 1650, connected to a 27-inch 1440p external monitor.

I'm building a workspace for:

- Backend engineering with Node.js, Python, and Java.
- AI/ML projects and application-security research.
- Git and GitHub development workflows.
- Containerized testing with appropriate isolation.
- Coding agents such as Claude Code and Codex.

I also spent time customizing my desktop across both screens, aiming for a consistent, minimal interface.

## Security comes first

- Install development tools from trusted sources.
- Verify repository revisions before executing code.
- Review build scripts and dependencies.
- Avoid automatically restoring untrusted extensions or configurations.
- Separate security investigations from normal development.
- Grant coding agents only the access they actually need.

I'm also being more deliberate about when I use containers. Their isolation depends on which host permissions they receive.

## Moving forward

The next milestone is restoring my project workflow safely, beginning with static verification of my Portfolio and Argus repositories. This rebuild is an opportunity to make security a normal part of how I develop, test, and ship software.
