// main.js — LANTERN BRAWL game loop, screens and bout flow.
// Screens: title -> mode select -> character select -> bout (best of 3)
// -> bout winner -> next ladder rung / champion screen / versus rematch.
// Keyboard: P1 A/D move, W jump, S block, F punch, G kick, H special,
// E dash. P2 arrows move/jump/block, K punch, L kick, M special, comma
// dash. Mouse: menus, character select, mute button.
import { CANVAS_W, CANVAS_H, GROUND_Y, ROUND_TIME, MAX_HP, KEYS, clamp } from './config.js';
import { FIGHTERS, fighterById } from './fighters.js';
import { Input, inRect } from './input.js';
import { createFighter, startAttack, resolveAttackHit, updateFighter, tryJump, tryDash } from './combat.js';
import { createCpuBrain, cpuDecide } from './ai.js';
import { createLadder, ladderRung, ladderOpponent, ladderAdvance, ladderProgressText, LADDER_RUNGS } from './ladder.js';
import { drawStage } from './stages.js';
import { drawFighter, drawHud, drawSparks, drawText, drawOutlinedText, drawCenterBanner, roundRect } from './render.js';
import { AudioEngine } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
input.attach(canvas);
const audio = new AudioEngine();

const game = {
  screen: 'title', // title | mode | select | bout | boutEnd | ladderEnd | champion
  mode: 'ladder', // ladder | versus
  t: 0,
  p1: null, p2: null,
  round: 1, timeLeft: ROUND_TIME, timeAcc: 0,
  phase: 'intro', // intro | fight | roundEnd | boutEnd
  phaseT: 0,
  hitstop: 0,
  slowmo: 0,
  sparks: [],
  banner: [],
  bannerT: 0,
  ladder: createLadder(),
  selectIndex: [0, 1],
  selectDone: [false, false],
  cpu: null,
  winner: null,
  winnerName: '',
  message: '',
  shot: null,
};
window.__game = game;

function newBout(p1Id, p2Id) {
  game.p1 = createFighter(fighterById(p1Id), 0, 420);
  game.p2 = createFighter(fighterById(p2Id), 1, 860);
  game.round = 1;
  game.timeLeft = ROUND_TIME;
  game.timeAcc = 0;
  game.phase = 'intro';
  game.phaseT = 0;
  game.hitstop = 0; game.slowmo = 0;
  game.sparks = [];
  game.winner = null;
  setBanner([{ text: `ROUND ${game.round}`, size: 56, color: '#ffd23c' }], 90);
  audio.roundStart();
}

function setBanner(lines, frames) {
  game.banner = lines;
  game.bannerT = frames;
}

function startLadderBout() {
  const rung = ladderRung(game.ladder);
  game.cpu = createCpuBrain(rung.difficulty);
  game.ladderRungTitle = rung.title;
  newBout(game.ladder.playerId, rung.fighterId);
  game.screen = 'bout';
}

function startVersusBout() {
  game.cpu = null;
  game.ladderRungTitle = '';
  newBout(FIGHTERS[game.selectIndex[0]].id, FIGHTERS[game.selectIndex[1]].id);
  game.screen = 'bout';
}

function endRound(winnerSide) {
  const winner = winnerSide === 0 ? game.p1 : game.p2;
  const loser = winnerSide === 0 ? game.p2 : game.p1;
  winner.wins += 1;
  loser.ko = true; loser.state = 'ko'; loser.stateT = 0;
  game.phase = 'roundEnd';
  game.phaseT = 0;
  game.slowmo = 40;
  game.hitstop = 18;
  audio.ko();
  if (winner.wins >= 2) {
    game.winner = winnerSide;
    game.winnerName = winner.def.name;
    game.phase = 'boutEnd';
    game.screen = 'boutEnd';
    game.banner = [];
    game.bannerT = 0; // the bout-end screen draws its own title
  } else {
    setBanner([
      { text: `${winner.def.name} TAKES ROUND ${game.round}`, size: 44, color: '#ffd23c' },
      { text: 'Next round — get ready', size: 22, color: '#fff' },
    ], 150);
  }
}

