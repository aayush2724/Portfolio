---
title: When My GitHub Repositories Became a Security Incident
date: 2026-12-09
summary: Tracing suspicious loaders across repositories, preserving 185 historical commits, and recovering a verified Argus snapshot.
tags: [Cybersecurity, DevSecOps, Git Internals, Engineering]
series: Incident & recovery
---

Two commits can have the same author and the same message, and ask your computer to do entirely different things. During this investigation I found changes that reused familiar-looking details. I had to stop reading the history like a diary and start comparing what each revision actually contained.

## How it started

The investigation began when suspicious loader code appeared in repository history.

The deeper I looked, the more unusual the changes became. Multiple repositories contained similar modifications, including obfuscated JavaScript, unexpected initialization scripts, altered build configurations, and suspicious Git history rewrites. Some malicious commits even reused legitimate-looking commit messages and author metadata.

A familiar author name, a convincing commit message, or a green deployment tells you very little about whether the code is trustworthy.

## Investigating the damage

I set up an isolated GitHub Codespace and used Claude Code to help conduct a structured forensic investigation.

- Compared suspicious commits against known clean revisions.
- Examined non-fast-forward Git updates and rewritten history.
- Identified build-time and startup execution paths.
- Reviewed GitHub Actions and deployment workflows.
- Inspected deployment provenance without executing untrusted code.
- Separated verified findings from assumptions.

The investigation identified malicious code paths that could execute through normal CI/CD builds and application startup. The available evidence established possible execution paths. Whether credentials were stolen remained unverified.

## Containing the incident

I suspended three high-risk Render backends, paused four affected Vercel projects, disconnected their Git deployment integrations, and disabled GitHub Actions in six repositories with unsafe workflows.

Using read-only Git operations, I created forensic backups of 26 accessible repositories and recovered all 185 historical commits identified in the investigation, including commits no longer referenced by active branches. The final collection was packaged into a verified forensic archive.

## Why I kept a copy of the bad history

I had two jobs that seemed to pull in opposite directions. I wanted a small, reviewed copy of the code I could work on. I also wanted to be able to answer questions about revisions I would never willingly run.

A branch shows you one route through the history. Once that route changes, an older commit can disappear from the normal view even though it matters to the investigation. If I’d kept only the recovered working tree, I’d have lost the comparisons that helped me decide what to trust in the first place.

That’s why the archive and the copy I wanted on my laptop had different requirements. The archive had to preserve the evidence. The working copy had to have a boundary I could explain, file by file.

## Recovering an audited Argus snapshot

On December 7, I audited Argus remotely before bringing it into my freshly installed Linux environment. The review covered all 28 tracked files in the acquired snapshot, including dependency manifests, execution hooks and configuration. I used a controlled shallow acquisition and verified Git object integrity and blob hashes before checkout.

The shallow acquisition excluded two historically infected commits. The audited snapshot contained neither the known malicious loaders nor the execution hooks identified during the review.

The current source tree and the historical objects are separate security concerns. Cloning historical objects alone leaves them as data. Controlling what gets acquired can reduce unnecessary exposure.

## What I learned

- Build pipelines are part of the attack surface. Malicious configuration can be as consequential as malicious application code.
- Evidence preservation comes before history cleanup. A rewrite can destroy the information needed to understand the incident.
- Automation needs boundaries. Coding agents, CI workflows, cloud deployments and GitHub integrations work best with least privilege and careful execution controls.

## What's next?

The investigation and highest-risk deployment containment are complete. Repository recovery, credential rotation and security hardening remain ongoing. My next goal is to restore trusted development workflows, apply stronger repository protections, and safely resume work on Argus.
