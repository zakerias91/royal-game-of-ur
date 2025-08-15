// Returns coordinates for virtual board positions

export function getVirtualPositions(tileSize, offsetX, offsetY) {
  return {
    // Starting position for Player 1's tokens
    // Positioned to the left of the board, vertically aligned with row 5
    'off-P1': { 
      x: offsetX - tileSize * 1.2, 
      y: offsetY + tileSize * 5 
    },

    // Starting position for Player 2's tokens
    // Positioned to the right of the board, vertically aligned with row 5
    'off-P2': { 
      x: offsetX + tileSize * 3.2, 
      y: offsetY + tileSize * 5 
    },
  };
}