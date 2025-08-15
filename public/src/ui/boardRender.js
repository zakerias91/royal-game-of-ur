import { getVirtualPositions } from './layout.js';

// Defines the arrangement of tiles on the board
const boardLayout = [
  [4, 5, 6],
  [3, 7, 8],
  [2, 9, 10],
  [1, 11, 12],
  [null, 13, null],
  [null, 14, null],
  [15, 16, 17],
  [18, 19, 20],
];

// Maps tile numbers to labels and which path they belong to
// Some tiles are shared between players
const tileMetadata = {
  1: { label: "1", path: "left" },
  2: { label: "2", path: "left" },
  3: { label: "3", path: "left" },
  4: { label: "4", path: "left" },
  5: { label: "5E", path: "shared" },
  6: { label: "D", path: "right" },
  7: { label: "6F", path: "shared" },
  8: { label: "C", path: "right" },
  9: { label: "7G", path: "shared" },
  10: { label: "B", path: "right" },
  11: { label: "8H", path: "shared" },
  12: { label: "A", path: "right" },
  13: { label: "9I", path: "shared" },
  14: { label: "10J", path: "shared" },
  15: { label: "14", path: "left" },
  16: { label: "11K", path: "shared" },
  17: { label: "N", path: "right" },
  18: { label: "13", path: "left" },
  19: { label: "12L", path: "shared" },
  20: { label: "M", path: "right" },
};

// Images for tiles and player tokens
const p1CounterImg = new Image();
const p2CounterImg = new Image();
const rosetteImg = new Image();
const fiveDotImage = new Image();
const fourEyesImage = new Image();
const fourStarsImage = new Image();
const outerStarImage = new Image();
const boardTileImage = new Image();

// Image sources
p1CounterImg.src = './assets/images/p1-counter.png';
p2CounterImg.src = './assets/images/p2-counter.png';
rosetteImg.src = './assets/images/tile1.png';
fiveDotImage.src = './assets/images/five-dots.png';
fourEyesImage.src = './assets/images/four-eyes.png';
fourStarsImage.src = './assets/images/four-stars.png';
outerStarImage.src = './assets/images/outer-star.png';
boardTileImage.src = './assets/images/board-tile.png';

// Tiles and their set numbers
const ROSETTE_POS = new Set([4, 6, 11, 15, 17]);
const FIVE_DOT_POS = new Set([7, 2, 10, 13, 19]);
const FOUR_EYES_POS = new Set([3, 8, 1, 12, 16]);
const FOUR_STARS_POS = new Set([9, 14]);
const OUTER_STAR_POS = new Set([18, 20]);
const BOARD_TILE_POS = new Set([5]);

export function drawBoard(ctx, playerTokens = [], tileSize = 60, highlightTokens = [], highlightPhase = 0) {
  // Calculate top-left offset so board is centered horizontally
  const offsetX = (ctx.canvas.width - tileSize * 3) / 2;
  const offsetY = 30;

  // Clear the canvas
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const positions = {};

  // Draw tiles
  for (let row = 0; row < boardLayout.length; row++) {
    for (let col = 0; col < 3; col++) {
      const tile = boardLayout[row][col];
      if (tile === null) continue; // Skip empty spaces

      const x = col * tileSize + offsetX;
      const y = row * tileSize + offsetY;
      positions[tile] = { x, y };

      const meta = tileMetadata[tile] || {};

      // Fallbacks if images are not loaded
      switch (meta.path) {
        case "left": ctx.fillStyle = "#d1e7dd"; break;
        case "right": ctx.fillStyle = "#f8d7da"; break;
        case "shared": ctx.fillStyle = "#fff3cd"; break;
        default: ctx.fillStyle = "#e0e0e0";
      }

      if (ROSETTE_POS.has(tile)) {
        ctx.fillStyle = "#FFD700";
      }

      ctx.fillRect(x, y, tileSize, tileSize);

      // Helper function for tile overlays
      const drawSpecialImage = (image, conditionSet) => {
        if (conditionSet.has(tile)) {
          if (image.complete) {
            ctx.drawImage(image, x, y, tileSize, tileSize);
          } else {
            image.onload = () => drawBoard(ctx, playerTokens, tileSize, highlightTokens, highlightPhase);
          }
        }
      };

      // Draw overlays for tiles
      drawSpecialImage(fiveDotImage, FIVE_DOT_POS);
      drawSpecialImage(fourEyesImage, FOUR_EYES_POS);
      drawSpecialImage(fourStarsImage, FOUR_STARS_POS);
      drawSpecialImage(outerStarImage, OUTER_STAR_POS);
      drawSpecialImage(boardTileImage, BOARD_TILE_POS);
      drawSpecialImage(rosetteImg, ROSETTE_POS);

      // Tile borders
      ctx.strokeStyle = '#333';
      ctx.strokeRect(x, y, tileSize, tileSize);
    }
  }

  // Draw player tokens
  const virtualPositions = getVirtualPositions(tileSize, offsetX, offsetY);

  for (const token of playerTokens) {
    const pos = positions[token.tile] || virtualPositions[token.tile];
    if (!pos) continue;

    const radius = tileSize / 4;
    const centerX = pos.x + tileSize / 2;
    const centerY = pos.y + tileSize / 2;

    // Pulsing highlight for active tokens
    if (highlightTokens.includes(token.id)) {
      // Create a smooth pulsing effect using sin wave oscillation
      const pulse = 0.5 + 0.5 * Math.sin(highlightPhase * Math.PI * 2);
      
      // Draw pulsing circle around the token
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.6, 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(255, 215, 0, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.shadowColor = 'gold';
      ctx.shadowBlur = 20 * pulse;
      ctx.stroke();
      ctx.shadowBlur = 0; // reset shadow
    }

    // Scale factor for token image rendering
    const scale = 1.4;
    const imageSize = radius * 2 * scale;
    const offset = imageSize / 2;

    // Draw player one token image if available
    if (token.id.startsWith('P1') && p1CounterImg.complete) {
      ctx.drawImage(p1CounterImg, centerX - offset, centerY - offset, imageSize, imageSize);

    // Draw player two token image if available
    } else if (token.id.startsWith('P2') && p2CounterImg.complete) {
      ctx.drawImage(p2CounterImg, centerX - offset, centerY - offset, imageSize, imageSize);
      
    } else {
      // Fallback if no image is available
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fillStyle = token.color || 'gray';
      ctx.fill();
    }
  }

  return positions;
}
