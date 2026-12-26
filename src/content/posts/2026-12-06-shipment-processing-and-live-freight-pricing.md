---
title: Building Fault-Tolerant Shipment Processing and Live Freight Pricing
date: 2026-12-06
summary: Recovering 212 deferred replies and validating live freight rates with a human approval step.
tags: [System Design, Production Engineering, Python, Redis, Playwright, WebCargo, Idempotency]
series: Translog
milestone: Fault-Tolerant Workflows & Live Pricing
metric: 212 deferred replies recovered
---

Suppose a customer sends a route and a weight, follows up with the dimensions, then corrects the weight. By the third email the system has enough information to ask for a rate. It also has two different weights.

A price based on the wrong one can look perfectly reasonable. That’s what makes this failure easy to miss.

## Which differences matter?

An airport written out in full and the same airport represented by its code can describe one destination. I normalised equivalent airport representations before treating them as disagreements. Two incompatible shipment values need a different response.

I kept validated information in place, recorded unresolved conflicts and blocked pricing until there was evidence for a correction. I also made the conflict survive a restart. Otherwise a worker could come back with a complete-looking shipment and no memory of why it had stopped.

## Reading the same reply twice

Recovery meant putting deferred customer replies back through the system. Think of the corrected weight arriving twice. The second pass should leave the enquiry exactly where the first successful pass left it. It shouldn’t undo a later decision or create a second shipment.

That’s the practical reason I wanted idempotent processing. I recovered **212 deferred replies** and updated **83 existing enquiries**. Several messages can contribute to one shipment, so I kept the two counts separate. The conflict work also passed 3,282 non-live regression tests.

## Where I stopped the live test

I used one isolated shipment to exercise the WebCargo integration. It returned 34 real rates. Translog used them to prepare a draft that still needed human approval.

The two numbers I cared about at the end of that run were both zero. No customer emails went out. No bookings were created.

I could now follow a shipment all the way to a priced draft. Deciding what the customer had actually agreed to was a different problem, especially when the reply began with “Yes, if…”
