---
title: Building Sunwai, a Bot That Watches the Court Display Board
date: 2026-12-24
summary: Tracking the Gujarat High Court's live board on Telegram, and why a court skipping ahead doesn't mean your case was missed.
tags: [Python, Telegram Bot, PDF Parsing, SQLAlchemy, Testing, System Design]
series: Sunwai
---

An advocate with matters in three courtrooms can only sit in one of them. The Gujarat High Court publishes a live display board showing which matter each court is hearing, so someone has to keep refreshing it and guess when to start walking.

I'm building Sunwai to do that part. It's a Telegram bot. An advocate forwards their cause list PDF, confirms their matters, and gets a message as each court gets close to them.

## How it works

The night before, the court publishes a complete cause list for the next day. It runs to about 840 pages. Sunwai reads it to learn the order of matters in every court.

During court hours it checks the display board once a minute. One request covers every court, so there's no reason to go faster than that.

- A parser reads the cause list PDFs and checks each list against the totals printed in the PDF itself.
- A recorder saves the board every time it changes.
- A tracking engine compares the board with the list and decides who needs a message.
- A Telegram bot takes the PDFs and sends the alerts.

By default it messages every 20 matters while the court is far away, every 5 once it's within 20, then when you're next and when you're called.

## Court numbers don't match

The obvious way to join the two sources is the court number. It doesn't work. The PDF uses an internal number that has nothing to do with the number on the board.

What does match is the code for the judges on the bench. So Sunwai ignores court numbers completely and tracks benches.

## A jump is not a pass

Courts mostly go down the list in order. My first version treated any step past a matter as that matter being over. Then I recorded a full day.

On 22 December one court went from serial 58 to 167. Another went from 20 to 188, stayed away for 40 minutes, and came back. That version would have told everyone in between that they may have been passed over.

Now a big step forward counts as the court leaving the regular list. Sunwai says the board has jumped, keeps the place where it left off, and says when the court continues from there. A smaller step has to be confirmed by the next serial before it counts.

## Put yourself at serial 74

Take the recorded jump from 58 to 167 and imagine you’re waiting for 74. Before the jump, there are sixteen serial numbers between the number on your brief and the one on the screen. After it, subtracting the two numbers produces a negative answer. What should your phone tell you?

The first version effectively turned that subtraction into a story about what happened in the courtroom. The recording only proves that the display changed. The court that came back after forty minutes is a good illustration of how misleading the story could be.

In a replay I want to be able to pause right there, before I know whether the bench will return. The bot has to make its decision with the same limited information the advocate has at that minute. It can report the jump and remember 58. It can’t tell the advocate to give up on 74.

## Only say what was seen

A wrong alert here can cost someone a hearing, so the bot only reports what it observed.

- If the board can't be fetched, or shows another day's date, it says the board is unavailable.
- A board that hasn't changed is not an outage. One hearing held the same serial for 21 minutes.
- If a matter's turn came before recording started, it says it didn't see it.
- Lunch is a break. It doesn't mean the court has finished for the day.
- Every time estimate is marked as approximate.

Each alert is saved before it's sent and marked as sent only after Telegram accepts it. If the bot restarts, it picks up what's still relevant and drops the rest.

## Testing against real days

The recordings turned out to be the most useful part. I can replay a real court day through the engine and see every message it would have sent. When something goes wrong live, that moment becomes a test. There are 186 tests now.

The parser gets the same treatment. The list for 21 December has 5,423 entries across 63 boards, and all 63 match their printed totals.

## A message can go stale in the queue

Imagine the bot prepares a “you’re next” alert and restarts before it can send it. By the time it comes back, the board may already show the advocate’s own matter. Delivering every queued alert in order would preserve the history of the bot and give the advocate yesterday’s news.

That’s why the pending alert needs one more check against what’s relevant now. I want the recording to remember the whole sequence. The person checking a phone in the corridor needs the latest useful part.

## Privacy

Cause lists contain people's names. The bot stores case numbers but not party names, deletes an uploaded PDF once it's been read, and clears tracking data after 7 days. Sending /stop deletes everything about that advocate straight away.

## Where it is now

Sunwai runs on my machine and is still being tested. It isn't public yet. The jump rules come mostly from one day of data, so I want more recorded court days before anyone depends on them.

I'm building it at HSH Technologies, and it isn't connected to the High Court. The official board and cause list always come first.

## What I learned

Most of the rules in Sunwai are about when to stay silent. The board shows one number per court. It doesn't say why the number moved, so the bot has to be careful about what it claims.
