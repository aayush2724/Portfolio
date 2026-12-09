---
title: Designing a Durable Background Job System Without Redis
date: 2026-12-09
summary: Designing cancellable Argus scans around PostgreSQL, worker leases, and atomic report publication.
tags: [Backend Engineering, PostgreSQL, Concurrency, Transactions, Workers, System Design]
series: Argus
---

Security scans can take considerable time to complete. Running them inside an HTTP request would make the application difficult to operate and vulnerable to interruptions. I needed a design that could survive application restarts, support cancellation and prevent inconsistent scan results.

## The design

I selected PostgreSQL as the initial durable job coordinator. The API will acknowledge accepted scan requests with HTTP 202 while an independent Python worker processes them.

- Transactional job creation.
- Row-level locking for job claims.
- Leases for recovering abandoned jobs.
- Fencing tokens to prevent stale workers from publishing results.
- Controlled retries and cancellation.
- Atomic publication of completed security reports.

The architecture is finalized, and implementation is pending.

## What I learned

A database can serve as a practical durable job queue when throughput requirements are modest and transactional consistency is important. Redis and dedicated message brokers remain scaling options as the project's needs grow.