function nextRound() {
  game.round += 1;
  const p1Wins = game.p1.wins, p2Wins = game.p2.wins;
  const p1Id = game.p1.def.id, p2Id = game.p2.def.id;
  game.p1 = createFighter(fighterById(p1Id), 0, 420);
  game.p2 = createFighter(fighterById(p2Id), 1, 860);
  game.p1.wins = p1Wins; game.p2.wins = p2Wins;
  game.timeLeft = ROUND_TIME; game.timeAcc = 0;
  game.phase = 'intro'; game.phaseT = 0;
  setBanner([{ text: `ROUND ${game.round}`, size: 56, color: '#ffd23c' }], 90);
  audio.roundStart();
}

function applyPlayerInput(f, keys, isCpu, brain, foe) {
  if (f.ko || game.phase !== 'fight') return;
  if (isCpu) {
    const intent = cpuDecide(brain, f, foe, 1);
    if (intent.block) { f.blocking = true; f.state = f.state === 'idle' ? 'block' : f.state; return; }
    f.blocking = false;
    if (f.state === 'block') f.state = 'idle';
    if (intent.move) { if (startAttack(f, intent.move)) audio.whoosh(); return; }
    if (intent.jump) tryJump(f);
    if (intent.dash) tryDash(f, intent.dir);
    if (intent.dir !== 0 && (f.state === 'idle' || f.state === 'walk')) {
      f.state = 'walk'; f.vx = intent.dir * 3.4 * f.def.speed;
    } else if (f.state === 'walk') { f.state = 'idle'; f.vx = 0; }
    return;
  }
  const left = input.isDown(keys.left);
  const right = input.isDown(keys.right);
  const canAct = f.state === 'idle' || f.state === 'walk' || f.state === 'jump' || f.state === 'block';
  f.blocking = input.isDown(keys.block) && f.y >= GROUND_Y && canAct;
  if (f.blocking) { f.state = 'block'; f.vx = 0; }
  else if (f.state === 'block') f.state = 'idle';
  if (!canAct) return;
  if (input.wasPressed(keys.jump)) { if (tryJump(f)) audio.jump(); }
  if (input.wasPressed(keys.dash)) {
    const dir = left ? -1 : right ? 1 : f.facing;
    if (tryDash(f, dir)) audio.whoosh();
  }
  if (input.wasPressed(keys.punch)) { if (startAttack(f, 'jab')) audio.whoosh(); return; }
  if (input.wasPressed(keys.special)) { if (startAttack(f, 'special')) audio.whoosh(); return; }
  if (input.wasPressed(keys.kick)) {
    // Sweep: block held + kick. Heavy: punch held + kick. Otherwise kick.
    if (input.isDown(keys.block)) { if (startAttack(f, 'sweep')) audio.whoosh(); }
    else if (input.isDown(keys.punch)) { if (startAttack(f, 'heavy')) audio.whoosh(); }
    else if (startAttack(f, 'kick')) audio.whoosh();
    return;
  }
  const dir = (right ? 1 : 0) - (left ? 1 : 0);
  if (dir !== 0 && !f.blocking) {
    if (f.y >= GROUND_Y) f.state = 'walk';
    f.vx = dir * 3.4 * f.def.speed;
    // Heavy punch: hold punch while walking? No — heavy is F+G. Keep walk.
  } else if (f.state === 'walk') { f.state = 'idle'; f.vx = 0; }
}

