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
  own: [[0, 1.5], [1.6, 3.92], [4.06, 6.66], [7.16, 9.72], [10.22, 11.12], [11.22, 12.27], [12.41, 15.77], [16.27, 18.48], [19.03, 21.06], [21.18, 23.26], [23.76, 27.16], [27.71, 29.64]],
  one: [[0, 1.73], [1.83, 4.15], [4.29, 7.5], [8.0, 10.55], [11.05, 11.99], [12.09, 13.14], [13.28, 17.29], [17.79, 20.0], [20.55, 22.99], [23.11, 25.19], [25.69, 29.2], [29.75, 31.68]],
};
