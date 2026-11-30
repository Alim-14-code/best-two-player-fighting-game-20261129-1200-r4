// shots.js — deterministic screenshot scenes for ?shot=.
// Each scene sets the game to a fixed, readable state (fixed fighter
// positions, health, meter and sparks) so the four screenshots are
// reproducible renders of the game's own code, never composites.
import { createFighter, startAttack } from './combat.js';
import { fighterById } from './fighters.js';
import { createLadder } from './ladder.js';
import { createCpuBrain } from './ai.js';

export function applyShot(game, shot, hooks) {
  game.shot = shot;
  if (shot === 'cover') {
    // A fierce mid-fight: Sura landing a heavy on Bayu, sparks flying.
    game.mode = 'ladder';
    game.ladder = createLadder();
    game.ladder.playerId = 'sura';
    game.ladder.rung = 0;
    game.cpu = createCpuBrain(0);
    game.ladderRungTitle = 'RIVAL 1 — THE KITE';
    game.screen = 'bout';
    game.phase = 'fight';
    game.p1 = createFighter(fighterById('sura'), 0, 520);
    game.p2 = createFighter(fighterById('bayu'), 1, 640);
    game.p1.hp = 72; game.p2.hp = 54;
    game.p1.meter = 86; game.p2.meter = 100;
    game.p1.wins = 1; game.p2.wins = 0;
    game.round = 2; game.timeLeft = 42;
    game.p2.combo = 3; game.p2.comboTimer = 120;
    startAttack(game.p1, 'heavy');
    game.p1.stateT = game.p1.attack.startup + 1; // mid-active, fist out
    game.shotFreeze = true; // hold this exact frame for the screenshot
    game.sparks = [
      { x: 610, y: 470, kind: 'heavy', t: 4, life: 20 },
      { x: 580, y: 500, kind: 'hit', t: 2, life: 14 },
      { x: 640, y: 450, kind: 'hit', t: 6, life: 14 },
    ];
    game.banner = [{ text: 'FIGHT!', size: 0, color: '#fff' }];
    game.bannerT = 0;
    game.p2.state = 'hit'; game.p2.stateT = 3; game.p2.flash = 0;
  } else if (shot === 'select') {
    game.mode = 'ladder';
    game.ladder = createLadder();
    game.screen = 'select';
    game.selectIndex = [0, 1];
    game.selectDone = [false, false];
  } else if (shot === 'ladder') {
    // Ladder screen: two rivals beaten, Raka next, Sura champion waiting.
    game.mode = 'ladder';
    game.ladder = createLadder();
    game.ladder.playerId = 'sura';
    game.ladder.wins = 2;
    game.ladder.rung = 2;
    game.screen = 'ladderEnd';
  } else if (shot === 'ko') {
    // KO + winner screen: Raka flattened, Nala wins the bout 2–0.
    game.mode = 'versus';
    game.screen = 'boutEnd';
    game.phase = 'boutEnd';
    game.p1 = createFighter(fighterById('nala'), 0, 300);
    game.p2 = createFighter(fighterById('raka'), 1, 980);
    game.p1.hp = 61; game.p2.hp = 0;
    game.p1.meter = 40; game.p2.meter = 12;
    game.p1.wins = 2; game.p2.wins = 0;
    game.round = 2; game.timeLeft = 31;
    game.p2.ko = true; game.p2.state = 'ko'; game.p2.stateT = 0;
    game.winner = 0; game.winnerName = 'NALA';
    game.sparks = [{ x: 980, y: 480, kind: 'heavy', t: 3, life: 20 }];
    game.banner = [];
    game.bannerT = 0; // the bout-end screen draws its own title
  }
}
