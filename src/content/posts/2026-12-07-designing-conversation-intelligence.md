---
title: Designing an Evidence-Based Conversation Intelligence Engine
date: 2026-12-07
summary: A Translog design for verifying quotation intent, participant identity, and conversation chronology before changing business records.
tags: [AI Engineering, System Architecture, Structured Outputs, Python, Redis, Evidence Validation]
series: Translog
milestone: Conversation Intelligence Architecture
metric: Evidence before state changes
---

I began designing a conversation-aware system capable of understanding quotation intent and determining whether customer enquiries have already been handled. Traditional keyword-based classification struggles with forwarded emails, conditional acceptance, multiple shipments and conversations involving several employees.

## Architectural principle

> **The AI observes. Deterministic code decides.**

The proposed architecture requires structured observations supported by verifiable message evidence before any business record can change.

## System design

- Contextual quotation intent detection.
- Deterministic evidence validation.
- Verified participant identity.
- Conversation chronology reconstruction.
- Business status separated from technical workflow state.
- Reversible reconciliation decisions.
- Automatic reopening of relevant conversations.
- Human review for ambiguous outcomes.

## Safety considerations

The architecture addresses prompt injection, conflicting quotations, missing conversation history, concurrent updates, duplicate processing and rollback compatibility. The plan is to introduce automatic decisions through controlled evaluation and shadow-mode validation.

## Engineering takeaway

Model choice is only one part of AI reliability. The boundaries around which observations the system accepts and which decisions it can make matter just as much.