// Heavy punch shortcut: pressing F then G quickly is awkward, so F alone
// is jab, G alone is kick, and holding F and tapping G is heavy. The HUD
// explains it; sweep is S+G (block+kick) while crouched.
function updateBout(dt) {
  const { p1, p2 } = game;
  if (game.phase === 'intro') {
    game.phaseT += 1;
    if (game.phaseT >= 100) { game.phase = 'fight'; game.phaseT = 0; setBanner([{ text: 'FIGHT!', size: 72, color: '#ff5a3c' }], 45); audio.roundStart(); }
    return;
  }
  if (game.phase === 'roundEnd') {
    game.phaseT += 1;
    updateFighter(p1, dt, p2); updateFighter(p2, dt, p1);
    if (game.phaseT >= 150) nextRound();
    return;
  }
  if (game.phase === 'boutEnd') return;
  // fight phase
  if (game.hitstop > 0) { game.hitstop -= 1; return; }
  const slow = game.slowmo > 0;
  if (slow) game.slowmo -= 1;
  game.timeAcc += slow ? 0.25 : 1;
  if (game.timeAcc >= 60) { game.timeAcc = 0; game.timeLeft -= 1; }
  if (game.timeLeft <= 0) {
    endRound(p1.hp === p2.hp ? (p1.meter >= p2.meter ? 0 : 1) : (p1.hp > p2.hp ? 0 : 1));
    return;
  }
  applyPlayerInput(p1, KEYS.p1, false, null, p2);
  if (game.mode === 'ladder') applyPlayerInput(p2, KEYS.p2, true, game.cpu || (game.cpu = createCpuBrain(0)), p1);
  else applyPlayerInput(p2, KEYS.p2, false, null, p1);
  updateFighter(p1, dt, p2);
  updateFighter(p2, dt, p1);
  const ev1 = resolveAttackHit(p1, p2, game.sparks);
  const ev2 = resolveAttackHit(p2, p1, game.sparks);
  for (const ev of [ev1, ev2]) {
    if (!ev) continue;
    game.hitstop = ev.hitstop;
    if (ev.type === 'hit') audio.punch(ev.heavy);
    if (ev.type === 'block') audio.block();
    if (ev.ko) { endRound(ev.attacker.side); return; }
  }
  for (const s of game.sparks) s.t += 1;
  game.sparks = game.sparks.filter((s) => s.t < s.life);
  if (game.bannerT > 0) game.bannerT -= 1;
}

// --- Screens ----------------------------------------------------------------
function drawTitle() {
  drawStage(ctx, game.t, false);
  ctx.fillStyle = 'rgba(10,4,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawOutlinedText(ctx, 'LANTERN BRAWL', CANVAS_W / 2, 170, 84, '#ffd23c');
  drawText(ctx, '— Festival of Four Fists —', CANVAS_W / 2, 232, 26, '#ffb347');
  drawText(ctx, 'Two fighters. One lantern bridge. Best of 3 rounds.', CANVAS_W / 2, 290, 20, '#fff');
  drawText(ctx, '4 fighters  •  Arcade ladder  •  Local 2-player versus', CANVAS_W / 2, 322, 18, '#e8d9b0');
  drawButton(440, 380, 400, 64, 'PLAY — CLICK OR PRESS ENTER', game.t);
  drawText(ctx, 'P1: A/D move · W jump · S block · F punch · G kick · H special · E dash', CANVAS_W / 2, 480, 16, '#cbb98a');
  drawText(ctx, 'P2: Arrows move/jump/block · K punch · L kick · M special · , dash', CANVAS_W / 2, 508, 16, '#cbb98a');
  drawText(ctx, 'An original game — art, fighters, music and names made for this festival.', CANVAS_W / 2, 560, 14, '#8f86a8');
  drawText(ctx, 'Click the lanterns, pick a fighter, win the ladder.', CANVAS_W / 2, 590, 14, '#8f86a8');
}

function drawButton(x, y, w, h, label, t) {
  const hover = input.mouseX >= x && input.mouseX <= x + w && input.mouseY >= y && input.mouseY <= y + h;
  const pulse = 0.75 + 0.25 * Math.sin(t * 0.06);
  ctx.fillStyle = hover ? '#ff5a3c' : `rgba(255,90,60,${pulse})`;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  drawText(ctx, label, x + w / 2, y + h / 2 + 1, 20, '#fff');
  return hover;
}

