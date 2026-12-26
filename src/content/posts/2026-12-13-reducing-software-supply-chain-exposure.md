---
title: Reducing Software Supply-Chain Exposure
date: 2026-12-13
summary: Defining which dependencies may enter Argus, how their artifacts are verified, and what still needs testing.
tags: [Application Security, Supply-Chain Security, uv, Dependency Management, Software Integrity]
series: Argus
---

I’d just taken the JavaScript application scaffold out of Argus. Then I had to answer a surprisingly mundane question. How would I notice if a future change brought it back?

The dashboard still needs browser assets. A small piece of JavaScript for a page interaction and a second package manager for the whole application are very different maintenance commitments. I wanted the difference to be visible during review.

## Following one file

Take a script the dashboard loads. A reviewer should be able to work backwards from the bytes a visitor receives to a particular release. That’s why I chose to serve the asset locally and pin its release and SHA-256 digest.

The digest gives me a comparison point. If somebody replaces the file later, I can detect that it changed. Deciding whether I trust the original release still takes a separate review.

A Python dependency raises a similar question, with an extra wrinkle. The one name I add to a project can bring several other packages along with it. The lockfile is where I want to review the whole change.

## Dependency policy

- Keep Node.js and npm out of the application toolchain.
- Review Python dependency lockfiles.
- Use trusted package indexes and verify artifact hashes.
- Isolate dependency installation.
- Serve frontend assets locally and pin them by release and SHA-256.
- Require review of external scanner dependencies.

I introduced regression tests to detect accidental reintroduction of common JavaScript toolchain manifests.

## Results

All four scaffold security regression tests passed. Dependency lockfile generation and isolated package installation remain pending due to execution environment restrictions.

## What four green tests leave open

A scaffold check can catch a manifest that shouldn’t be there even when the machine has no network access. It can’t tell me which artifacts an installer will fetch or how the installation behaves in isolation. I wanted to keep that distinction visible in the project notes.

The next step was to resolve the Python dependencies. That’s where I ran into an error that looked, at first glance, like a problem with DNS.

## What I learned

Software supply-chain security requires multiple controls. Lockfiles help with reproducibility and integrity. Establishing trust also takes provenance verification, dependency minimization, isolation and continuous review.
