---
name: JediFy
order: 1
sign: cobalt
icon: hand-waving
headline: Gloves on, wrong song playing?
teaser: "An Android app that lets motorcyclists change songs with a hand gesture. The phone's camera does the watching."
summary: "JediFy (Jedi + Spotify) skips it when you swipe a hand past the phone, or hold up a sideways peace sign. An Android app for motorcyclists, so nobody has to touch a screen."
status: Prototype. Not road-tested.
stack: [Kotlin, CameraX, MediaPipe, Android media sessions]
glance:
  what: "Real-time computer vision app for Android"
  method: "A MediaPipe neural network tracks 21 hand points on the phone. Geometry and timing rules turn them into gestures."
demo: gesture
---

## The name is the idea

JediFy is Jedi plus Spotify. A Jedi raises a hand and something across the room moves. JediFy does the same to a playlist: raise a hand, and the song changes.

That sets the rule for the whole app. If a ride needs you to touch the screen, the app has failed. The gesture has to work from the handlebar, and it has to be deliberate, because a hand moving near a phone is usually just a hand.

## The problem

A phone on a handlebar mount is showing Waze. The rider is wearing gloves and wants the next song. Touching the screen is the wrong answer.

## How it works

The front camera finds 21 points on the hand, on the phone itself. There are two ways to control the music, and the rider picks one.

**Swipe.** Move a hand right for the next song or left for the previous one. Hold an open palm still to pause. The swipe counts only when the hand has left the view. A fast hand often blurs out before it reaches the edge, so the app carries its last speed forward to decide whether it really left.

**Peace sign.** Hold a sideways peace sign for 600 ms to skip. A few geometric checks look for two fingers extended and spread, two folded, and the hand lying flat. If tracking drops out or the hand drifts, the clock restarts.

After either one fires there is a short pause before the next can count, so one gesture never skips two songs.

The camera is not always on. It opens for the first 20 seconds of a track, and only while Waze is in front and music is playing. After that, covering the proximity sensor twice wakes it for 8 seconds.

## What failed

In the first trial on a phone, swipes at speed were missed. Version 0.2 added calibration, which learns a rider's own swipe from ten repetitions of each gesture, and handled faster ones. The deeper problem was timing. The app acted as soon as a hand had moved far enough, so raising a hand into view could count as a swipe and block the real one. Now it waits for the hand to leave.

Version 0.3 added the peace sign and made it the app's starting mode. Swipes are still there to switch back to.

## What is still unproven

67 unit tests cover the detectors, the camera timing, the display and the updater. They say nothing about a real ride. Gloves, rain, sunlight and battery use have not been measured, and the hand model was not trained on motorcycle gloves.

## Next

Version 0.3 can record short training clips to the rider's own Google Drive. Once labelled, they can show whether the geometric rule is good enough with gloves on, or whether it needs a trained model.
