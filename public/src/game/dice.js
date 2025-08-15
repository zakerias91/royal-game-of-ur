// Function to simulate rolling binary tetrahedral dice used in the Royal Game of Ur
export function rollDice(numDice = 4) {
  const rolls = Array.from({ length: numDice }, () =>
    Math.random() < 0.5 ? 1 : 0 // Produces a random 1 or 0 for each die
  );

  // Calculate the total score by summing all dice rolls
  const total = rolls.reduce((sum, r) => sum + r, 0);

  return {
    total,
    rolls
  };
}