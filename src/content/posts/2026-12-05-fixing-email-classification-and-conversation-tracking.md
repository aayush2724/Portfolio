---
title: Fixing Email Classification and Conversation Tracking
date: 2026-12-05
summary: How conversation context helped reconcile 121 records and reduce the pending queue by 19.3%.
tags: [Applied AI, Backend Engineering, Python, Gmail API, Redis, NLP, State Machines]
series: Translog
milestone: Email Intelligence & Classification
metric: 121 verified corrections
---

I investigated an issue where operational emails and replies to existing conversations were incorrectly appearing as new freight quotation requests. The problem was caused by insufficient conversation context and classification rules that relied too heavily on shipment-related information.

## What I improved

- Email correlation using Message-IDs, thread IDs and reply references.
- Detection of genuine quotation requests versus operational correspondence.
- Recognition of previously handled customer conversations.
- Duplicate enquiry prevention.
- Evidence-backed historical reconciliation.

## Results

- 121 verified corrections in the initial reconciliation.
- 107 non-quotation records excluded.
- Six incorrectly separated follow-ups associated with their original enquiries.
- Eight previously unrecognised manual quotations identified.
- Pending enquiries reduced from 612 to 494, an improvement of 19.3%.

All original conversation records and audit evidence were preserved.

## Engineering takeaway

A message can contain shipment details and still be operational correspondence. Understanding the business context is just as important as extracting structured information from an email.
