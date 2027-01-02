// Pride and Prejudice, chapter 1, by Jane Austen (1813). Made with Kokoro-82M; the recordings are in public/reader/.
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
  own: [[0, 1.5], [1.6, 3.16], [3.3, 5.9], [6.4, 8.42], [8.92, 9.82], [9.92, 10.78], [10.92, 14.28], [14.78, 16.34], [16.89, 18.93], [19.05, 20.62], [21.12, 24.52], [25.07, 26.5]],
  one: [[0, 1.21], [1.31, 2.86], [3.0, 5.54], [6.04, 8.07], [8.57, 9.25], [9.35, 10.21], [10.35, 13.67], [14.17, 15.74], [16.29, 18.2], [18.32, 19.89], [20.39, 23.56], [24.11, 25.53]],
};
