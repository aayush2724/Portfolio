---
title: Debugging a Network Failure Before DNS
date: 2026-12-09
summary: Tracing a PyPI failure to socket permissions and defining what Argus needs from container isolation.
tags: [Computer Networks, Linux, Sandboxing, Docker, Podman, DevOps, SastBench]
series: Argus
---

While preparing Argus's Python environment, dependency resolution repeatedly failed when attempting to retrieve package information from PyPI. The initial symptoms resembled a DNS connectivity issue.

## Where the network request failed

I found that the execution sandbox denied IPv4 and IPv6 socket creation with an `EPERM` error before any DNS lookup could begin. Several layers can produce similar-looking network errors. Here the operating system security policy blocked communication before the application reached the network.

I began evaluating an alternate isolated environment for dependency acquisition while keeping the current sandbox restrictions in place.

## Reviewing the evaluator

Argus is designed to analyse potentially untrusted repositories, so execution isolation is a requirement. During benchmark preparation, I found two broad Docker startup cleanup operations in the upstream evaluator that could affect resources outside a single evaluation run. I prepared a targeted patch to disable them while preserving the scoring methodology.

I also investigated rootless Podman, but the restricted environment prevented user namespace initialization.

## What still needs runtime verification

The next validation stage uses a pinned BusyBox image as a controlled test fixture to check:

- Filesystem and credential isolation.
- Network egress restrictions.
- Resource limits.
- Process termination and runtime teardown.

The cleanup patch passed static verification and eight dependency-free tests passed. Live container isolation and evaluator compatibility remain unverified.

## What I learned

Identify where a failure occurs before changing configuration. Validate container isolation against explicit requirements, especially when the code under analysis comes from an untrusted repository.
