import { INNER_CIRCLE_START, HEAVEN_POS } from './constants.js';

/** Intermediate board positions for a move (for step animation). */
export function buildStepPath(currentPos, newPos, blocksToMove) {
  if (blocksToMove <= 0) return [newPos];

  // Leaving home: visit 0 … newPos
  if (currentPos === -1) {
    const steps = [];
    for (let p = 0; p <= newPos; p++) steps.push(p);
    return steps.length ? steps : [newPos];
  }

  // Straight path (including exact heaven)
  if (newPos === currentPos + blocksToMove) {
    const steps = [];
    for (let p = currentPos + 1; p <= newPos; p++) steps.push(p);
    return steps;
  }

  // Inner-circle wrap (overshoot heaven → stay on 15–22)
  if (currentPos >= INNER_CIRCLE_START) {
    const steps = [];
    for (let i = 1; i <= blocksToMove; i++) {
      const raw = currentPos + i;
      if (raw > HEAVEN_POS) {
        steps.push(INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + i) % 8));
      } else if (raw === HEAVEN_POS && newPos !== HEAVEN_POS) {
        steps.push(INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + i) % 8));
      } else {
        steps.push(raw === HEAVEN_POS ? HEAVEN_POS : raw);
      }
    }
    // Ensure last step matches computed destination
    if (steps.length && steps[steps.length - 1] !== newPos) {
      steps[steps.length - 1] = newPos;
    }
    return steps;
  }

  // Fallback: jump to destination
  return [newPos];
}

export const STEP_MS = 160;

/** Map path index → [row,col]; heaven → center. */
export function posToCell(color, pos, paths) {
  if (pos === 23) return [2, 2];
  if (pos < 0 || !paths[color] || pos >= paths[color].length) return null;
  return paths[color][pos];
}
