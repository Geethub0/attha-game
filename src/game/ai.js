import {
  paths as DEFAULT_PATHS,
  allColors as DEFAULT_COLORS,
  INNER_CIRCLE_START,
  HEAVEN_POS,
} from './constants.js';
import { isSafeSquare as defaultIsSafeSquare } from './rules.js';

function countCoinsAtCell(state, paths, row, col, onlyColor = null) {
  const byColor = {};
  for (const c of DEFAULT_COLORS) {
    if (onlyColor && c !== onlyColor) continue;
    byColor[c] = [];
    state[c].forEach((coin, i) => {
      if (coin.pos < 0 || coin.pos >= paths[c].length || coin.pos === HEAVEN_POS) return;
      const [r, co] = paths[c][coin.pos];
      if (r === row && co === col) byColor[c].push(i);
    });
  }
  return byColor;
}

/** Opponent pieces at destination that we can legally kill with `stackSize`. */
function killableAt(color, newPos, stackSize, state, paths, isSafeSquare) {
  if (newPos < 0 || newPos >= paths[color].length || newPos === HEAVEN_POS) return 0;
  const [row, col] = paths[color][newPos];
  if (isSafeSquare(row, col)) return 0;

  const byColor = countCoinsAtCell(state, paths, row, col);
  const colorsPresent = Object.keys(byColor).filter((c) => byColor[c].length > 0 && c !== color);
  // Mixed colors on square → protected
  if (colorsPresent.length !== 1) return 0;

  const oppCount = byColor[colorsPresent[0]].length;
  // Stack vs stack: sizes must match
  return oppCount === stackSize ? oppCount : 0;
}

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
 * Score a move. Kill is the primary objective; stacking is valued when it enables kills.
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

  const kills = killableAt(color, newPos, stackSize, state, paths, isSafeSquare);
  if (kills > 0) {
    // Main aim: kill. First kill (unlock inner) is critical; later kills still top priority.
    score += killed ? 900 + kills * 120 : 1400 + kills * 150;
    // Bonus for killing with a stack (skilled play)
    if (stackSize > 1) score += 200 + stackSize * 40;
  }

  if (newPos === HEAVEN_POS) {
    score += 700; // strong, but below a kill when hunting
  }

  score += newPos * 3;

  if (currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START && killed) {
    score += 80;
  }

  if (currentPos === -1) {
    score += killed ? 40 : 70;
  }

  // Prefer keeping / using stacks that can hunt
  if (stackSize > 1 && rollValue % stackSize === 0) {
    score += 55 + stackSize * 20;
  }

  // Landing on own coins → form stack later (hunt setup)
  if (newPos >= 0 && newPos < paths[color].length && newPos !== HEAVEN_POS) {
    const [newRow, newCol] = paths[color][newPos];
    let ownAtDest = 0;
    state[color].forEach((own, i) => {
      if (i === coinIndex) return;
      if (own.pos < 0 || own.pos >= paths[color].length) return;
      const [or, oc] = paths[color][own.pos];
      if (or === newRow && oc === newCol) ownAtDest += 1;
    });
    if (ownAtDest > 0) {
      const futureStack = ownAtDest + 1;
      // Extra value if an opponent group of that size exists somewhere nearby
      let huntSetup = 40 + ownAtDest * 25;
      for (const opp of allColors) {
        if (opp === color) continue;
        const groups = {};
        state[opp].forEach((c) => {
          if (c.pos < 0 || c.pos === HEAVEN_POS) return;
          groups[c.pos] = (groups[c.pos] || 0) + 1;
        });
        if (Object.values(groups).some((n) => n === futureStack)) {
          huntSetup += 180;
        }
      }
      score += huntSetup;
    }
  }

  // Soft danger penalty (don't outweigh a kill)
  if (newPos >= 0 && newPos < paths[color].length && newPos !== HEAVEN_POS && kills === 0) {
    const [newRow, newCol] = paths[color][newPos];
    if (!isSafeSquare(newRow, newCol)) {
      for (const oppColor of allColors) {
        if (oppColor === color) continue;
        for (const oppCoin of state[oppColor]) {
          if (oppCoin.pos < 0 || oppCoin.pos >= INNER_CIRCLE_START) continue;
          for (let dist = 1; dist <= 8; dist++) {
            const oppNewPos = oppCoin.pos + dist;
            if (oppNewPos >= paths[oppColor].length) continue;
            const [or, oc] = paths[oppColor][oppNewPos];
            if (or === newRow && oc === newCol) {
              score -= 12 * (9 - dist);
            }
          }
        }
      }
    }
  }

  if (currentPos >= 0) score += (HEAVEN_POS - currentPos);

  return score;
}

