---
title: "A Fresh Start: Rebuilding My Development Environment on CachyOS"
date: 2026-12-10
summary: Rebuilding a Linux workstation selectively after a repository security investigation.
tags: [Linux, Developer Experience, Security, CachyOS]
series: Incident & recovery
---

The tempting part of a fresh install is the moment you can bring back all your old settings. After the repository investigation, that was the step I most wanted to slow down.

A colour scheme is easy to recognise. An editor extension can start doing work the moment a project opens. Restoring both from the same backup would make the desktop feel familiar before I knew what was running on it. I moved to **CachyOS**, an Arch-based Linux distribution, and started setting up my development workflow again.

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

## The first project I open

Take a Python repository. There are several milestones between being able to *read* it and being able to work on it normally. I can inspect the tracked files, review the dependency list and understand the startup configuration before I ask a tool to install anything. Running the tests comes later. Giving the application credentials is another decision again.

That order gave me a practical way to think about the rebuild. If I only need to read a file, there’s no reason that session needs access to my deployment accounts. If I’m reviewing a project, I want to know which conveniences the editor might turn on for me.

The external monitor makes a good place for a diff beside the source it refers to. Getting the two screens to feel consistent was the fun part of the setup. Deciding what deserved a place on them took longer.

## What I’m keeping on the checklist

- Install development tools from trusted sources.
- Verify repository revisions before executing code.
- Review build scripts and dependencies.
- Avoid automatically restoring untrusted extensions or configurations.
- Separate security investigations from normal development.
- Grant coding agents only the access they actually need.

I'm also being more deliberate about when I use containers. Their isolation depends on which host permissions they receive.

## Moving forward

The next milestone is restoring my project workflow safely, beginning with static verification of my Portfolio and Argus repositories. This rebuild is an opportunity to make security a normal part of how I develop, test, and ship software.
