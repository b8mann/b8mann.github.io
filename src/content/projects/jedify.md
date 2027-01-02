---
name: JediFy
order: 1
sign: cobalt
icon: hand-waving
headline: Gloves on, wrong song playing?
teaser: "An Android app that changes songs with a hand gesture."
summary: "JediFy (Jedi + Spotify) skips it when you swipe a hand past the phone, or hold up a sideways peace sign. An Android app for motorcyclists, so nobody has to touch a screen."
status: Prototype, version 0.7. The new swipe network is not road-tested.
stack: [Kotlin, PyTorch, CameraX, MediaPipe, Android media sessions]
glance: "JediFy changes the song on a swipe or a peace sign. A small neural network, trained on my own ride clips, finds the swipe on the phone itself."
demo: gesture
---

## The name is the idea

JediFy is Jedi plus Spotify. A Jedi raises a hand and something across the room moves. JediFy does the same to a playlist: raise a hand, and the song changes.

That sets the rule for the whole app. If a ride needs you to touch the screen, the app has failed. The gesture has to work from the handlebar, and it has to be deliberate, because a hand moving near a phone is usually just a hand.

## The problem

A phone on a handlebar mount is showing Waze. The rider is wearing gloves and wants the next song. Touching the screen is the wrong answer.

## How it works

There are two ways to control the music, and the rider picks one. Both run on the phone, with no connection needed.

**Swipe.** Move a hand right for the next song or left for the previous one. A small neural network looks at the last half second and says how likely it is that a swipe has just finished.

**Peace sign.** Hold a sideways peace sign for 600 ms to skip. Google's MediaPipe hand model finds 21 points on the hand, and a few geometric checks look for two fingers extended and spread, two folded, and the hand lying flat. If tracking drops out or the hand drifts, the clock restarts.

After a swipe there is a short pause before the next can count, because a hand coming back looks like a swipe the other way.

The camera is not always on. It opens for the first 20 seconds of a track, and only while Waze is in front and music is playing. After that, covering the proximity sensor twice wakes it for 8 seconds.

## What failed

**The hand model could not see gloves.** The first versions followed the 21 points for swipes too. On real ride clips, the model rarely found a gloved hand.

**Movement alone was not enough.** Version 0.6 dropped the hand model for swipes and measured what changed between pictures. On the next ride it caught 6 of 6 swipes when stopped and 2 of 22 while riding, because at speed the trees, the bridges and a flapping jacket are moving too.

**So it learned from rides.** The app can record short clips to the rider's own Google Drive. Those were labelled by hand and used to train a network from scratch.

## The network

It gets eight grey pictures of 64 by 36 pixels and sees only the differences between them. It never sees the glove as such, only what moved. Three copies, trained from different starting points, vote together, because each makes different mistakes. Each has about 14,000 weights, so all three fit in 165 KB.

It was trained in PyTorch and runs in plain Kotlin, with a test that checks the two give the same answers.

To score the method, one whole ride at a time was kept out of the training:

| Ride kept out | Swipes caught | False skips |
|---|---|---|
| 27 December | 11 of 13 | 1 |
| 31 December | 31 of 31 | 2 |
| Night ride | 12 of 12 | 0 |

The false skips were a flyover passing overhead, the phone going into its mount, and a hand being taken away.

## What is still unproven

Those scores are probably kind. They come from seven minutes of video with one rider and one bike, and the settings were chosen on the same scores. The network in the app was trained on every clip, so no unseen ride is left to test it on. The next ride is the real test.

Rain and battery use have not been measured.

81 unit tests cover the detectors, the camera timing, the display and the updater.

## The demo on this page

It shows the gestures using the app's hand-tracking rules, which work with bare hands. It does not run the new swipe network.
