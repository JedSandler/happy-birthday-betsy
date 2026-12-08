/* The nine clues, in the order Mom gets them.
   at: [row, column] of the first letter in the 13 x 22 grid. */
window.PUZZLE = {
  rows: 13,
  cols: 22,
  words: [
    { clue: 'An infamous family fruit', answer: 'KIWI', at: [6, 19], dir: 'down' },
    { clue: 'School where you were given liberty!', answer: 'PATRICKHENRY', at: [0, 4], dir: 'down' },
    { clue: 'It’s here or nowhere', answer: 'NEWYORK', at: [1, 11], dir: 'down' },
    { clue: 'It’s anywhere but here', answer: 'ROSEBOWL', at: [5, 7], dir: 'down' },
    { clue: 'Something to pack for camp', answer: 'TOILETREES', at: [2, 4], dir: 'across' },
    { clue: 'An iconic person you interviewed', answer: 'ELIZABETHDOLE', at: [12, 6], dir: 'across' },
    { clue: 'A favorite movie of yours in Zihuatanejo', answer: 'THESHAWSHANKREDEMPTION', at: [7, 0], dir: 'across' },
    { clue: 'Worst QB ever!', answer: 'JUSTINHERBERT', at: [0, 13], dir: 'down' },
    { clue: 'Best mom ever!', answer: 'ME', at: [11, 18], dir: 'down' },
  ],
  end: ['Happy', 'Birthday', 'Mom!'],
};
