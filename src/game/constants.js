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

// 3D coin color classes with lighting effects
export const colorClasses = {
  yellow:
    'bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
  green:
    'bg-gradient-to-br from-green-300 via-green-500 to-emerald-700 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
  blue:
    'bg-gradient-to-br from-blue-300 via-blue-500 to-indigo-700 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
  red:
    'bg-gradient-to-br from-red-300 via-red-500 to-rose-700 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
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
