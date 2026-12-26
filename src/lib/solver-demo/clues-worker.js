import { makeBoard } from './clues-board.js';
import { proofLines } from './clues-demo.js';

// Some clues, such as odd and even counts, need long proofs with many cases. This picks a board whose
// proofs all fit in the panel. The full app shows every kind.
const LONGEST = 9;
const fits = (board) => board.steps.every((s) => s.kind === 'clue' || proofLines(board, s).length <= LONGEST);

onmessage = ({ data }) => {
  let board = makeBoard(data);
  for (let i = 1; !fits(board); i++) board = makeBoard(`${data} ${i}`);
  postMessage(board);
};
