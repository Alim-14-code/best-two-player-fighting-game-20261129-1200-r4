// ai.js — the CPU rival for the arcade ladder.
// A readable, human-like opponent: it closes distance, picks a move by
// range, blocks sometimes, dashes in when far, and gets braver (and
// sloppier) as its difficulty rises. No frame-perfect reads: every
// decision has a reaction delay and a whiff chance.
import { STAGE_LEFT, STAGE_RIGHT } from './config.js';

export function createCpuBrain(difficulty) {
  return {
    difficulty, // 0..3, rises up the ladder
    thinkT: 0,
    plan: 'approach',
    planT: 0,
    reaction: 26 - difficulty * 4,
    aggression: 0.45 + difficulty * 0.12,
    blockChance: 0.22 + difficulty * 0.05,
  };
}

// Returns an intent object each frame: {move, block, jump, dash, dir}
export function cpuDecide(brain, me, foe, dt) {
  const intent = { move: null, block: false, jump: false, dash: false, dir: 0 };
  if (me.ko || me.state === 'hit' || me.state === 'blockstun' || me.state === 'attack') return intent;
  brain.thinkT += 1;
  brain.planT -= 1;
  const dist = Math.abs(foe.x - me.x);
  const dirTo = foe.x > me.x ? 1 : -1;
  const foeAttacking = foe.state === 'attack' && foe.attack;
  const foeClose = dist < 110;

  // Reaction: sometimes block an incoming attack instead of trading.
  if (foeAttacking && foeClose && Math.random() < brain.blockChance) {
    intent.block = true;
    return intent;
  }
  // Keep a fresh plan for a while so the CPU looks deliberate, not twitchy.
  if (brain.planT <= 0) {
    const r = Math.random();
    if (dist > 260) brain.plan = r < 0.7 ? 'approach' : 'dash-in';
    else if (dist > 120) brain.plan = r < 0.6 ? 'approach' : 'poke';
    else brain.plan = r < brain.aggression ? 'pressure' : 'retreat';
    brain.planT = 24 + Math.floor(Math.random() * 30);
  }
  if (brain.thinkT < brain.reaction) return intent;
  brain.thinkT = 0;

  if (brain.plan === 'dash-in' && dist > 200) { intent.dash = true; intent.dir = dirTo; return intent; }
  if (brain.plan === 'retreat') { intent.dir = -dirTo; return intent; }
  if (brain.plan === 'approach' || dist > 130) { intent.dir = dirTo; return intent; }

  // In range: pick a move by distance and meter.
  if (me.meter >= 100 && Math.random() < 0.55) { intent.move = 'special'; return intent; }
  if (dist < 70) intent.move = Math.random() < 0.55 ? 'jab' : 'heavy';
  else if (dist < 120) intent.move = Math.random() < 0.5 ? 'kick' : 'jab';
  else if (dist < 170) intent.move = Math.random() < 0.4 ? 'kick' : 'sweep';
  else intent.move = 'kick';
  // Occasional jump-in to keep the player honest.
  if (Math.random() < 0.08 && dist > 150) intent.jump = true;
  return intent;
}

export const LADDER_AI = [
  { name: 'BAYU', difficulty: 0 },
  { name: 'NALA', difficulty: 1 },
  { name: 'RAKA', difficulty: 2 },
  { name: 'SURA', difficulty: 3 },
];
