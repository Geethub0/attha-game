// Each color's path around the board
// Position 0 is the first square AFTER home
// Outer circle: positions 0-14 (15 squares)
// Inner circle: positions 15-22 (8 squares leading to heaven)
// Heaven: position 23
export const paths = {
  // Yellow: home [4,2], enters inner from [4,1], spirals through inner circle to heaven
  // Outer (0-14): around the board edge
  // Inner (15-22): [3,1]→[2,1]→[1,1]→[1,2]→[1,3]→[2,3]→[3,3]→[3,2]
  // Heaven (23): [2,2]
  yellow: [
    [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 3], [0, 2], // 0-7
    [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], // 8-14 (enters inner after 14)
    [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2], // 15-22 inner circle, then 23=heaven [2,2]
  ],
  // Green: home [2,4], enters inner from [1,4], spirals through inner circle to heaven
  // Outer (0-14): opposite direction - goes up first then around
  // Inner (15-22): [3,3]→[3,2]→[3,1]→[2,1]→[1,1]→[1,2]→[1,3]→[2,3]
  // Heaven (23): [2,2]
  green: [
    [1, 4], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], // 0-7
    [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], // 8-14 (enters inner after 14)
    [3, 3], [3, 2], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [2, 3], // 15-22 inner circle, then 23=heaven [2,2]
  ],
  // Blue: home [0,2], enters inner from [0,3], spirals through inner circle to heaven
  // Outer (0-14): around the board edge
  // Inner (15-22): [1,3]→[2,3]→[3,3]→[3,2]→[3,1]→[2,1]→[1,1]→[1,2]
  // Heaven (23): [2,2]
  blue: [
    [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], // 0-7
    [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 3], // 8-14 (enters inner after 14)
    [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], [1, 1], [1, 2], // 15-22 inner circle, then 23=heaven [2,2]
  ],
  // Red: home [2,0], enters inner from [1,0], spirals through inner circle to heaven
  // Outer (0-14): around the board edge
  // Inner (15-22): [1,1]→[1,2]→[1,3]→[2,3]→[3,3]→[3,2]→[3,1]→[2,1]
  // Heaven (23): [2,2]
  red: [
    [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], // 0-7
    [1, 4], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], // 8-14 (enters inner after 14)
    [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], // 15-22 inner circle, then 23=heaven [2,2]
  ],
};

// Inner circle starts at position 15 (after the 15 outer squares 0-14)
// Heaven is at position 23 (beyond position 22)
export const INNER_CIRCLE_START = 15;
export const HEAVEN_POS = 23;

// Starting positions for each color - these are safe zones
export const startingSquares = {
  yellow: [4, 2],
  green: [2, 4],
  blue: [0, 2],
  red: [2, 0],
};

export const allColors = ['yellow', 'green', 'blue', 'red'];

// Soft luminous coins (pair with cool linen board)
export const colorClasses = {
  yellow:
    'bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 shadow-[0_2px_5px_rgba(0,0,0,0.25),inset_0_2px_3px_rgba(255,255,255,0.55)]',
  green:
    'bg-gradient-to-br from-emerald-200 via-emerald-400 to-teal-700 shadow-[0_2px_5px_rgba(0,0,0,0.25),inset_0_2px_3px_rgba(255,255,255,0.55)]',
  blue:
    'bg-gradient-to-br from-sky-200 via-sky-400 to-cyan-700 shadow-[0_2px_5px_rgba(0,0,0,0.25),inset_0_2px_3px_rgba(255,255,255,0.55)]',
  red:
    'bg-gradient-to-br from-rose-200 via-rose-400 to-red-600 shadow-[0_2px_5px_rgba(0,0,0,0.25),inset_0_2px_3px_rgba(255,255,255,0.55)]',
};

export const boardTheme = {
  frame: 'from-[#4a6b6c] via-[#3d5a5b] to-[#2f4546]',
  cell: 'bg-[#f4f7f5] border-[#c5d4d0]',
  inner: 'bg-[#e2efea] border-[#a8c4bc]',
  heaven: 'from-teal-200 via-cyan-200 to-sky-300 border-teal-100',
  start: {
    yellow: 'bg-amber-50 border-amber-300',
    green: 'bg-emerald-50 border-emerald-300',
    blue: 'bg-sky-50 border-sky-300',
    red: 'bg-rose-50 border-rose-300',
  },
  home: {
    yellow: 'from-amber-200 via-amber-300 to-amber-400',
    green: 'from-emerald-300 via-emerald-400 to-teal-500',
    blue: 'from-sky-300 via-sky-400 to-cyan-500',
    red: 'from-rose-300 via-rose-400 to-red-400',
  },
};

/** Returns 4 coins at home (pos -1). */
export function initialCoins() {
  return [
    { pos: -1, id: 0, stacked: false, innerMoves: 0 },
    { pos: -1, id: 1, stacked: false, innerMoves: 0 },
    { pos: -1, id: 2, stacked: false, innerMoves: 0 },
    { pos: -1, id: 3, stacked: false, innerMoves: 0 },
  ];
}

export function initialGameState() {
  return {
    yellow: initialCoins(),
    green: initialCoins(),
    blue: initialCoins(),
    red: initialCoins(),
  };
}

export const emptyHasKilled = {
  yellow: false,
  green: false,
  blue: false,
  red: false,
};

export const emptyHasStarted = {
  yellow: false,
  green: false,
  blue: false,
  red: false,
};
