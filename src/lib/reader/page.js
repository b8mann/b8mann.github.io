// Pride and Prejudice, chapter 1, by Jane Austen (1813). Made with Kokoro-82M: Heart narrates, and the Bennets are voices fine-tuned on Cori Samuel and John Van Stan; the recordings are in public/reader/.
export const PAGE = [
  [{ n: 0, who: 'wife', text: '“My dear Mr. Bennet,”' },
   { n: 1, who: 'narrator', text: 'said his lady to him one day,' },
   { n: 2, who: 'wife', text: '“have you heard that Netherfield Park is let at last?”' }],
  [{ n: 3, who: 'narrator', text: 'Mr. Bennet replied that he had not.' }],
  [{ n: 4, who: 'wife', text: '“But it is,”' },
   { n: 5, who: 'narrator', text: 'returned she;' },
   { n: 6, who: 'wife', text: '“for Mrs. Long has just been here, and she told me all about it.”' }],
  [{ n: 7, who: 'narrator', text: 'Mr. Bennet made no answer.' }],
  [{ n: 8, who: 'wife', text: '“Do not you want to know who has taken it?”' },
   { n: 9, who: 'narrator', text: 'cried his wife impatiently.' }],
  [{ n: 10, who: 'husband', text: '“You want to tell me, and I have no objection to hearing it.”' }],
  [{ n: 11, who: 'narrator', text: 'This was invitation enough.' }],
];
/** When each line starts and ends in the recording, in seconds. */
export const TIMES = {
  own: [[0, 1.27], [1.37, 2.94], [3.08, 5.97], [6.47, 8.67], [9.17, 9.93], [10.03, 10.82], [10.96, 14.62], [15.12, 16.75], [17.3, 19.33], [19.45, 20.96], [21.46, 24.52], [25.07, 26.44]],
  one: [[0, 1.15], [1.25, 2.83], [2.96, 5.44], [5.94, 8.13], [8.63, 9.32], [9.42, 10.21], [10.35, 13.55], [14.05, 15.69], [16.24, 17.99], [18.11, 19.61], [20.11, 23.06], [23.61, 24.99]],
};