function drawModeSelect() {
  drawStage(ctx, game.t, false);
  ctx.fillStyle = 'rgba(10,4,20,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawOutlinedText(ctx, 'CHOOSE YOUR BOUT', CANVAS_W / 2, 130, 52, '#ffd23c');
  drawModeCard(180, 220, 400, 260, 'ARCADE LADDER', 'Fight 3 rivals, then the', 'Champion Sura. You vs the CPU.', '#ff5a3c');
  drawModeCard(700, 220, 400, 260, '2-PLAYER VERSUS', 'You and a friend, one', 'keyboard. Best of 3 rounds.', '#2fb7ff');
  drawText(ctx, 'Click a card, or press 1 for Ladder / 2 for Versus', CANVAS_W / 2, 540, 18, '#fff');
  drawText(ctx, 'Back: Esc', CANVAS_W / 2, 580, 15, '#cbb98a');
}

function drawModeCard(x, y, w, h, title, l1, l2, color) {
  const hover = input.mouseX >= x && input.mouseX <= x + w && input.mouseY >= y && input.mouseY <= y + h;
  ctx.fillStyle = hover ? 'rgba(255,255,255,0.16)' : 'rgba(10,6,24,0.78)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = hover ? 5 : 3;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  drawText(ctx, title, x + w / 2, y + 60, 30, color);
  drawText(ctx, l1, x + w / 2, y + 130, 18, '#fff');
  drawText(ctx, l2, x + w / 2, y + 162, 18, '#fff');
  drawText(ctx, title.includes('LADDER') ? '4 bouts · rising CPU' : 'P1 vs P2 · same screen', x + w / 2, y + 216, 15, '#cbb98a');
}

function drawSelect() {
  drawStage(ctx, game.t, false);
  ctx.fillStyle = 'rgba(10,4,20,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const pickingP2 = game.mode === 'versus' && game.selectDone[0];
  drawOutlinedText(ctx, pickingP2 ? 'PLAYER 2 — CHOOSE YOUR FIGHTER' : (game.mode === 'versus' ? 'PLAYER 1 — CHOOSE YOUR FIGHTER' : 'CHOOSE YOUR FIGHTER'), CANVAS_W / 2, 84, 40, '#ffd23c');
  const cardW = 270, gap = 20, total = cardW * 4 + gap * 3;
  const x0 = (CANVAS_W - total) / 2;
  const sel = game.selectIndex[pickingP2 ? 1 : 0];
  FIGHTERS.forEach((f, i) => {
    const x = x0 + i * (cardW + gap), y = 130, h = 420;
    const hover = input.mouseX >= x && input.mouseX <= x + cardW && input.mouseY >= y && input.mouseY <= y + h;
    const active = i === sel;
    ctx.fillStyle = active ? 'rgba(255,210,60,0.16)' : 'rgba(10,6,24,0.8)';
    roundRect(ctx, x, y, cardW, h, 16); ctx.fill();
    ctx.strokeStyle = active ? '#ffd23c' : f.color;
    ctx.lineWidth = active ? 5 : 3;
    roundRect(ctx, x, y, cardW, h, 16); ctx.stroke();
    // Mini fighter portrait: reuse the sprite renderer on a small stage.
    ctx.save();
    ctx.translate(x + cardW / 2, y + 205);
    ctx.scale(1.15, 1.15);
    const fake = { def: f, side: 0, x: 0, y: 0, facing: 1, state: 'idle', stateT: 0, walkPhase: 0, flash: 0, meter: 0, attackKey: null, attack: null, blocking: false };
    drawFighter(ctx, fake, game.t);
    ctx.restore();
    drawText(ctx, f.name, x + cardW / 2, y + 280, 32, f.color);
    drawText(ctx, f.title, x + cardW / 2, y + 308, 18, '#ffd23c');
    drawText(ctx, f.tagline, x + cardW / 2, y + 332, 13, '#e8d9b0');
    drawText(ctx, f.specialName, x + cardW / 2, y + 360, 13, '#fff');
    drawText(ctx, f.specialDesc, x + cardW / 2, y + 380, 11, '#cbb98a');
    drawText(ctx, `Speed ${'●'.repeat(Math.round(f.speed * 3))}  Power ${'●'.repeat(Math.round(f.damageMul * 3))}`, x + cardW / 2, y + 402, 12, '#cbb98a');
    if (hover) drawText(ctx, 'CLICK TO PICK', x + cardW / 2, y + 424, 13, '#ffd23c');
  });
  const f = FIGHTERS[sel];
  drawText(ctx, `Selected: ${f.name} — ${f.title}.  ${f.specialName}: ${f.specialDesc}`, CANVAS_W / 2, 580, 16, '#fff');
  drawText(ctx, 'Click a card, or use ← → / A D then Enter.  Esc = back.', CANVAS_W / 2, 614, 14, '#cbb98a');
  if (game.mode === 'ladder') drawText(ctx, ladderProgressText(game.ladder), CANVAS_W / 2, 648, 15, '#ffd23c');
}

