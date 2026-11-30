// config.js — LANTERN BRAWL: shared constants for the whole game.
// One place for every number the combat, stage and HUD agree on.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 596;
export const GRAVITY = 0.9;
export const WALK_SPEED = 3.4;
export const DASH_SPEED = 9.5;
export const JUMP_VELOCITY = -15.5;
export const ROUND_TIME = 60;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;
export const HITSTOP_KO = 26;
export const BLOCK_CHIP = 2;
export const STAGE_LEFT = 90;
export const STAGE_RIGHT = CANVAS_W - 90;

export const COLORS = {
  skyTop: '#2b1a4e',
  skyMid: '#7a2d5e',
  skyLow: '#e8632c',
  sun: '#ffd27a',
  bridge: '#6b3f22',
  bridgeDark: '#4a2a16',
  plank: '#8a5a30',
  rope: '#d9a05b',
  stallRed: '#c0392b',
  stallTeal: '#0f766e',
  stallGold: '#f5b942',
  hudBg: 'rgba(10,6,24,0.72)',
  hudBorder: '#f5b942',
  p1: '#ff5a3c',
  p2: '#2fb7ff',
  meter: '#ffd23c',
  meterFull: '#ff9d00',
  ko: '#ff2e4d',
};

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH', dash: 'KeyE' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', special: 'KeyM', dash: 'Comma' },
};

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
