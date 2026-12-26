---
title: Restoring Production Reliability in an AI-Powered Freight Platform
date: 2026-12-04
summary: Recovering Translog through a verified release while preserving historical enquiries, email conversations, and application state.
tags: [Backend Engineering, DevSecOps, Python, Redis, Gmail API, Docker, Railway, GitHub Actions]
series: Translog
milestone: Production Recovery & Infrastructure
metric: Redis state retained
---

Imagine asking for a freight quote yesterday and sending the dimensions this morning. While you were waiting, I replaced the software that reads the mailbox. What should happen to your reply?

It should land on yesterday’s enquiry. That was my definition of a successful recovery for Translog.

## What survives a release

I could rebuild the application from Git. Git couldn’t tell me which customer had already received a quote, which mailbox owned a conversation or how far a worker had got through the inbox. That history lived outside the release.

For this recovery I needed two things I could trust independently. One was a clean line of releases I could trace back through Git. The other was the application state already in persistent Redis storage. I retained that state and restored the Gmail integration, including processing across multiple mailboxes.

## The awkward moment when the worker comes back

Think about the gap between reading a message and recording that it’s been dealt with. If the worker stops in that gap, the same message can come back on the next pass. Starting with an empty inbox would make this problem very hard to spot.

I tightened the checks around mailbox ownership and duplicate messages. They answer different questions. Even a message the system has never seen before can arrive through a mailbox that doesn’t own the enquiry. And a message in the right mailbox can still be a replay.

## What the health check could tell me

I checked production service health and worker connectivity. I also put controls around releasing and rolling back the application. Being able to return to a known release mattered because the mailboxes would keep changing while I worked. Rolling back code and rewinding a customer conversation are very different operations.

The service came back with its history intact. That left me with a much more interesting question. When a worker reads a genuine, previously unseen message in the right mailbox, what makes it a *new enquiry*?

That question took me into the pending queue the next day.