function drawBout() {
  drawStage(ctx, game.t, game.mode === 'ladder' && game.ladder.rung === 3);
  drawFighter(ctx, game.p2, game.t);
  drawFighter(ctx, game.p1, game.t);
  drawSparks(ctx, game.sparks, game.t);
  drawHud(ctx, game);
  if (game.bannerT > 0) drawCenterBanner(ctx, game.banner, game.t);
  if (game.phase === 'intro' && game.phaseT < 100) {
    drawText(ctx, game.mode === 'ladder' ? `${game.ladderRungTitle} — ${ladderOpponent(game.ladder).name} awaits` : 'VERSUS — best of 3', CANVAS_W / 2, 200, 20, '#fff');
  }
  drawText(ctx, 'H = P1 special (full meter) · M = P2 special · O / 🔊 = mute', CANVAS_W / 2, CANVAS_H - 18, 13, 'rgba(255,255,255,0.55)');
}

function drawBoutEnd() {
  drawBout();
  ctx.fillStyle = 'rgba(10,4,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const winner = game.winner === 0 ? game.p1 : game.p2;
  drawOutlinedText(ctx, `${winner.def.name} WINS THE BOUT!`, CANVAS_W / 2, 210, 60, '#ffd23c');
  drawText(ctx, `${winner.def.title} — ${winner.def.specialName} sealed it.`, CANVAS_W / 2, 272, 20, '#fff');
  drawText(ctx, `Rounds: ${game.p1.wins} – ${game.p2.wins}`, CANVAS_W / 2, 310, 18, '#e8d9b0');
  if (game.mode === 'ladder') {
    drawText(ctx, ladderProgressText(game.ladder), CANVAS_W / 2, 350, 18, '#ffd23c');
    drawButton(440, 400, 400, 60, game.ladder.champion ? 'SEE THE CHAMPION SCREEN' : (game.ladder.over ? 'RUN OVER — TRY AGAIN' : 'NEXT RIVAL — CLICK / ENTER'), game.t);
  } else {
    drawButton(440, 400, 400, 60, 'REMATCH — CLICK / ENTER', game.t);
    drawButton(440, 480, 400, 60, 'CHANGE FIGHTERS', game.t);
  }
  drawText(ctx, 'Esc = main menu', CANVAS_W / 2, 580, 15, '#cbb98a');
}

function drawChampion() {
  drawStage(ctx, game.t, true);
  ctx.fillStyle = 'rgba(10,4,20,0.5)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawOutlinedText(ctx, 'CHAMPION!', CANVAS_W / 2, 170, 80, '#ffd23c');
  drawText(ctx, 'You beat all four fists of the festival.', CANVAS_W / 2, 240, 24, '#fff');
  const f = fighterById(game.ladder.playerId);
  drawText(ctx, `${f.name} — ${f.title} — is the Lantern Champion.`, CANVAS_W / 2, 282, 20, '#ffd23c');
  drawText(ctx, 'The bridge is yours. The lanterns burn gold tonight.', CANVAS_W / 2, 318, 18, '#e8d9b0');
  drawButton(440, 380, 400, 64, 'PLAY AGAIN — CLICK / ENTER', game.t);
}

