import { makeBoard } from './clues-board.js';
onmessage = ({ data }) => postMessage(makeBoard(data));
