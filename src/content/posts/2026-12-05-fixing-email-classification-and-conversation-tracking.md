---
title: Fixing Email Classification and Conversation Tracking
date: 2026-12-05
summary: How conversation context helped reconcile 121 records and reduce the pending queue by 19.3%.
tags: [Applied AI, Backend Engineering, Python, Gmail API, Redis, NLP, State Machines]
series: Translog
milestone: Email Intelligence & Classification
metric: 121 verified corrections
---

There were 612 enquiries in the pending queue. How many customers were actually waiting for a quote?

Consider two emails with the same airport codes, weights and dimensions. One asks for a price. The other says “Thanks, please arrange pickup” above a quoted copy of the first email. A shipment extractor can do a perfect job on both and still leave an operator with twice the work.

## Reading the conversation backwards

I started with the records that looked like new requests even though someone had already handled the conversation. A reply could carry almost the entire original request in its quoted history. The richest source of shipment details could be the oldest part of the message.

I used Message-IDs, thread IDs and reply references to bring related messages together. That gave the classification rules a chance to distinguish a customer asking for a new quote from someone continuing work on an existing one.

There was a third possibility too. An employee might already have sent the quotation manually. In that case the incoming request was genuine. Removing it as irrelevant would lose precisely the history I wanted to preserve.

## Three different repairs

I went back over the historical records and made **121 verified corrections**.

- 107 records were operational correspondence or other messages that didn’t ask for a quote.
- Six follow-ups belonged with an existing enquiry and had been separated from it.
- Eight enquiries had a manual quotation the system hadn’t recognised.

The original conversations and the evidence for each correction stayed intact. That makes it possible to go back to a particular decision and ask what the operator would have seen.

## Why the numbers differ

The queue went from **612 to 494**, a drop of 118 pending enquiries, or 19.3%. The correction count answers a different question. It includes changes to relationships and recognition of past work. I can’t infer the change in queue size by subtracting one for every correction.

Once a reply found its way back to the right enquiry, another problem surfaced. What should happen if the reply gives a different weight from the one already on file?
