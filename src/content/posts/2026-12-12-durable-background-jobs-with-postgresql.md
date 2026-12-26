---
title: Designing a Durable Background Job System Without Redis
date: 2026-12-12
summary: Designing cancellable Argus scans around PostgreSQL, worker leases, and atomic report publication.
tags: [Backend Engineering, PostgreSQL, Concurrency, Transactions, Workers, System Design]
series: Argus
---

The failure I kept coming back to while designing the Argus queue was a worker that *comes back*.

Imagine a scan running on worker A. It stops checking in. Worker B eventually takes over and finishes the report. Then A wakes up with a different result for the same scan. Both workers think they’ve done the job.

Which one gets to publish?

## What a visitor gets back

A scan can outlast the browser tab that started it. In the design, the API creates a durable job in PostgreSQL and responds with HTTP 202 once the request is accepted. A visitor can leave while an independent Python worker takes care of the scan.

The important part of that response is the promise it makes. There’s now a record of the work. Whether it succeeds, fails or gets cancelled is a question for later.

## A lock for the claim, a lease for the work

A row lock gives two workers a way to agree on who claims a job. Holding a transaction open for the entire scan would tie the database to the slowest part of the process. I wanted the claim to be short.

A lease puts a time limit on ownership after the claim. If A stops renewing, another worker can eventually take over. That solves the abandoned-job problem, but it leaves the original puzzle. A can be slow enough to lose its lease and still be perfectly capable of finishing.

## The number on the claim

Give A claim number 7. When B takes over, give it number 8. Those numbers are an example of a fencing token.

1. A starts work with 7 and goes quiet.
2. B receives 8 after the lease expires.
3. B presents 8 when it publishes. The current claim matches.
4. A eventually presents 7. The job has moved on, so A’s result can’t replace B’s.

The check belongs at publication time. Checking once at the start would let both workers pass.

## The last transaction

I want the report and the completed status to become visible together. Otherwise the dashboard can announce that a scan is ready while the visitor is still looking at an empty report. Cancellation needs to participate in that decision too. If cancellation has already won, a late result shouldn’t quietly reopen the job.

## Where this stands

This is the design I settled on for Argus. Implementation is pending. The first test I want to run is the awkward one above, with A deliberately delayed until after B has published.

PostgreSQL already holds the application state, and I expect modest throughput to begin with. If queue traffic starts getting in the way of ordinary database work, I’ll have a concrete reason to revisit a dedicated broker.
