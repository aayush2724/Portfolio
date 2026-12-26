---
title: Designing an Evidence-Based Conversation Intelligence Engine
date: 2026-12-07
summary: A Translog design for verifying quotation intent, participant identity, and conversation chronology before changing business records.
tags: [AI Engineering, System Architecture, Structured Outputs, Python, Redis, Evidence Validation]
series: Translog
milestone: Conversation Intelligence Architecture
metric: Evidence before state changes
---

“Yes, if you can get it there by Friday.”

That’s an example I use to think through the limits of a quotation system. Take the first word on its own and the customer has accepted. Read the whole sentence and the next move depends on a delivery date. Now imagine the sentence is inside a forwarded email about last week’s shipment.

## What would I need to see?

I’d want to know who wrote the sentence, which offer they were answering and whether anyone confirmed Friday. I’d also want the original message. An explanation that sounds plausible is hard to challenge when the source is out of reach.

That led to the central rule in my design for Translog.

> **The AI observes. Deterministic code decides.**

The model would return structured observations linked to specific message evidence. The application would check the participant, reconstruct the order of messages and validate the evidence before allowing a change to a business record.

## Two timelines in one inbox

An employee can send a quote manually while a worker is still processing the request. On the technical timeline the job is unfinished. On the customer’s timeline a price has already arrived.

I wanted to store those two states separately. A retried job should be able to finish without making a handled enquiry look new again. A genuinely new question should still be able to reopen the conversation.

That distinction also matters when two updates arrive close together. A decision supported by the history a moment ago may be stale by the time it is ready to apply. The design calls for reversible decisions and a review path when the evidence conflicts or the thread is incomplete.

## The first run should leave the inbox alone

I planned to evaluate the engine offline and then compare its decisions in shadow mode, where it could make predictions without changing live records. That would give me examples of what it gets wrong, including cases where the safest answer is to ask a person.

Before I could measure any of that, I needed a way to tell the exact same story to the application twice.
