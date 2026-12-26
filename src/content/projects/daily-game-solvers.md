---
name: Game Solvers
order: 3
sign: teal
icon: puzzle-piece
headline: Hooked on daily puzzles?
teaser: "Solvers for five daily games, including Clues by Sam and Wordle. They explain each move, not just the answer."
summary: "So am I. Daily Game Solvers grew out of the games I play every day: I started writing code to solve them, and kept adding more. It now covers five, and shows the reason for every move. Claude built the interface."
status: Prototype. Live to try.
stack: [JavaScript modules, Web Workers, Python for the first versions, GitHub Pages]
glance:
  what: "Search and logical reasoning for five games"
  method: "Clues by Sam: propositional logic with DPLL search. Wordle: look-ahead search, 3.59 guesses on average. Sudoku: backtracking."
demo: solver
repo: https://github.com/b8mann/daily-game-solvers
live: https://b8mann.github.io/daily-game-solvers/
---

## Why I made it

I play, or used to play, all of these games: Clues by Sam, Wordle, Sudoku, Pangram Hunt and Alphaguess. Writing code to solve them was the natural next step.

It started as separate Python scripts. Daily Game Solvers puts everything in one place and shows the working. You step through a solution, and each step says what was ruled out and why. You can also play four of the five games yourself.

## Who built what

**Wordle, Alphaguess and Pangram Hunt.** I wrote the first solvers in Python. They are still in the repo, under `originals/`, where Pangram Hunt is called Spelling Bee.

**Sudoku.** The solver began as a team project at NUS.

**Clues by Sam.** I made this solver using the logic harness from the Sudoku project as its base.

**The website.** Claude built the interface, and worked with me on the browser versions of the solvers.

## Clues by Sam: proof, not guesswork

Twenty suspects sit in a grid. Each is innocent or a criminal, and every open card gives a true clue. The solver works like a careful detective: it marks a suspect only when the opposite is impossible.

1. **Read the clue.** A parser turns the sentence into a set of suspects, a count and a comparison. Those become statements in propositional logic, where at least one part of each has to be true.
2. **Suppose the opposite.** To prove someone innocent, assume they are a criminal and follow what each clue then forces.
3. **Reach a contradiction.** When a clue is left with no way to be true, the assumption was wrong and the verdict is proved. That card opens and gives the next clue.

If nothing more is forced, the proof takes one suspect and shows that both answers fail. This search is called DPLL. If no contradiction turns up, the card stays closed.

Each proof is then trimmed. The solver drops clues one at a time and keeps only those the proof needs, so some verdicts rest on one clue and others on several.

An earlier version checked all 1,048,576 possible boards instead. That check now lives in the tests, where it confirms that the logic reaches the same verdicts.

## Two ways to play Wordle

**Greedy** guesses the word whose letters turn up most often, in those places, among the words still possible. It is quick and easy to explain.

**Looking ahead** asks a different question: which guess leads to the shortest game on average? It plays out what each guess could reveal, and will use a word that cannot be the answer if its marks tell more words apart.

| On all 3,433 everyday words | Greedy | Looking ahead |
|---|---|---|
| Average guesses | 4.04 | 3.59 |
| Most guesses needed | 13 | 7 |
| Words that take more than six | 145 | 1 |

Greedy does worst on words with many near-twins. For "sears" it needs 13 guesses, because it tries the lookalikes one at a time. Looking ahead spends a guess on telling them apart. It is not better every time: greedy is faster on 658 of the words.

## The other three

**Sudoku.** It uses two rules for as long as they work: a cell with one option left, or a number with one place left. When neither applies, it searches every branch and shows that the other options fail.

**Pangram Hunt.** One pass over a dictionary of 172,668 words, with each rule cutting it down.

**Alphaguess.** Binary search. Halving the same dictionary finds any word in 18 guesses or fewer.

## What is still unproven

The Wordle solver is near-optimal, not optimal. From the third guess on it checks every possible guess. The first two come from a narrower search done in advance, so a better opening pair could exist.

Its averages are for the project's own word list, not the real game's.

The puzzles on the site are generated, not copied from the real games. The Clues solver reads sentences with patterns written for this project, so a real puzzle could use wording it does not know.

## Under the hood

There is no framework and no build step. The solvers never touch the page, so the tests run them directly. 23 tests cover them. One checks the look-ahead search against a plain search of every guess. Another reads each generated clue straight off the board, to catch a clue that is false.

The demo on this page runs the project's own Clues generator and solver, and both Wordle solvers. This project is not affiliated with the makers of the games.
