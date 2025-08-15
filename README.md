# Royal Game of Ur

A web-based implementation of the ancient Royal Game of Ur, built with HTML5 Canvas, JavaScript, and CSS. This version includes sound effects, animations, and dynamic scaling, aiming to closely replicate the original gameplay while offering a modern UI.

## Features

- **Dynamic board rendering** with responsive tile sizes
- **Turn-based gameplay** for two players
- **Full movement rules** including:
  - Rosette spaces for extra turns
  - Capturing opponent's tokens (with sound)
  - Blocking moves to occupied or protected tiles
  - Token exit handling and win conditions
- **Dice roll animation**
- **Token highlight system** to indicate possible moves
- **Sound effects** for dice rolls, clicks, captures, and winning
- **End game screen** with winner announcement
- **Scoreboard** tracking exited tokens

## File Structure

- `index.html` — HTML layout containing the canvas and game UI elements
- `style.css` — Styling for layout and responsive design
- `main.js` — Main game loop, event handling, and UI updates
- `boardRender.js` — Logic for drawing the board and tokens
- `gameState.js` — Player states, board layout, and constants
- `dice.js` — Dice roll logic
- `layout.js` — Calculates virtual positions for off-board tokens
- `assets/` — Images and sound effects

## Controls

- **Roll to See Who Starts** — Determines which player goes first
- **Roll Dice** — Rolls the tetrahedral dice to determine movement
- **Click Tokens** — Selects a token to move if legal

## Rules Implemented

- Players have 7 tokens each
- Tokens enter the board on a roll from the off-board area
- Tokens move forward the number of spaces equal to the dice roll
- Landing on an opponent's token captures it (sending it back to start), unless it is on a rosette
- Landing on a rosette grants an extra turn
- Tokens cannot land on a space already occupied by another token of the same player
- First player to exit all their tokens wins

## Sound Effects

Sounds are stored in `assets/sounds/` and include:
- `dice-roll.mp3`
- `item-click.mp3`
- `success.mp3` (capture)
- `win.mp3`

## Responsive Design

- On desktop, the game canvas appears on the left and the UI panel on the right
- On mobile, the UI panel moves below the game canvas for easier access

## Installation & Usage

1. Clone or download the repository
2. Ensure all assets (images and sounds) are placed in the correct `assets/` subfolders
3. Open `index.html` in a browser

No external dependencies are required — the game runs entirely client-side.

## Credits

- Game logic and code based on the historical Royal Game of Ur
- Sound effects sourced from freesound.org and other royalty-free libraries
