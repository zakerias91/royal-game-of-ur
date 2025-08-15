export const totalTokens = 7; // total number of tokens each player start with

// Board paths for each player
// The paths overlap in the middle of the board
export const leftPlayerPath  = [1, 2, 3, 4, 5, 7, 9, 11, 13, 14, 16, 19, 18, 15];
export const rightPlayerPath = [12, 10, 8, 6, 5, 7, 9, 11, 13, 14, 16, 19, 20, 17];

// Set of tile numbers that are rosettes
// Landing on a rosette grants and extra turn
// Rosettes are also safe tiles
export const ROSETTE_POS = new Set([4, 6, 11, 15, 17]); // rosette tiles

// Player data
// Each player has:
// - id: A unique identifier
// - color: Token color for rendering
// - path: The movement path specific to that player
// - tokens: An array of token objects with:
//    - id: A unique token ID (e.g., "P1_1")
//    - tileIndex: Current index in the player's path (-1 means off the board)
// - scored: Number of tokens that have successfully reached the end of the path
export const players = [
  {
    id: 'P1',
    color: 'blue',
    path: leftPlayerPath,
    tokens: Array.from({ length: totalTokens }, (_, i) => ({
      id: `P1${i + 1}`,
      tileIndex: -1,
    })),
    scored: 0,
  },
  {
    id: 'P2',
    color: 'red',
    path: rightPlayerPath,
    tokens: Array.from({ length: totalTokens }, (_, i) => ({
      id: `P2${i + 1}`,
      tileIndex: -1,
    })),
    scored: 0,
  },
];