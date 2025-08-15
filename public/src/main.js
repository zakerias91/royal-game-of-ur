import { drawBoard } from './ui/boardRender.js';
import { players, totalTokens, ROSETTE_POS } from './game/gameState.js';
import { rollDice } from './game/dice.js';
import { getVirtualPositions } from './ui/layout.js';

// Preload game sounds
const sounds = {
  itemClick: new Audio('./assets/sounds/item-click.mp3'),
  diceRoll: new Audio('./assets/sounds/dice-roll.mp3'),
  tokenCapture: new Audio('./assets/sounds/success.mp3'),
  winGame: new Audio('./assets/sounds/win.mp3')
};

Object.values(sounds).forEach(sound => sound.load());

document.addEventListener('DOMContentLoaded', () => {

  // Canvas and tile configuration
  const tileSize = 100;
  const canvas = document.getElementById('game-canvas');
  canvas.width = tileSize * 3 + 300;
  canvas.height = tileSize * 8 + 60;
  const ctx = canvas.getContext('2d');

  // Game state variables
  let currentPlayerIndex = null;      // Which player is taking a turn
  let gamePhase = 'awaiting-rolloff'; // 'awaiting-rolloff', 'in-progress', 'ended'
  const rolloffResults = [];          // Stores rolloff results for determining first player
  let pendingRoll = null;             // Stores roll value awaiting token movement

  // Rendering state
  let currentPositions = {};          // Cached board positions

  // Prevents duplicate messages from displaying
  const blockedMessagesThisRoll = new Set();

  // Highlight animation state
  let highlightTokens = [];
  let highlightPhase = 0;
  let highlightAnimating = false;

  // Highlight animation
  function startHighlightAnimation() {
    // Prevent multiple animations from running simultaneously
    if (highlightAnimating) return;
    highlightAnimating = true;

    function animateHighlight(timestamp) {
      // Calculate animation phase, cycles every 1s
      highlightPhase = (timestamp / 1000) % 1;

      // Redraw board with highlights
      currentPositions = drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize, highlightTokens, highlightPhase);

      // Keep animating if there are tokens to highlight
      if (highlightTokens.length > 0) {
        requestAnimationFrame(animateHighlight);
      } else {
        highlightAnimating = false;
      }
    }
    // Start the animation loop
    requestAnimationFrame(animateHighlight);
  }

  // Scoreboard update
  function updateScoreboard() {
    // Get the scoreboard element and clear it
    const scoreList = document.getElementById('score-list');
    scoreList.innerHTML = '';

    // For each player, create a list item showing their score
    players.forEach(player => {
      const li = document.createElement('li');
      li.textContent = `${player.id}: ${player.scored} / ${totalTokens} exited`;
      scoreList.appendChild(li);
    });
  }

  // Returns an array of token states for all players
  function getCurrentTokenStates(tileSize) {
    // Calculate board's horizontal and vertical offsets so it's centered in the canvas
    const offsetX = (canvas.width - tileSize * 3) / 2;
    const offsetY = 30;

    // Get the coordinates for virtual positions - e.g., tokens not yet on the board
    const virtualPositions = getVirtualPositions(tileSize, offsetX, offsetY);

    return players.flatMap(p =>  // Loop and create single array
      p.tokens.map((t, i) => {
        let tile, pos;

        if (t.tileIndex >= 0 && t.tileIndex < p.path.length) {
          // Token is ON the board
          //  - Find the board tile id using the player's path
          //  - Get the pixel position from currentPositions
          tile = p.path[t.tileIndex];
          pos = currentPositions[tile];
        }
        else if (t.tileIndex === -1) {
          // Token is OFF the board (in player's reserve)
          //  - Get the pixel position from virtualPositions map
          tile = `off-${p.id}`;
          pos = virtualPositions[tile];
        }

        // If no valid position was found, skip this token
        if (!pos) return null;

        // Return the render state for this token
        return {
          id: `${p.id}${i + 1}`, // e.g., "P11" for Player 1 token #1
          tile,                  // Board tile id OR "off-P1" / "off-P2"
          x: pos.x,              // Pixel X coordinate for rendering
          y: pos.y,              // Pixel Y coordinate for rendering
          color: p.color         // Fallback color for rendering
        };
      }).filter(Boolean) // Filter out any null values
    );
  }

  // Initial board rendering
  currentPositions = drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);
  updateScoreboard();

  // Sound helper functions
  function playDiceSound() { sounds.diceRoll.currentTime = 0; sounds.diceRoll.play(); }
  function playWinSound() { sounds.winGame.currentTime = 0; sounds.winGame.play(); }
  function playCaptureSound() { sounds.tokenCapture.currentTime = 0; sounds.tokenCapture.play(); }
  function playClickSound() { sounds.itemClick.currentTime = 0; sounds.itemClick.play(); }

  // Token movement logic
  function canMoveToken(player, token, roll) {
    const path = player.path;

    // Calculate the target path index
    const newIndex = token.tileIndex === -1 ? roll - 1 : token.tileIndex + roll;

    // Block moves that overshoot the end of the path
    if (newIndex > path.length) {
      return { ok: false, reason: 'overshoot' };
    }

    // If new position matches the path length, the token exits and player scores
    if (newIndex === path.length) {
      return { ok: true, action: 'exit' };
    }

    const targetTile = path[newIndex]; // Get the tile the token will land on

    // Block moves where another token from the same player occupies the target tile
    if (player.tokens.some(o => o !== token && o.tileIndex >= 0 && path[o.tileIndex] === targetTile)) {
      return { ok: false, reason: 'own-occupied', tile: targetTile };
    }

    // Check opponent's tokens
    for (const opp of players) {
      if (opp === player) continue;

      for (const t of opp.tokens) {
        if (t.tileIndex >= 0 && t.tileIndex < opp.path.length) {
          const oppTile = opp.path[t.tileIndex];

          if (oppTile === targetTile) {
            // If the opponent is on a rosette, block the move
            if (ROSETTE_POS.has(oppTile)) {
              return { ok: false, reason: 'rosette-block', tile: targetTile };
            }
            // Otherwise, allow the move and mark is as a capture
            return { ok: true, targetTile, captureToken: t, newIndex };
          }
        }
      }
    }
    // If we reach here, the move is valid
    return { ok: true, targetTile, newIndex };
  }

  // Animate token movement
  function animateTokenMovement(token, fromIndex, toIndex, callback) {
    const duration = 300; // Delay in milliseconds
    const steps = Math.abs(toIndex - fromIndex);

    // If token is already at the target index, trigger the callback
    if (steps === 0) {
      callback();
      return;
    }

    let currentStep = 0;

    function step() {
      // Token should always move forward
      const dir = Math.sign(toIndex - fromIndex);

      // Update the token's position
      token.tileIndex = fromIndex + dir * currentStep;

      // Redraw the board with the updated token positions
      currentPositions = drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);

      // Continue animating until we reach destination tile
      if (currentStep < steps) {
        currentStep++;
        setTimeout(step, duration); // Schedule next step
      } else {
        callback(); // Move complete, trigger callback
      }
    }
    step();
  }

  // Attempt to move a token based on the current roll
  function attemptMoveToken(token, roll) {
    const currentPlayer = players[currentPlayerIndex];
    const output = document.getElementById('dice-output');

    // Check if move is valid and determine the action
    const check = canMoveToken(currentPlayer, token, roll);

    // If the move is invalid, display the reason
    if (!check.ok) {
      let msg = '';
      if (check.reason === 'own-occupied') msg = ` - tile ${check.tile} already occupied by your token.`;
      if (check.reason === 'rosette-block') msg = ` - ${check.tile} is protected (rosette). Move blocked.`;
      if (check.reason === 'overshoot') msg = ` - move invalid (overshoots goal).`;
      if (msg && !blockedMessagesThisRoll.has(msg)) {
        output.textContent += msg;
        blockedMessagesThisRoll.add(msg);
      }
      return false;
    }

    // Clear highlights as a token has been selected
    highlightTokens = [];
    drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);

    // If the token exists the board
    if (check.action === 'exit') {
      animateTokenMovement(token, token.tileIndex, currentPlayer.path.length, () => {
        // Mark the token as exited
        token.tileIndex = currentPlayer.path.length;
        drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);
        updateScoreboard();
        currentPlayer.scored++;
        output.textContent += ` - token exited! 🎉`;

        // Check if the player has won the game
        if (currentPlayer.scored === totalTokens) {
          output.textContent += ` - ${currentPlayer.id} wins! 🏆`;
          document.getElementById('roll-btn').disabled = true;
          document.getElementById('end-screen').classList.add('visible');
          document.getElementById('winner-message').textContent = `${currentPlayer.id} wins the game! 🏆`;
          gamePhase = 'ended';
          playWinSound();
          return;
        }

        // Pass the turn to the next player
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
        pendingRoll = null;
        blockedMessagesThisRoll.clear();
      });
      return true;
    }

    // If the move captures an opponent's token
    if (check.captureToken) {
      check.captureToken.tileIndex = -1; // Send captured token back to start
      playCaptureSound();
    }

    // Regular token movement
    animateTokenMovement(token, token.tileIndex, check.newIndex, () => {
      token.tileIndex = check.newIndex;
      drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);
      updateScoreboard();

      // If landed on a rosette, grant an extra turn
      if (ROSETTE_POS.has(check.targetTile)) {
        output.textContent += ` - Landed on a rosette! 🎉 Extra turn granted.`;
      } else {
        // Otherwise, pass the turn to the next player
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
      }
      pendingRoll = null;
      blockedMessagesThisRoll.clear();
    });
    return true;
  }

  // Dice roll animation
  function animateDiceRoll(finalTotal, finalRolls, callback) {
    playDiceSound(); // Play the dice roll sound immediately

    const output = document.getElementById('dice-output');

    let frames = 10;         // Number of fake roll frames
    let frameDuration = 50;  // Time between frames in milliseconds
    let count = 0;           // Frame counter

    // Run animation frames in a fixed interval
    const interval = setInterval(() => {
      // Generate fake rolls for animation
      const fakeRolls = Array.from({ length: 4 }, () => Math.random() < 0.5 ? 1 : 0);
      const fakeTotal = fakeRolls.reduce((a, b) => a + b, 0);

      // Update the dice output text with the fake result
      output.textContent = `Rolling... ${fakeTotal} (${fakeRolls.join(', ')})`;

      // If we've reached the final frame, stop animation and show the result
      if (++count >= frames) {
        clearInterval(interval);
        output.textContent = `${players[currentPlayerIndex].id} rolled: ${finalTotal} (${finalRolls.join(', ')})`;
        callback(); // Continue with the game logic after the roll
      }
    }, frameDuration);
  }

  // Roll button event handler
  document.getElementById('roll-btn').addEventListener('click', () => {
    // Allow rolling only if the game is in progress and no pending roll exists
    if (gamePhase !== 'in-progress' || pendingRoll !== null) return;

    // Perform the dice roll
    const { total, rolls } = rollDice();

    // Animate the dice roll
    animateDiceRoll(total, rolls, () => {
      const currentPlayer = players[currentPlayerIndex];
      blockedMessagesThisRoll.clear();

      // If the roll is zero, pass the turn to next player
      if (total === 0) {
        document.getElementById('dice-output').textContent += ` - no move. Turn passes.`;
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
        return;
      }

      // Check if at least one token can legally move
      const canMove = currentPlayer.tokens.some(t => canMoveToken(currentPlayer, t, total).ok);
      if (!canMove) {
        document.getElementById('dice-output').textContent += ` - no legal moves. Turn passes.`;
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
        return;
      }

      // Store the pending roll
      pendingRoll = total;

      // Create a list of token ids that are eligible for movement
      highlightTokens = currentPlayer.tokens
        .map((t, i) => canMoveToken(currentPlayer, t, total).ok ? `${currentPlayer.id}${i + 1}` : null)
        .filter(Boolean);

      // Start pulsing animation for moveable tokens
      if (highlightTokens.length > 0) {
        startHighlightAnimation();
      }

      // Redraw board with highlights
      drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);
    });
  });

  // Canvas click event handler
  canvas.addEventListener('click', e => {
    // Ignore clicks if no roll is pending or game is not in progress
    if (pendingRoll === null || gamePhase !== 'in-progress') return;

    // Get mouse click coordinates relative to the canvas
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top;

    // Get the current visual positions of all tokens
    const tokenStates = getCurrentTokenStates(tileSize);

    // Current active player
    const currentPlayer = players[currentPlayerIndex];

    // Loop through all tokens for the current player
    for (let i = 0; i < currentPlayer.tokens.length; i++) {
      const token = currentPlayer.tokens[i];

      // Find the rendered position of the token
      const tokenState = tokenStates.find(t => t.id === `${currentPlayer.id}${i + 1}`);
      if (!tokenState) continue; // Skip tokens not on the board

      // calculate the clickable area around the token
      const radius = tileSize / 4 * 1.4;
      const cx = tokenState.x + tileSize / 2;
      const cy = tokenState.y + tileSize / 2;

      // Determine the distance from the click to the token's center
      const dx = x - cx;
      const dy = y - cy;

      // If the click is within the token's clickable area, attempt to move it
      if (Math.sqrt(dx * dx + dy * dy) < radius) {
        playClickSound();
        if (attemptMoveToken(token, pendingRoll)) break; // Stop if move succeeds
      }
    }
  });

  // Rolloff button event handler
  document.getElementById('rolloff-btn').addEventListener('click', () => {

    // Select the player whose turn it is to roll off
    const player = players[rolloffResults.length];

    // Roll the dice for the player
    const { total } = rollDice();

    // Display the player's roll result
    const output = document.getElementById('dice-output');
    output.textContent = `${player.id} rolled: ${total}`;

    // Store the result
    rolloffResults.push({ playerIndex: rolloffResults.length, total });

    // If both players have rolled, determine who goes first
    if (rolloffResults.length < 2) return;
    const [p1, p2] = rolloffResults;

    // If both rolls are the same, re-roll
    if (p1.total === p2.total) {
      output.textContent += ` - Tie! Re-roll.`;
      rolloffResults.length = 0;
      return;
    }

    // Determine which player rolled higher, they start first
    currentPlayerIndex = p1.total > p2.total ? p1.playerIndex : p2.playerIndex;

    // Announce the player who goes first
    output.textContent += ` - ${players[currentPlayerIndex].id} goes first!`;

    // Switch to the game phase
    gamePhase = 'in-progress';

    // Hide the rolloff button and show the roll button
    document.getElementById('rolloff-btn').style.display = 'none';
    document.getElementById('roll-btn').style.display = 'inline-block';
  });

  // Restart button event handler
  document.getElementById('restart-btn').addEventListener('click', () => {
    
    // Reset all tokens to off-board position and clear scores
    players.forEach(p => { 
      p.tokens.forEach(t => t.tileIndex = -1); 
      p.scored = 0; 
    });

    // Reset game state variables
    currentPlayerIndex = null;        // No current player until rolloff
    gamePhase = 'awaiting-rolloff';   // Return to rolloff phase
    pendingRoll = null;               // No roll in progress
    rolloffResults.length = 0;        // Clear any previous rolloff results
    blockedMessagesThisRoll.clear();  // Clear any blocked messages

    // Hide the end screen
    document.getElementById('end-screen').classList.remove('visible');

    // Reset roll buttosn visibility and state
    document.getElementById('roll-btn').style.display = 'none';
    document.getElementById('roll-btn').disabled = false;
    document.getElementById('rolloff-btn').style.display = 'inline-block';

    // Clear the dice output text
    document.getElementById('dice-output').textContent = '';

    // Redraw the board with initial token positions
    drawBoard(ctx, getCurrentTokenStates(tileSize), tileSize);

    // Reset the scoreboard
    updateScoreboard();
  });
});
