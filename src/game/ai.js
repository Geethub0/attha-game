import {
  paths as DEFAULT_PATHS,
  allColors as DEFAULT_COLORS,
  INNER_CIRCLE_START,
  HEAVEN_POS,
} from './constants.js';
import { isSafeSquare as defaultIsSafeSquare } from './rules.js';

/**
 * Evaluate a potential move and return a score (higher is better).
 * helpers: { paths, isSafeSquare, allColors }
 */
export function evaluateMove(
  color,
  coinIndex,
  currentPos,
  newPos,
  rollValue,
  state,
  killed,
  helpers = {},
  options = {}
) {
  const paths = helpers.paths || DEFAULT_PATHS;
  const isSafeSquare = helpers.isSafeSquare || defaultIsSafeSquare;
  const allColors = helpers.allColors || DEFAULT_COLORS;
  const stackSize = options.stackSize || 1;

  let score = 0;

  // Exact heaven is the best move
  if (newPos === HEAVEN_POS) {
    score += 1200;
  }

  // Moving closer to heaven is good
  score += newPos * 5;

  // Entering inner circle (if allowed) is good
  if (currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START && killed) {
    score += 100;
  }

  // Leaving home is important
  if (currentPos === -1) {
    score += 50;
  }

  // Prefer moving stacks when the roll divides evenly
  if (stackSize > 1 && rollValue % stackSize === 0) {
    score += 40 + stackSize * 15;
  }

  // Check captures and stacking opportunities at destination
  if (newPos >= 0 && newPos < paths[color].length) {
    const [newRow, newCol] = paths[color][newPos];

    // Landing on own coins → stacking opportunity
    let ownAtDest = 0;
    for (let i = 0; i < state[color].length; i++) {
      if (i === coinIndex) continue;
      const own = state[color][i];
      if (own.pos >= 0 && own.pos < paths[color].length) {
        const [or, oc] = paths[color][own.pos];
        if (or === newRow && oc === newCol) ownAtDest += 1;
      }
    }
    if (ownAtDest > 0 && newPos !== HEAVEN_POS) {
      score += 35 + ownAtDest * 20;
    }

    if (!isSafeSquare(newRow, newCol)) {
      let captureCount = 0;
      for (const oppColor of allColors) {
        if (oppColor === color) continue;
        for (const oppCoin of state[oppColor]) {
          if (oppCoin.pos >= 0 && oppCoin.pos < paths[oppColor].length) {
            const [oppRow, oppCol] = paths[oppColor][oppCoin.pos];
            if (oppRow === newRow && oppCol === newCol) {
              captureCount += 1;
            }
          }
        }
      }
      if (captureCount > 0) {
        // Captures that unlock inner circle are extremely valuable
        if (!killed) {
          score += 550 + captureCount * 80;
        } else {
          score += 200 + captureCount * 40;
        }
      }
    }
  }

  // Avoid danger better — weight nearer threats more heavily
  if (newPos >= 0 && newPos < paths[color].length && newPos !== HEAVEN_POS) {
    const [newRow, newCol] = paths[color][newPos];
    if (!isSafeSquare(newRow, newCol)) {
      for (const oppColor of allColors) {
        if (oppColor === color) continue;
        for (const oppCoin of state[oppColor]) {
          if (oppCoin.pos >= 0 && oppCoin.pos < INNER_CIRCLE_START) {
            const oppPath = paths[oppColor];
            for (let dist = 1; dist <= 8; dist++) {
              const oppNewPos = oppCoin.pos + dist;
              if (oppNewPos < oppPath.length) {
                const [oppNewRow, oppNewCol] = oppPath[oppNewPos];
                if (oppNewRow === newRow && oppNewCol === newCol) {
                  const proximity = 9 - dist;
                  const commonRollBonus = dist <= 4 ? 15 : 0;
                  score -= 25 * proximity + commonRollBonus;
                }
              }
            }
          }
        }
      }
    }
  }

  // Prefer moving coins that are further behind
  if (currentPos >= 0) {
    score += (HEAVEN_POS - currentPos) * 2;
  }

  return score;
}