function drawLadderScreen() {
  drawStage(ctx, game.t, false);
  ctx.fillStyle = 'rgba(10,4,20,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawOutlinedText(ctx, 'THE LANTERN LADDER', CANVAS_W / 2, 110, 52, '#ffd23c');
  drawText(ctx, 'Three rivals, then the Champion. One bout each — best of 3 rounds.', CANVAS_W / 2, 160, 18, '#fff');
  const cardW = 260, gap = 24, total = cardW * 4 + gap * 3;
  const x0 = (CANVAS_W - total) / 2;
  const { ladder } = game;
  LADDER_RUNGS.forEach((rung, i) => {
    const x = x0 + i * (cardW + gap), y = 210, h = 300;
    const done = i < ladder.wins;
    const current = i === ladder.rung && !ladder.over;
    const f = fighterById(rung.fighterId);
    ctx.fillStyle = done ? 'rgba(47,214,163,0.18)' : current ? 'rgba(255,210,60,0.16)' : 'rgba(10,6,24,0.8)';
    roundRect(ctx, x, y, cardW, h, 16); ctx.fill();
    ctx.strokeStyle = done ? '#2fd6a3' : current ? '#ffd23c' : '#5a4a72';
    ctx.lineWidth = current ? 5 : 3;
    roundRect(ctx, x, y, cardW, h, 16); ctx.stroke();
    drawText(ctx, done ? '✓ BEATEN' : current ? '▶ NEXT' : 'LOCKED', x + cardW / 2, y + 40, 16, done ? '#2fd6a3' : current ? '#ffd23c' : '#8f86a8');
    drawText(ctx, rung.title, x + cardW / 2, y + 90, 17, f.color);
    ctx.save();
    ctx.translate(x + cardW / 2, y + 235);
    ctx.scale(1.0, 1.0);
    const fake = { def: f, side: 0, x: 0, y: 0, facing: 1, state: 'idle', stateT: 0, walkPhase: 0, flash: 0, meter: 0, attackKey: null, attack: null, blocking: false };
    drawFighter(ctx, fake, game.t);
    ctx.restore();
    drawText(ctx, f.name, x + cardW / 2, y + 272, 20, f.color);
    drawText(ctx, rung.venue, x + cardW / 2, y + 294, 12, '#cbb98a');
  });
  drawText(ctx, ladder.champion ? 'CHAMPION — the whole bridge is yours.' : ladder.over ? 'Run over — the ladder resets. Try again!' : ladderProgressText(ladder), CANVAS_W / 2, 560, 18, '#ffd23c');
  drawButton(440, 600, 400, 56, 'CONTINUE — CLICK / ENTER', game.t);
}