/**
 * If unstacked allies share a square, stacking can enable equal-size kills.
 * Returns { coinIndices } to formStack, or null.
 */
export function findBestStackAction(color, rolls, state, killed, hasStarted, helpers = {}) {
  const paths = helpers.paths || DEFAULT_PATHS;
  const isSafeSquare = helpers.isSafeSquare || defaultIsSafeSquare;
  const allColors = helpers.allColors || DEFAULT_COLORS;
  const started = hasStarted?.[color] ?? false;
  const coins = state[color];

  const byPos = {};
  coins.forEach((c, i) => {
    if (c.pos === HEAVEN_POS || c.pos < 0) return;
    if (!byPos[c.pos]) byPos[c.pos] = [];
    byPos[c.pos].push(i);
  });

  let best = null;
  let bestScore = 0;

  for (const [posStr, indices] of Object.entries(byPos)) {
    if (indices.length < 2) continue;
    // Skip if already a formed stack of this exact group
    if (indices.every((i) => coins[i].stacked)) continue;

    const stackSize = indices.length;
    const currentPos = Number(posStr);
    let local = 30; // base: forming a stack is useful

    for (const rollValue of rolls) {
      if (rollValue % stackSize !== 0) continue;
      const blocks = rollValue / stackSize;
      const newPos = computeNewPos(currentPos, blocks, rollValue, killed, started);
      if (newPos === null) continue;
      const kills = killableAt(color, newPos, stackSize, state, paths, isSafeSquare);
      if (kills > 0) {
        local = Math.max(local, killed ? 2000 : 3000);
      } else {
        local = Math.max(local, 80 + stackSize * 15);
      }
    }

    // Stack size matches some opponent group on board → hunting tool
    for (const opp of allColors) {
      if (opp === color) continue;
      const groups = {};
      state[opp].forEach((c) => {
        if (c.pos < 0 || c.pos === HEAVEN_POS) return;
        groups[c.pos] = (groups[c.pos] || 0) + 1;
      });
      if (Object.values(groups).some((n) => n === stackSize)) {
        local += 220;
      }
    }

    if (local > bestScore) {
      bestScore = local;
      best = { coinIndices: indices, score: local };
    }
  }

  // Only stack when there's a clear reason (kill enable or hunt setup)
  if (!best || bestScore < 80) return null;
  return best;
}

/**
 * @returns {{ rollIndex, coinIndex, stackIndices?: number[] } | null}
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

      if (stacked.length > 1 && stacked.some((c) => c.coinIndex === coinIdx)) {
        const stackKey = `${rollIdx}:${currentPos}`;
        if (consideredStacks.has(stackKey)) continue;
        consideredStacks.add(stackKey);
        if (rollValue % stacked.length !== 0) continue;

        const stackSize = stacked.length;
        const blocks = rollValue / stackSize;
        const newPos = computeNewPos(currentPos, blocks, rollValue, killed, started);
        if (newPos === null) continue;

        const stackIndices = stacked.map((c) => c.coinIndex);
        const representative = Math.min(...stackIndices);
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
        candidates.push({
          rollIndex: rollIdx,
          coinIndex: representative,
          stackIndices,
          score,
        });
        continue;
      }

      // Also consider moving ALL coins on a square as a stack even if not marked stacked yet
      // (AI will formStack first via findBestStackAction)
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
    return candidates[0];
  }

  if (level === 'easy') {
    const noisy = candidates.map((c) => ({
      ...c,
      score: c.score + (Math.random() * 400 - 150),
    }));
    noisy.sort((a, b) => b.score - a.score);
    if (Math.random() < 0.35) {
      return noisy[Math.floor(Math.random() * noisy.length)];
    }
    const pool = noisy.slice(0, Math.max(1, Math.ceil(noisy.length / 2)));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const noisy = candidates.map((c) => ({
    ...c,
    score: c.score + (Math.random() * 40 - 10),
  }));
  noisy.sort((a, b) => b.score - a.score);
  return noisy[0];
}
