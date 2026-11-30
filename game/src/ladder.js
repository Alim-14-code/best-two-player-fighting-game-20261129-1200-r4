// ladder.js — the arcade ladder: three rivals, then the champion.
// One bout per rung. Win a bout (best of 3 rounds) to climb; lose and
// the run ends on that rung. The champion bout is Sura under the gold
// lanterns, and beating her lights the whole bridge.
import { fighterById } from './fighters.js';

export const LADDER_RUNGS = [
  { index: 0, fighterId: 'bayu', title: 'RIVAL 1 — THE KITE', venue: 'West Bridge', difficulty: 0 },
  { index: 1, fighterId: 'nala', title: 'RIVAL 2 — THE TIDE', venue: 'Mid Bridge', difficulty: 1 },
  { index: 2, fighterId: 'raka', title: 'RIVAL 3 — THE DRUM', venue: 'East Bridge', difficulty: 2 },
  { index: 3, fighterId: 'sura', title: 'CHAMPION — EMBER FIST', venue: 'Gold Lantern Gate', difficulty: 3 },
];

export function createLadder() {
  return { rung: 0, wins: 0, champion: false, over: false, playerId: null };
}

export function ladderRung(ladder) {
  return LADDER_RUNGS[Math.min(ladder.rung, LADDER_RUNGS.length - 1)];
}

export function ladderOpponent(ladder) {
  return fighterById(ladderRung(ladder).fighterId);
}

export function ladderAdvance(ladder, wonBout) {
  if (!wonBout) { ladder.over = true; return ladder; }
  ladder.wins += 1;
  ladder.rung += 1;
  if (ladder.rung >= LADDER_RUNGS.length) { ladder.champion = true; ladder.over = true; }
  return ladder;
}

export function ladderProgressText(ladder) {
  if (ladder.champion) return 'CHAMPION OF THE LANTERN BRIDGE';
  return `LADDER ${ladder.wins} / 4 — NEXT: ${ladderRung(ladder).title}`;
}
