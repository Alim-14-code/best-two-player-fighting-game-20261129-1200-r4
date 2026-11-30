// fighters.js — the four lantern-festival fighters.
// Each fighter has a distinct silhouette, palette, speed, weight and a
// six-move kit: jab, heavy, kick, sweep, special (needs a full meter)
// and block, plus dash and jump. Reach and recovery differ per move so
// every match-up reads differently.
export const FIGHTERS = [
  {
    id: 'sura', name: 'SURA', title: 'Ember Fist', tagline: 'Balanced fire. Honest fists.',
    color: '#ff5a3c', dark: '#8f1d0c', accent: '#ffb347', skin: '#f2c184',
    cloth: '#7a1305', height: 118, width: 52, speed: 1.0, jump: 1.0, weight: 1.0,
    damageMul: 1.0, armor: 0, specialName: 'EMBER UPPERCUT',
    specialDesc: 'A rising flame fist that launches foes.',
    moves: {
      jab:     { startup: 4,  active: 3, recovery: 7,  range: 62,  damage: 5,  knock: 2,  meter: 6 },
      heavy:   { startup: 9,  active: 4, recovery: 14, range: 74,  damage: 10, knock: 5,  meter: 9 },
      kick:    { startup: 7,  active: 4, recovery: 12, range: 96,  damage: 8,  knock: 6,  meter: 8 },
      sweep:   { startup: 11, active: 4, recovery: 18, range: 88,  damage: 7,  knock: 4,  meter: 8, low: true },
      special: { startup: 12, active: 6, recovery: 22, range: 84,  damage: 22, knock: 14, meter: 0, launch: true },
    },
  },
  {
    id: 'bayu', name: 'BAYU', title: 'Storm Kite', tagline: 'Fast feet, long legs, light hits.',
    color: '#2fd6a3', dark: '#0a5c40', accent: '#b8fff0', skin: '#e8b98a',
    cloth: '#0b3d2e', height: 112, width: 46, speed: 1.35, jump: 1.1, weight: 0.85,
    damageMul: 0.85, armor: 0, specialName: 'CYCLONE SPIN',
    specialDesc: 'A spinning storm kick, carries Bayu forward.',
    moves: {
      jab:     { startup: 3,  active: 3, recovery: 6,  range: 58,  damage: 4,  knock: 2,  meter: 6 },
      heavy:   { startup: 8,  active: 4, recovery: 12, range: 70,  damage: 8,  knock: 4,  meter: 9 },
      kick:    { startup: 5,  active: 4, recovery: 9,  range: 118, damage: 7,  knock: 6,  meter: 9 },
      sweep:   { startup: 9,  active: 4, recovery: 15, range: 104, damage: 6,  knock: 4,  meter: 8, low: true },
      special: { startup: 10, active: 8, recovery: 18, range: 108, damage: 18, knock: 12, meter: 0, dash: true },
    },
  },
  {
    id: 'nala', name: 'NALA', title: 'Tide Dancer', tagline: 'Long water whip, slow recovery.',
    color: '#2fb7ff', dark: '#0a3a66', accent: '#aee6ff', skin: '#f0c9a0',
    cloth: '#0a2f52', height: 116, width: 48, speed: 0.95, jump: 1.0, weight: 0.9,
    damageMul: 1.05, armor: 0, specialName: 'TIDAL LASH',
    specialDesc: 'A huge water whip. Big reach, big whiff cost.',
    moves: {
      jab:     { startup: 5,  active: 3, recovery: 9,  range: 66,  damage: 5,  knock: 2,  meter: 6 },
      heavy:   { startup: 11, active: 4, recovery: 18, range: 86,  damage: 11, knock: 5,  meter: 9 },
      kick:    { startup: 8,  active: 4, recovery: 14, range: 128, damage: 9,  knock: 7,  meter: 9 },
      sweep:   { startup: 12, active: 4, recovery: 20, range: 112, damage: 8,  knock: 4,  meter: 8, low: true },
      special: { startup: 16, active: 6, recovery: 28, range: 168, damage: 24, knock: 13, meter: 0, launch: true },
    },
  },
  {
    id: 'raka', name: 'RAKA', title: 'Stone Drum', tagline: 'Slow, heavy, armored. Hits like a gong.',
    color: '#c98a2e', dark: '#5c3a08', accent: '#ffe9a8', skin: '#d9a06b',
    cloth: '#3d2605', height: 128, width: 66, speed: 0.7, jump: 0.85, weight: 1.4,
    damageMul: 1.3, armor: 1, specialName: 'DRUM QUAKE',
    specialDesc: 'A double-fist slam. Armor through hits.',
    moves: {
      jab:     { startup: 7,  active: 3, recovery: 11, range: 64,  damage: 7,  knock: 3,  meter: 6 },
      heavy:   { startup: 13, active: 5, recovery: 20, range: 80,  damage: 15, knock: 8,  meter: 10 },
      kick:    { startup: 11, active: 4, recovery: 17, range: 100, damage: 12, knock: 8,  meter: 9 },
      sweep:   { startup: 14, active: 5, recovery: 22, range: 92,  damage: 10, knock: 5,  meter: 8, low: true },
      special: { startup: 18, active: 7, recovery: 30, range: 96,  damage: 30, knock: 16, meter: 0, armor: true },
    },
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) || FIGHTERS[0];
}

export function moveList(def) {
  return [
    { key: 'jab', label: 'Jab', ...def.moves.jab },
    { key: 'heavy', label: 'Heavy Punch', ...def.moves.heavy },
    { key: 'kick', label: 'Kick', ...def.moves.kick },
    { key: 'sweep', label: 'Sweep (low)', ...def.moves.sweep },
    { key: 'special', label: def.specialName, ...def.moves.special },
  ];
}