/** Compute destination for a move of `blocks` steps with the given roll (for home-leave checks). */
function computeNewPos(currentPos, blocks, rollValue, killed, hasStartedColor) {
  let newPos;

  if (currentPos === -1) {
    if (!hasStartedColor && ![1, 4, 8].includes(rollValue)) return null;
    newPos = blocks - 1;
  } else {
    newPos = currentPos + blocks;
    if (newPos > HEAVEN_POS && currentPos >= INNER_CIRCLE_START) {
      newPos = INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + blocks) % 8);
    } else if (newPos > HEAVEN_POS) {
      return null;
    }
  }

  if (currentPos >= 0 && currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START && !killed) {
    return null;
  }
  if (currentPos === -1 && newPos >= INNER_CIRCLE_START && !killed) {
    return null;
  }

  return newPos;
}

/**
 * Find the best move for the computer.
 * @param {'easy'|'normal'|'hard'} difficulty
 * @param {object} helpers - { paths, isSafeSquare, allColors }
 */
export function findBestMove(
  color,
  rolls,
  state,
  killed,
  hasStarted,
  difficulty = 'normal',
  helpers = {}
) {
  const playerCoins = state[color];
  const started = hasStarted?.[color] ?? false;
  const candidates = [];

  for (let rollIdx = 0; rollIdx < rolls.length; rollIdx++) {
    const rollValue = rolls[rollIdx];

    const byPos = {};
    playerCoins.forEach((coin, idx) => {
      if (coin.pos === HEAVEN_POS) return;
      if (!byPos[coin.pos]) byPos[coin.pos] = [];
      byPos[coin.pos].push({ ...coin, coinIndex: idx });
    });

    const consideredStacks = new Set();

    for (let coinIdx = 0; coinIdx < playerCoins.length; coinIdx++) {
      const coin = playerCoins[coinIdx];
      const currentPos = coin.pos;
      if (currentPos === HEAVEN_POS) continue;

      const atPos = byPos[currentPos] || [];
      const stacked = atPos.filter((c) => c.stacked);

      // Stacked group: evaluate once when roll divides
      if (stacked.length > 1 && stacked.some((c) => c.coinIndex === coinIdx)) {
        const stackKey = `${rollIdx}:${currentPos}`;
        if (consideredStacks.has(stackKey)) continue;
        consideredStacks.add(stackKey);

        if (rollValue % stacked.length !== 0) continue;

        const stackSize = stacked.length;
        const blocks = rollValue / stackSize;
        const newPos = computeNewPos(currentPos, blocks, rollValue, killed, started);
        if (newPos === null) continue;

        const representative = Math.min(...stacked.map((c) => c.coinIndex));
        const score = evaluateMove(
          color,
          representative,
          currentPos,
          newPos,
          rollValue,
          state,
          killed,
          helpers,
          { stackSize }
        );
        candidates.push({ rollIndex: rollIdx, coinIndex: representative, score });
        continue;
      }

      // Single / unstacked coin
      const newPos = computeNewPos(currentPos, rollValue, rollValue, killed, started);
      if (newPos === null) continue;

      const score = evaluateMove(
        color,
        coinIdx,
        currentPos,
        newPos,
        rollValue,
        state,
        killed,
        helpers,
        { stackSize: 1 }
      );
      candidates.push({ rollIndex: rollIdx, coinIndex: coinIdx, score });
    }
  }

  if (candidates.length === 0) return null;

  const level = difficulty || 'normal';

  if (level === 'hard') {
    candidates.sort((a, b) => b.score - a.score);
    return { rollIndex: candidates[0].rollIndex, coinIndex: candidates[0].coinIndex };
  }

  if (level === 'easy') {
    const noisy = candidates.map((c) => ({
      ...c,
      score: c.score + (Math.random() * 400 - 150),
    }));
    noisy.sort((a, b) => b.score - a.score);
    if (Math.random() < 0.4) {
      const pick = noisy[Math.floor(Math.random() * noisy.length)];
      return { rollIndex: pick.rollIndex, coinIndex: pick.coinIndex };
    }
    const pool = noisy.slice(0, Math.max(1, Math.ceil(noisy.length / 2)));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return { rollIndex: pick.rollIndex, coinIndex: pick.coinIndex };
  }

  // normal — small noise
  const noisy = candidates.map((c) => ({
    ...c,
    score: c.score + (Math.random() * 60 - 20),
  }));
  noisy.sort((a, b) => b.score - a.score);
  return { rollIndex: noisy[0].rollIndex, coinIndex: noisy[0].coinIndex };
}
