---
title: Reducing Software Supply-Chain Exposure
date: 2026-12-13
summary: Defining which dependencies may enter Argus, how their artifacts are verified, and what still needs testing.
tags: [Application Security, Supply-Chain Security, uv, Dependency Management, Software Integrity]
series: Argus
---

Modern applications depend on numerous third-party packages, each potentially introducing additional security risks. I wanted Argus to maintain a smaller, more auditable dependency surface without sacrificing functionality.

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

## What I learned

Software supply-chain security requires multiple controls. Lockfiles help with reproducibility and integrity. Establishing trust also takes provenance verification, dependency minimization, isolation and continuous review.
