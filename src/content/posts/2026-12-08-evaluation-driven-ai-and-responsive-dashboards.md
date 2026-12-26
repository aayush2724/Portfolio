---
title: Evaluation-Driven AI Engineering and Responsive Dashboard Improvements
date: 2026-12-08
summary: Replaying synthetic conversations through real components, improving dashboard consistency, and reaching a 4,089-test local checkpoint.
tags: [AI Evaluation, Full-Stack Engineering, DevSecOps, Python, Pytest, Playwright, JavaScript, CSS, GitHub Actions]
series: Translog
milestone: AI Evaluation & Dashboard Engineering
metric: 4,089 tests at the reported checkpoint
---

I wanted to know whether the proposed conversation engine could leave an enquiry alone when it didn’t have enough evidence. A test made entirely of obvious quotation requests wouldn’t tell me that.

Consider a forwarded thread that contains an old price and a new question. A useful test needs to check what appears in the operator’s queue afterwards. Scoring the model’s answer in isolation would miss a bug in the routing that follows it.

## Making the inbox repeatable

I built an offline evaluation framework that replays synthetic conversations through real application components. I froze the expected labels, versioned the datasets and checked their checksums. That way I could change the implementation and know I was asking it the same questions.

I kept the runs isolated from the network and tracked false positives, false negatives and statistical confidence bounds. A conversation that exposes a bug can stay in the suite as a permanent fixture.

## What changed on the replay

| Metric | Before | After |
|---|---:|---:|
| RFQ visibility | 92.3% | 96.2% |
| Exclusion precision | 66.7% | 100% |
| Employee quotation recognition | 0% | 80% |
| Correct abstention | 33.3% | 100% |
| Unsafe automatic decisions | 4 | 0 |

These figures describe a small synthetic dataset. Production accuracy has yet to be measured.

The row I’d read first is the last one. Four unsafe automatic decisions disappeared on this replay. The row I’d investigate next is employee quotation recognition. It moved from zero to 80%, so there were still examples of human work the system missed.

## Following a decision onto the dashboard

An operator who clicks a count of pending enquiries should be able to find those same enquiries in the list. I aligned the counting rules, accounted for duplicates in mailbox statistics and gave uncertain messages a separate confirmation queue. I also worked on reopening resolved enquiries and the layouts employees and administrators use on smaller screens.

A separate queue makes abstention visible. If the system declines to decide and the message vanishes from the screen, the customer is still waiting.

## The decision to keep it off

The local checkpoint passed **4,089 tests** across the application. That figure describes the broader test suite. The percentages above came from a much smaller synthetic evaluation.

I also prepared clean-history checks and pull-request CI to control which revisions could move forward. The new intent engine remained disabled at this checkpoint. I still needed evidence from real conversations before letting it change a live queue.
