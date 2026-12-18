---
title: Building Fault-Tolerant Shipment Processing and Live Freight Pricing
date: 2026-12-06
summary: Recovering 212 deferred replies and validating live freight rates with a human approval step.
tags: [System Design, Production Engineering, Python, Redis, Playwright, WebCargo, Idempotency]
series: Translog
milestone: Fault-Tolerant Workflows & Live Pricing
metric: 212 deferred replies recovered
---

Freight enquiries often arrive across multiple emails, with customers gradually providing shipment details. This introduces challenges involving incomplete information, contradictory values and repeated message processing.

## Key developments

- Deterministic normalization of equivalent airport representations.
- Persistent shipment-field conflict detection.
- Evidence-backed correction of conflicting values.
- Preservation of validated shipment information.
- Conflict restoration across application restarts.
- Idempotent customer reply processing.
- Pricing restrictions for unresolved shipment conflicts.

## Production results

- Recovered 212 deferred customer replies.
- Updated 83 existing enquiries.
- Enabled broader guarded recovery for future eligible customer replies.
- Passed 3,282 non-live regression tests during shipment conflict implementation.

## Live pricing validation

I validated the WebCargo integration using an isolated shipment. The system retrieved 34 real freight rates and generated a quotation draft requiring human approval. The test created zero customer emails and zero bookings.

## Engineering takeaway

Reliable automation requires preserving existing information, handling uncertainty explicitly and ensuring that repeated operations produce consistent results.
