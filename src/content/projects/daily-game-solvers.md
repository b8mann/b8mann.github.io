---
name: Game Solvers
order: 3
sign: teal
icon: puzzle-piece
label: Daily puzzles, explained
headline: Watch a puzzle get solved, and see why
summary: "Daily Game Solvers works through five daily puzzle games one step at a time, and gives the reason for every move. The rules, equations and algorithm sit under each one."
status: Prototype. Live to try.
stack: [JavaScript modules, Web Workers, Python for the first versions, GitHub Pages]
demo: solver
repo: https://github.com/b8mann/daily-game-solvers
live: https://b8mann.github.io/daily-game-solvers/
---

## The idea

Most puzzle solvers hand you the answer. This one shows its working. You step through a solution, and each step says what was ruled out and why. You can also play four of the five games yourself.

## Two ways to play Wordle

**Greedy** guesses the word whose letters turn up most often, in those places, among the words still possible. It is quick and easy to explain.

**Looking ahead** asks a different question: which guess leads to the shortest game on average? It plays out what each guess could reveal, and will use a word that cannot be the answer if its marks tell more words apart.

| On all 3,433 everyday words | Greedy | Looking ahead |
|---|---|---|
| Average guesses | 4.04 | 3.59 |
| Most guesses needed | 13 | 7 |
| Words that take more than six | 145 | 1 |

Greedy does worst on words with many near-twins. For "sears" it needs 13 guesses, because it tries the lookalikes one at a time. Looking ahead spends a guess on telling them apart. It is not better every time: greedy is faster on 658 of the words.

## The other four

**Clues by Sam.** Twenty suspects, each innocent or criminal, make 1,048,576 possible boards. That is small for a computer, so the solver checks them all. A suspect is proved when every board left agrees about them. It then drops clues one by one to find a set with nothing to spare.

**Sudoku.** It uses two rules for as long as they work: a cell with one option left, or a number with one place left. When neither applies, it searches every branch and shows that the other options fail.

**Pangram Hunt.** One pass over a dictionary of 172,668 words, with each rule cutting it down.

**Alphaguess.** Binary search. Halving the same dictionary finds any word in 18 guesses or fewer.

## What is still unproven

The Wordle solver is near-optimal, not optimal. From the third guess on it checks every possible guess. The first two come from a narrower search done in advance, so a better opening pair could exist.

Its averages are for the project's own word list, not the real game's.

The puzzles on the site are generated, not copied from the real games. The Clues solver reads sentences with patterns written for this project, so a real puzzle could use wording it does not know.

## Under the hood

There is no framework and no build step. The solvers never touch the page, so the tests run them directly. 17 tests cover them, including one that checks the look-ahead search against a plain search of every guess.

The demo on this page runs both Wordle solvers from the project. This project is not affiliated with the makers of the games.