// --- Click / key routing ----------------------------------------------------
function handleClicks() {
  const click = input.consumeClick();
  audio.ensure();
  if (click) {
    // Mute button (top-right corner, always visible).
    if (click.x >= CANVAS_W - 52 && click.x <= CANVAS_W - 12 && click.y >= 128 && click.y <= 168) {
      audio.toggleMute();
      return;
    }
  }
  if (game.screen === 'title') {
    if ((click && click.x >= 440 && click.x <= 840 && click.y >= 380 && click.y <= 444) || input.wasPressed('Enter')) {
      audio.select(); game.screen = 'mode';
    }
  } else if (game.screen === 'mode') {
    if (click && click.x >= 180 && click.x <= 580 && click.y >= 220 && click.y <= 480) { audio.select(); game.mode = 'ladder'; game.screen = 'select'; game.selectDone = [false, false]; }
    else if (click && click.x >= 700 && click.x <= 1100 && click.y >= 220 && click.y <= 480) { audio.select(); game.mode = 'versus'; game.screen = 'select'; game.selectDone = [false, false]; }
    else if (input.wasPressed('Digit1')) { game.mode = 'ladder'; game.screen = 'select'; }
    else if (input.wasPressed('Digit2')) { game.mode = 'versus'; game.screen = 'select'; }
  } else if (game.screen === 'select') {
    const pickingP2 = game.mode === 'versus' && game.selectDone[0];
    const idx = pickingP2 ? 1 : 0;
    const cardW = 270, gap = 20, total = cardW * 4 + gap * 3;
    const x0 = (CANVAS_W - total) / 2;
    if (input.wasPressed('ArrowLeft') || input.wasPressed('KeyA')) game.selectIndex[idx] = (game.selectIndex[idx] + 3) % 4;
    if (input.wasPressed('ArrowRight') || input.wasPressed('KeyD')) game.selectIndex[idx] = (game.selectIndex[idx] + 1) % 4;
    let picked = -1;
    if (click) {
      for (let i = 0; i < 4; i++) {
        const x = x0 + i * (cardW + gap);
        if (inRect(click.x, click.y, { x, y: 130, w: cardW, h: 420 })) picked = i;
      }
    }
    if (input.wasPressed('Enter') || input.wasPressed('Space')) picked = game.selectIndex[idx];
    if (picked >= 0) {
      audio.select();
      game.selectIndex[idx] = picked;
      if (game.mode === 'ladder') {
        game.ladder.playerId = FIGHTERS[picked].id;
        game.ladder = createLadder();
        game.ladder.playerId = FIGHTERS[picked].id;
        startLadderBout();
      } else if (!game.selectDone[0]) {
        game.selectDone[0] = true;
        game.selectIndex[1] = (picked + 1) % 4;
      } else {
        startVersusBout();
      }
    }
  } else if (game.screen === 'boutEnd') {
    const next = (click && click.x >= 440 && click.x <= 840 && click.y >= 400 && click.y <= 460) || input.wasPressed('Enter');
    if (game.mode === 'versus' && click && click.x >= 440 && click.x <= 840 && click.y >= 480 && click.y <= 540) {
      game.screen = 'select'; game.selectDone = [false, false]; return;
    }
    if (next) {
      audio.select();
      if (game.mode === 'versus') { startVersusBout(); return; }
      ladderAdvance(game.ladder, game.winner === 0);
      if (game.ladder.champion) { game.screen = 'champion'; }
      else if (game.ladder.over) { game.screen = 'ladderEnd'; }
      else startLadderBout();
    }
  } else if (game.screen === 'ladderEnd') {
    if ((click && click.x >= 440 && click.x <= 840 && click.y >= 600 && click.y <= 656) || input.wasPressed('Enter')) {
      audio.select();
      game.ladder = createLadder();
      game.ladder.playerId = game.p1 ? game.p1.def.id : 'sura';
      game.screen = 'select';
    }
  } else if (game.screen === 'champion') {
    if ((click && click.x >= 440 && click.x <= 840 && click.y >= 380 && click.y <= 444) || input.wasPressed('Enter')) {
      audio.select();
      game.ladder = createLadder();
      game.screen = 'select';
    }
  }
  if (input.wasPressed('Escape')) {
    if (game.screen === 'mode' || game.screen === 'select') game.screen = game.screen === 'mode' ? 'title' : 'mode';
    else if (game.screen !== 'title') game.screen = 'title';
  }
  if (input.wasPressed('KeyO')) audio.toggleMute();
}

function drawMuteButton() {
  const x = CANVAS_W - 52, y = 128;
  ctx.fillStyle = 'rgba(10,6,24,0.72)';
  roundRect(ctx, x, y, 40, 40, 10); ctx.fill();
  ctx.strokeStyle = '#f5b942'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, 40, 40, 10); ctx.stroke();
  drawText(ctx, audio.muted ? '✕' : '♪', x + 20, y + 21, 20, audio.muted ? '#ff5a3c' : '#ffd23c');
}

// --- Main loop --------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(3, Math.max(1, Math.round((now - last) / 16.7)));
  last = now;
  game.t += 1;
  audio.musicTick();
  handleClicks();
  if ((game.screen === 'bout' || game.screen === 'boutEnd') && !game.shotFreeze) updateBout(dt);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (game.screen === 'title') drawTitle();
  else if (game.screen === 'mode') drawModeSelect();
  else if (game.screen === 'select') drawSelect();
  else if (game.screen === 'bout') drawBout();
  else if (game.screen === 'boutEnd') drawBoutEnd();
  else if (game.screen === 'ladderEnd') drawLadderScreen();
  else if (game.screen === 'champion') drawChampion();
  drawMuteButton();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot mode (?shot=cover|select|ladder|ko) — deterministic scenes.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot, { newBout, startLadderBout, audio });
  window.__gameReady = true;
}
requestAnimationFrame(frame);
