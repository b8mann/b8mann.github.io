// Makes an original board and solves it, with the project's own generator and solver.
import { generate } from './clues/generate.js';
import { walkthrough } from './clues/solver.js';
import { seeded } from './random.js';
import rules from './clue-rules.json' with { type: 'json' };

export function makeBoard(seed) {
  const puzzle = generate(seeded(seed), rules);
  return { ...puzzle, steps: walkthrough(puzzle, rules).steps };
}
// A board that shows the idea early: its first two clues settle six suspects, with short proofs.
export const FIRST = 'sign 28';
