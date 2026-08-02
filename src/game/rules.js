import {
  INNER_CIRCLE_START,
  HEAVEN_POS,
  allColors,
  startingSquares as DEFAULT_STARTING_SQUARES,
} from './constants.js';

export function isHome(row, col) {
  return (
    (row === 4 && col === 2) ||
    (row === 2 && col === 4) ||
    (row === 0 && col === 2) ||
    (row === 2 && col === 0)
  );
}

export function isHeaven(row, col) {
  return row === 2 && col === 2;
}

export function isStartingSquare(row, col, startingSquares = DEFAULT_STARTING_SQUARES) {
  for (const color of allColors) {
    const [sr, sc] = startingSquares[color];
    if (row === sr && col === sc) return true;
  }
  return false;
}

export function isInnerCircle(pos) {
  return pos >= INNER_CIRCLE_START && pos < HEAVEN_POS;
}

/** Safe zones: all 4 home squares, all 4 starting squares (same as homes), heaven */
export function isSafeSquare(row, col, startingSquares = DEFAULT_STARTING_SQUARES) {
  if (isHome(row, col)) return true;
  if (isHeaven(row, col)) return true;
  for (const color of allColors) {
    const [sr, sc] = startingSquares[color];
    if (row === sr && col === sc) return true;
  }
  return false;
}

/**
 * Check if any coin (NOT in inner circle) can use the given roll value.
 * Used to determine if recircling should be allowed.
 */
export function canAnyNonInnerCoinUseRoll(color, rollValue, killed, gameState, hasStarted) {
  const playerCoins = gameState[color];

  for (const coin of playerCoins) {
    if (coin.pos === HEAVEN_POS) continue;
    if (isInnerCircle(coin.pos)) continue;

    if (coin.pos === -1) {
      if (!hasStarted[color] && ![1, 4, 8].includes(rollValue)) continue;
      const newPos = rollValue - 1;
      if (newPos < INNER_CIRCLE_START || killed) {
        return true;
      }
      continue;
    }

    const newPos = coin.pos + rollValue;
    if (newPos > HEAVEN_POS) continue;
    if (newPos >= INNER_CIRCLE_START && !killed) continue;

    return true;
  }

  for (const coin of playerCoins) {
    if (!isInnerCircle(coin.pos)) continue;
    const newPos = coin.pos + rollValue;
    if (newPos === HEAVEN_POS) {
      return true;
    }
  }

  return false;
}

/** Check if player can make any valid move with given rolls */
export function canMakeAnyMoveWithRolls(color, rolls, killed, gameState, hasStarted) {
  if (rolls.length === 0) return false;

  const playerCoins = gameState[color];

  const coinsByPos = {};
  playerCoins.forEach((coin, idx) => {
    if (coin.pos === HEAVEN_POS) return;
    const key = coin.pos;
    if (!coinsByPos[key]) coinsByPos[key] = [];
    coinsByPos[key].push({ ...coin, coinIndex: idx });
  });

  for (const posKey of Object.keys(coinsByPos)) {
    const coinsAtPos = coinsByPos[posKey];
    const pos = parseInt(posKey);

    const stackedCoins = coinsAtPos.filter((c) => c.stacked);
    const unstackedCoins = coinsAtPos.filter((c) => !c.stacked);

    if (stackedCoins.length > 1) {
      const stackSize = stackedCoins.length;
      for (const roll of rolls) {
        if (roll % stackSize !== 0) continue;
        const blocksToMove = roll / stackSize;
        let newPos = pos + blocksToMove;

        if (pos === -1) {
          if (hasStarted[color] || [1, 4, 8].includes(roll)) {
            newPos = blocksToMove - 1;
            if (newPos <= HEAVEN_POS && (newPos < INNER_CIRCLE_START || killed)) {
              return true;
            }
          }
        } else if (newPos <= HEAVEN_POS) {
          const wasInOuter = pos < INNER_CIRCLE_START;
          const enteringInnerOrHeaven = newPos >= INNER_CIRCLE_START;
          if (!(wasInOuter && enteringInnerOrHeaven && !killed)) {
            return true;
          }
        }
      }
    }

    for (const coin of unstackedCoins) {
      if (coin.pos === -1) {
        for (const roll of rolls) {
          if (hasStarted[color] || [1, 4, 8].includes(roll)) {
            const newPos = roll - 1;
            if (newPos <= HEAVEN_POS && (newPos < INNER_CIRCLE_START || killed)) {
              return true;
            }
          }
        }
      } else {
        for (const roll of rolls) {
          const newPos = coin.pos + roll;
          if (newPos > HEAVEN_POS) continue;
          const wasInOuter = coin.pos < INNER_CIRCLE_START;
          const enteringInnerOrHeaven = newPos >= INNER_CIRCLE_START;
          if (wasInOuter && enteringInnerOrHeaven && !killed) continue;
          return true;
        }
      }
    }
  }

  for (const roll of rolls) {
    for (const posKey of Object.keys(coinsByPos)) {
      const coinsAtPos = coinsByPos[posKey];
      const pos = parseInt(posKey);
      if (!isInnerCircle(pos)) continue;

      const stackedCoins = coinsAtPos.filter((c) => c.stacked);
      if (stackedCoins.length > 1) {
        if (roll % stackedCoins.length === 0) {
          const blocksToMove = roll / stackedCoins.length;
          if (pos + blocksToMove > HEAVEN_POS) return true;
        }
      }

      const unstackedCoins = coinsAtPos.filter((c) => !c.stacked);
      for (const coin of unstackedCoins) {
        if (coin.pos + roll > HEAVEN_POS) return true;
      }
    }
  }

  return false;
}

/**
 * Recircling (wrapping around inner circle) is ONLY allowed when:
 * 1. The roll would NOT land exactly on heaven, AND
 * 2. No other coin (home/outer) can use this roll, AND
 * 3. No other inner circle coin can reach heaven exactly with this roll
 */
export function canMoveInnerCircleCoin(
  color,
  coinIdx,
  coinPos,
  rollValue,
  gameState,
  hasStarted,
  killed
) {
  const newPos = coinPos + rollValue;

  if (newPos === HEAVEN_POS) {
    return true;
  }

  if (newPos < HEAVEN_POS) {
    return true;
  }

  const canOtherCoinUseRoll = canAnyNonInnerCoinUseRoll(
    color,
    rollValue,
    killed,
    gameState,
    hasStarted
  );

  if (canOtherCoinUseRoll) {
    return false;
  }

  return true;
}

/** Get valid destination for a coin with the selected roll (for mobile UI) */
export function getValidDestination(
  color,
  coinIndex,
  rollValue,
  numCoins,
  gameState,
  hasStarted,
  hasKilled
) {
  const coin = gameState[color][coinIndex];
  const currentPos = coin.pos;

  if (numCoins > 1 && rollValue % numCoins !== 0) return null;

  const blocksToMove = numCoins > 1 ? rollValue / numCoins : rollValue;

  if (currentPos === -1) {
    if (!hasStarted[color] && ![1, 4, 8].includes(rollValue)) return null;
    const newPos = blocksToMove - 1;
    if (newPos >= INNER_CIRCLE_START && !hasKilled[color]) return null;
    return newPos;
  }

  let newPos = currentPos + blocksToMove;

  if (newPos > HEAVEN_POS && currentPos >= INNER_CIRCLE_START) {
    newPos = INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + blocksToMove) % 8);
  } else if (newPos > HEAVEN_POS) {
    return null;
  }

  if (currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START && !hasKilled[color]) {
    return null;
  }

  return newPos;
}
