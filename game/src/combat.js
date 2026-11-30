// combat.js — hitboxes, hitstop, combos, blockstun and chip damage.
// A fighter is a small state machine: idle, walk, jump, dash, attack
// (startup / active / recovery), block, hit, blockstun, ko. Attacks only
// connect during their active frames and only inside their reach, so
// every move's range and recovery genuinely matter.
import { GRAVITY, GROUND_Y, STAGE_LEFT, STAGE_RIGHT, WALK_SPEED, DASH_SPEED, JUMP_VELOCITY, HITSTOP_LIGHT, HITSTOP_HEAVY, BLOCK_CHIP, clamp } from './config.js';

export function createFighter(def, side, x) {
  return {
    def, side, x, y: GROUND_Y, vx: 0, vy: 0,
    facing: side === 0 ? 1 : -1,
    hp: 100, meter: 0, wins: 0,
    state: 'idle', stateT: 0, attack: null, attackKey: null, attackHit: false,
    blocking: false, blockstun: 0, hitstun: 0, combo: 0, comboTimer: 0,
    ko: false, launched: false, armorFrames: 0, dashT: 0, walkPhase: 0,
    flash: 0, sparkBurst: 0,
  };
}

export function startAttack(f, key) {
  const move = f.def.moves[key];
  if (!move) return false;
  if (key === 'special' && f.meter < 100) return false;
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko') return false;
  if (f.y < GROUND_Y) return false; // no air attacks: keep the ground game honest
  f.attack = move; f.attackKey = key; f.attackHit = false;
  f.state = 'attack'; f.stateT = 0;
  if (key === 'special') f.meter = 0;
  return true;
}

export function facingOf(a, b) { return b.x >= a.x ? 1 : -1; }

function attackPhase(f) {
  const m = f.attack;
  if (f.stateT < m.startup) return 'startup';
  if (f.stateT < m.startup + m.active) return 'active';
  return 'recovery';
}

export function attackIsActive(f) {
  return f.state === 'attack' && f.attack && attackPhase(f) === 'active';
}

export function attackReach(f) {
  return f.attack ? f.attack.range : 0;
}

// Resolve one attack's active frames against the defender.
// Returns an event object when something connects, else null.
export function resolveAttackHit(att, def, sparks) {
  if (!attackIsActive(att) || att.attackHit || def.ko) return null;
  const m = att.attack;
  const dist = Math.abs(def.x - att.x);
  const inRange = dist <= m.range + def.def.width / 2;
  const verticalOk = Math.abs(def.y - att.y) < 120;
  if (!inRange || !verticalOk) return null;
  att.attackHit = true;
  const dir = def.x >= att.x ? 1 : -1;
  const hx = att.x + dir * (m.range * 0.72);
  const hy = att.y - att.def.height * 0.62;
  const heavy = m.damage >= 10 || !!m.launch;
  const hitstop = heavy ? 8 : 4;

  if (def.blocking && def.y >= GROUND_Y && !m.low) {
    def.hp = Math.max(0, def.hp - BLOCK_CHIP);
    def.blockstun = 12;
    def.state = 'blockstun'; def.stateT = 0;
    def.vx = dir * 2.5;
    att.meter = clamp(att.meter + m.meter * 0.5, 0, 100);
    sparks.push({ x: hx, y: hy, kind: 'block', t: 0, life: 14 });
    return { type: 'block', attacker: att, defender: def, damage: BLOCK_CHIP, hitstop: 3, x: hx, y: hy };
  }
  const dmg = Math.round(m.damage * att.def.damageMul);
  def.hp = Math.max(0, def.hp - dmg);
  def.meter = clamp(def.meter + 12, 0, 100);
  att.meter = clamp(att.meter + m.meter, 0, 100);
  att.combo += 1; att.comboTimer = 150;
  if (def.armorFrames > 0 && !m.armor) {
    sparks.push({ x: hx, y: hy, kind: 'armor', t: 0, life: 14 });
    return { type: 'armor', attacker: att, defender: def, damage: 0, hitstop: 4, x: hx, y: hy };
  }
  def.hitstun = heavy ? 22 : 14;
  def.state = 'hit'; def.stateT = 0;
  def.vx = dir * m.knock * (m.launch ? 0.6 : 1);
  if (m.launch) { def.vy = -11; def.launched = true; }
  if (m.dash) att.vx = dir * 7;
  def.flash = 6;
  sparks.push({ x: hx, y: hy, kind: heavy ? 'heavy' : 'hit', t: 0, life: heavy ? 20 : 14 });
  return { type: 'hit', attacker: att, defender: def, damage: dmg, hitstop, x: hx, y: hy, heavy, ko: def.hp <= 0 };
}

export function updateFighter(f, dt, other) {
  if (f.flash > 0) f.flash -= 1;
  if (f.comboTimer > 0) { f.comboTimer -= 1; if (f.comboTimer === 0) f.combo = 0; }
  if (f.state === 'ko') {
    f.vx *= 0.9; f.x = clamp(f.x + f.vx, STAGE_LEFT, STAGE_RIGHT);
    return;
  }
  if (f.state === 'hit' || f.state === 'blockstun') {
    f.stateT += 1;
    const stun = f.state === 'hit' ? f.hitstun : f.blockstun;
    if (f.stateT >= stun) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
  } else if (f.state === 'attack') {
    f.stateT += 1;
    const m = f.attack;
    if (f.stateT >= m.startup + m.active + m.recovery) {
      f.state = 'idle'; f.stateT = 0; f.attack = null; f.attackKey = null;
    }
  } else {
    f.stateT += 1;
  }
  // gravity + ground
  f.vy += GRAVITY;
  f.y += f.vy;
  if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.launched = false; }
  // horizontal motion
  if (f.state === 'dash') {
    f.x += f.vx;
    if (f.stateT >= 12) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
  } else if (f.state === 'walk' || f.state === 'idle' || f.state === 'jump') {
    f.x += f.vx;
  } else {
    f.x += f.vx * 0.6;
  }
  f.x = clamp(f.x, STAGE_LEFT, STAGE_RIGHT);
  // body push: fighters cannot pass through each other
  const gap = (f.def.width + other.def.width) / 2 - 6;
  if (Math.abs(f.x - other.x) < gap && Math.abs(f.y - other.y) < 100) {
    const push = (gap - Math.abs(f.x - other.x)) / 2;
    f.x += f.x < other.x ? -push : push;
    f.x = clamp(f.x, STAGE_LEFT, STAGE_RIGHT);
  }
  if (f.state === 'walk') f.walkPhase += 0.25;
  if (f.armorFrames > 0) f.armorFrames -= 1;
  f.facing = facingOf(f, other);
}

export function tryJump(f) {
  if (f.y >= GROUND_Y && f.state !== 'attack' && f.state !== 'hit' && f.state !== 'ko') {
    f.vy = JUMP_VELOCITY * f.def.jump;
    f.state = 'jump'; f.stateT = 0;
    return true;
  }
  return false;
}

export function tryDash(f, dir) {
  if (f.state === 'idle' || f.state === 'walk' || f.state === 'jump') {
    f.state = 'dash'; f.stateT = 0; f.dashT = 12;
    f.vx = dir * DASH_SPEED * f.def.speed;
    return true;
  }
  return false;
}

export function hitstopFor(ev) { return ev ? ev.hitstop : 0; }
export { HITSTOP_LIGHT, HITSTOP_HEAVY };
