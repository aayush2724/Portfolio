---
title: What I'm listening to, live
date: 2026-11-06
summary: How a hardcoded favourite became a live music card, and why I ask ListenBrainz two different questions.
tags: [portfolio, music, react]
---

For a while, anyone who visited Beyond Code could tell you exactly what I was listening to. Monday morning? Stairway to Heaven. Wednesday afternoon? Stairway to Heaven. Close the music player and go to sleep? Still Stairway to Heaven.

It was a string in a React component. I really was learning the song on guitar. I just wasn’t listening to it twenty-four hours a day.

## Getting a song from my phone to your screen

I listen on YouTube Music. I couldn’t ask the player on my phone what it was doing from a web page open on somebody else’s laptop. I needed a place where the two could meet.

A scrobbler keeps a listening diary. Web Scrobbler in my browser and Pano Scrobbler on Android can send track details to a shared profile. My original version read that profile from Last.fm. The portfolio could finally change songs without me deploying it.

## The moment the music stops

Try opening the page just after a track ends. The most recent song has a title, an artist and sometimes a very nice cover. None of that tells you whether I’m still listening.

That distinction matters more to me than the little equaliser. If I walk away from a playlist, I want the card to say when I last played a song. A visitor should be able to come back an hour later and see the same cover with a different answer.

## Update, 24 December 2026

When the Last.fm lookup stopped working for my account, I moved to ListenBrainz. My scrobblers could already send listens there, and the site could read my public profile without a key.

The card now asks two questions in parallel. What’s playing? What’s the last recorded listen? The second answer can appear while the first request is still in flight. If a different song is live, the previous one gets a small line underneath.

A failed lookup used to put me right back where I started, with a favourite masquerading as a recent play. Now the card keeps the last confirmed listen it has. On a fresh visit with no data it says so. The vinyl graphic fills in for missing artwork.

## A quiet tab

The card checks every thirty seconds while it’s near the screen and the tab is visible. If you spend ten minutes reading about freight pricing, my listening history can wait.

Stairway to Heaven still has a place on the page. It’s in the paragraph about the guitar, where I put it on purpose.
