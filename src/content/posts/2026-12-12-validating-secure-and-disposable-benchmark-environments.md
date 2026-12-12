---
title: Building a Secure and Disposable Benchmark Environment
date: 2026-12-12
summary: Designing and validating an isolated Ubuntu benchmark environment with restricted SFTP access, a sealed base image and disposable QCOW2 overlays.
tags: [Infrastructure Engineering, Virtualization, Application Security]
series: Argus
---

## The Challenge

Argus will use SastBench to evaluate its AI-powered vulnerability investigation engine. However, the benchmark's Docker orchestration and cleanup operations could interfere with unrelated containers running on my development machine.

I needed a dedicated execution environment that would protect existing workloads while supporting secure artifact transfers and reproducible experiments.

## The Engineering Approach

I designed an isolated Ubuntu virtual machine using QEMU/KVM with its own Docker environment.

To transfer benchmark artifacts securely, I configured a dedicated SFTP account with a restricted filesystem jail, pinned SSH host identity and disabled shell access, command execution and forwarding capabilities.

During validation, I encountered an SSH subsystem configuration issue and an agent-forwarding test failure. Both were diagnosed and corrected without weakening the intended security controls.

## Validation Results

The following results validate VM staging; container-level isolation and official SastBench evaluation remain pending.

- Successful byte-for-byte file transfer.
- Unauthorized filesystem access denied.
- Shell, command and forwarding requests rejected.
- Graceful virtual machine shutdown and network listener cleanup verified.
- QCOW2 disk integrity verified.
- Reusable base image sealed and a disposable overlay created.

The copy-on-write overlay architecture allows future experiments to run in fresh environments without modifying the verified base image.

## Key Learning

Infrastructure security requires more than configuration. Security guarantees must be tested through actual runtime behavior, including deliberately attempting prohibited operations.

## Next Steps

Validate container-level isolation, resource limits and runtime crash recovery before executing the official SastBench benchmarks.
