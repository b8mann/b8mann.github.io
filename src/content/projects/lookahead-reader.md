---
name: Lookahead Reader
order: 3
sign: pink
icon: book-open-text
headline: Every character, one voice?
teaser: "An Android e-book reader that gives each character a voice."
summary: "Lookahead Reader is an e-book app for Android that reads aloud. It works out who is speaking and gives each character their own voice and colour, all on the phone."
status: Prototype, running on my phone.
stack: [Kotlin, Readium, Kokoro, sherpa-onnx, Ettin]
glance: "Lookahead Reader reads e-books aloud. A language model on the phone works out who is speaking and gives each character a voice."
demo: reader
---

## The problem

Text-to-speech reads a whole book in one voice. When two people talk, you have to work out who said what, and often the book does not say. "You want to tell me, and I have no objection to hearing it" has no "said Mr. Bennet" after it. A reader knows who it is. The phone does not.

## Why it is called Lookahead

Good speech takes a phone time to make. Made one sentence at a time, it left a gap of more than a second between sentences. Lookahead Reader makes the next ones while the current one plays.

| On a Galaxy S25+ | |
|---|---|
| Gap between sentences, without looking ahead | 1.1 to 1.2 s |
| Longest gap in a 31-minute listen, looking ahead | 0.07 s |
| Work for each second of speech | about 0.4 s |

## Who is speaking

A small language model on the phone reads the text around each line of dialogue and picks the speaker. It is Ettin, with 150 million parameters, fine-tuned on passages that a larger model had labelled.

It is allowed to be unsure. A wrong voice is worse than none, so an unsure line goes to the narrator.

On books it had never seen, it gave 60% of lines to the right character and 10% to the wrong one. The rest went to the narrator.

## Keeping the cast straight

One character can have several names. The app joins two names only when the book clearly says they are the same person, and only from what has been read so far, so it does not give away the plot. You can join names yourself, or tap a line to correct its speaker.

## Built with

Readium's Kotlin toolkit lays out the book. Kokoro makes the speech, running on the phone through sherpa-onnx.

## What is still unfinished

Some lines still get the wrong speaker, or none. Corrections fix the line but do not teach the model yet.

It is heavy work for a phone: up to 1.7 GB of memory, and a battery that lasts roughly three and a half hours with the screen on.

## The demo on this page

The page is from Pride and Prejudice. It was recorded in advance with Kokoro's standard voices, and the speakers were marked by hand. The bar fills at the speed measured on the phone. It does not run the app or its model.
