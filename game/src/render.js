// render.js — canvas 2D drawing: fighters, HUD, sparks and screens.
// Fighters are drawn as original vector characters: distinct silhouettes
// per fighter (Raka is wide and heavy, Bayu is slim and long-legged),
// with pose-driven limbs for jab, heavy, kick, sweep, block, hit and KO.
import { CANVAS_W, CANVAS_H, GROUND_Y, COLORS } from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawText(ctx, text, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawOutlinedText(ctx, text, x, y, size, color, outline = '#160a20', align = 'center') {
  ctx.font = `800 ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// --- Fighter sprite -------------------------------------------------------
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const h = d.height;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir, 1);
  // Ground shadow.
  const airH = Math.max(0, GROUND_Y - f.y);
  ctx.fillStyle = `rgba(0,0,0,${0.35 - Math.min(0.25, airH / 600)})`;
  ctx.beginPath();
  ctx.ellipse(0, 4, 34 - Math.min(14, airH / 12), 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'ko') { drawKoPose(ctx, d, flash); ctx.restore(); return; }
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.side * 2) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 7 : 0;
  const crouch = f.attackKey === 'sweep' && f.state === 'attack' ? 26 : (f.blocking ? 10 : 0);
  const lean = f.state === 'hit' ? -14 : (f.state === 'attack' && f.attackKey === 'heavy' ? 10 : 0);
  ctx.translate(lean, -crouch + bob * 0.3);
  ctx.rotate((lean * 0.01) + (f.state === 'hit' ? -0.18 : 0));
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#ffd9d9' : d.dark;
  const skin = flash ? '#ffffff' : d.skin;
  const cloth = flash ? '#e8e8e8' : d.cloth;
  // Legs.
  const legSpread = f.state === 'walk' ? walkSwing : 6;
  ctx.strokeStyle = dark; ctx.lineWidth = 11; ctx.lineCap = 'round';
  if (f.state === 'attack' && (f.attackKey === 'kick' || f.attackKey === 'sweep')) {
    // Extended striking leg.
    ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(58, f.attackKey === 'sweep' ? -16 : -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(10, -4); ctx.stroke();
  } else if (f.state === 'jump') {
    ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-16, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(16, -16); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-10 - legSpread, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(10 + legSpread, -4); ctx.stroke();
  }
  // Torso: sash + belt, silhouette width varies by fighter.
  const wHalf = d.width / 2;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-wHalf, -104); ctx.lineTo(wHalf, -104);
  ctx.lineTo(wHalf - 4, -50); ctx.lineTo(-wHalf + 4, -50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.fillRect(-wHalf, -62, wHalf * 2, 7); // sash
  ctx.fillStyle = cloth;
  ctx.fillRect(-wHalf, -52, wHalf * 2, 8); // belt
  // Head + headband / hat per fighter.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(4, -122, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.color;
  ctx.fillRect(-11, -136, 30, 6); // headband
  if (d.id === 'raka') { // stone drum hat
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(4, -134, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else if (d.id === 'nala') { // tide bun
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(-6, -136, 7, 0, Math.PI * 2); ctx.fill();
  } else if (d.id === 'bayu') { // kite tail ribbon
    ctx.fillStyle = d.accent;
    const wave = Math.sin(t * 0.12) * 5;
    ctx.beginPath(); ctx.moveTo(-12, -132); ctx.lineTo(-34, -122 + wave); ctx.lineTo(-12, -124); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#160a20';
  ctx.beginPath(); ctx.arc(10, -124, 2.2, 0, Math.PI * 2); ctx.fill(); // eye
  // Arms by pose.
  ctx.strokeStyle = skin; ctx.lineWidth = 9;
  const guard = f.blocking || f.state === 'blockstun';
  if (guard) {
    ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(30, -108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -84); ctx.lineTo(30, -88); ctx.stroke();
    ctx.strokeStyle = d.accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(30, -98, 14, -1.2, 1.2); ctx.stroke();
  } else if (f.state === 'attack' && f.attackKey === 'jab') {
    const ext = f.stateT < f.attack.startup ? 18 : 52;
    ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(10 + ext, -98); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -82); ctx.lineTo(20, -70); ctx.stroke();
    if (f.attackKey === 'jab' && d.id === 'sura') drawFlame(ctx, 10 + ext + 6, -98, 10);
  } else if (f.state === 'attack' && f.attackKey === 'heavy') {
    const ext = f.stateT < f.attack.startup ? 16 : 58;
    ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(10 + ext, -92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -82); ctx.lineTo(22, -66); ctx.stroke();
    if (d.id === 'sura') drawFlame(ctx, 10 + ext + 8, -92, 16);
    if (d.id === 'raka') { ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(10 + ext + 4, -92, 10, 0, Math.PI * 2); ctx.fill(); }
  } else if (f.state === 'attack' && f.attackKey === 'special') {
    const ext = f.stateT < f.attack.startup ? 16 : 60;
    ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(10 + ext, -120); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -82); ctx.lineTo(10 + ext, -112); ctx.stroke();
    drawSpecialAura(ctx, d, 10 + ext + 10, -116, t);
  } else if (f.state === 'hit') {
    ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(-14, -110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -82); ctx.lineTo(-10, -70); ctx.stroke();
  } else {
    // Idle / walk guard.
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 5 : Math.sin(t * 0.08) * 2;
    ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(28, -88 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -82); ctx.lineTo(24, -72 - swing); ctx.stroke();
  }
  // Meter-full glow ring.
  if (f.meter >= 100 && f.state !== 'ko') {
    ctx.strokeStyle = `rgba(255,210,60,${0.5 + 0.4 * Math.sin(t * 0.15)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -70, 62, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawKoPose(ctx, d, flash) {
  // Lying flat on the bridge: body horizontal, head at one end, X eyes.
  ctx.fillStyle = flash ? '#ffffff' : d.color;
  ctx.beginPath(); ctx.ellipse(0, -16, d.height / 2, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : d.dark;
  ctx.fillRect(-d.height / 2 + 8, -22, 26, 12); // belt
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath(); ctx.arc(d.height / 2 + 10, -16, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#160a20'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(d.height / 2 + 4, -22); ctx.lineTo(d.height / 2 + 16, -10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(d.height / 2 + 16, -22); ctx.lineTo(d.height / 2 + 4, -10); ctx.stroke();
  ctx.strokeStyle = flash ? '#ffffff' : d.skin; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-d.height / 2 + 6, -14); ctx.lineTo(-d.height / 2 - 14, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-d.height / 2 + 6, -20); ctx.lineTo(-d.height / 2 - 10, -30); ctx.stroke();
}

function drawFlame(ctx, x, y, r) {
  ctx.fillStyle = '#ff9d00';
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.3, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.55, r * 0.8, 0.2, 0, Math.PI * 2); ctx.fill();
}

function drawSpecialAura(ctx, d, x, y, t) {
  const colors = { sura: '#ff5a3c', bayu: '#2fd6a3', nala: '#2fb7ff', raka: '#c98a2e' };
  const c = colors[d.id] || '#ffd23c';
  for (let i = 0; i < 3; i++) {
    const a = t * 0.2 + (i * Math.PI * 2) / 3;
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- HUD ------------------------------------------------------------------
export function drawHud(ctx, game) {
  const { p1, p2, round, timeLeft, mode } = game;
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 24, 16, CANVAS_W - 48, 96, 14); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.lineWidth = 2;
  roundRect(ctx, 24, 16, CANVAS_W - 48, 96, 14); ctx.stroke();
  // Names + round pips.
  drawText(ctx, `${p1.def.name}  ${'●'.repeat(p1.wins)}${'○'.repeat(Math.max(0, 2 - p1.wins))}`, 48, 36, 20, p1.def.color, 'left');
  drawText(ctx, `${'○'.repeat(Math.max(0, 2 - p2.wins))}${'●'.repeat(p2.wins)}  ${p2.def.name}`, CANVAS_W - 48, 36, 20, p2.def.color, 'right');
  drawText(ctx, mode === 'ladder' ? `LADDER ${game.ladder.wins + 1}/4 — ${game.ladderRungTitle}` : 'VERSUS — BEST OF 3', CANVAS_W / 2, 36, 15, '#ffd23c');
  // Health bars.
  drawHealthBar(ctx, 48, 52, 480, 22, p1.hp, p1.def.color, false);
  drawHealthBar(ctx, CANVAS_W - 48 - 480, 52, 480, 22, p2.hp, p2.def.color, true);
  // Timer.
  ctx.fillStyle = '#160a20';
  ctx.beginPath(); ctx.arc(CANVAS_W / 2, 63, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.lineWidth = 3; ctx.stroke();
  drawText(ctx, String(Math.max(0, Math.ceil(timeLeft))), CANVAS_W / 2, 64, 26, '#fff');
  drawText(ctx, `ROUND ${round}`, CANVAS_W / 2, 96, 13, '#e8d9b0');
  // Meter bars.
  drawMeterBar(ctx, 48, 84, 300, 12, p1.meter, p1.def.color, false, p1.meter >= 100);
  drawMeterBar(ctx, CANVAS_W - 48 - 300, 84, 300, 12, p2.meter, p2.def.color, true, p2.meter >= 100);
  drawText(ctx, 'METER — H / M = SPECIAL', 48, 104, 11, '#cbb98a', 'left');
  // Combo counters.
  if (p1.combo >= 2) drawOutlinedText(ctx, `${p1.combo} HITS!`, 200, 170, 30, '#ffd23c');
  if (p2.combo >= 2) drawOutlinedText(ctx, `${p2.combo} HITS!`, CANVAS_W - 200, 170, 30, '#ffd23c');
}

function drawHealthBar(ctx, x, y, w, h, hp, color, flip) {
  ctx.fillStyle = '#1c0b22';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  const frac = Math.max(0, hp / 100);
  const bw = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color); grad.addColorStop(1, '#ffd23c');
  ctx.fillStyle = hp <= 25 ? '#ff2e4d' : grad;
  if (flip) { roundRect(ctx, x + w - bw, y, bw, h, 6); } else { roundRect(ctx, x, y, bw, h, 6); }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 6); ctx.stroke();
}

function drawMeterBar(ctx, x, y, w, h, meter, color, flip, full) {
  ctx.fillStyle = '#1c0b22';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  const frac = meter / 100;
  ctx.fillStyle = full ? COLORS.meterFull : COLORS.meter;
  if (flip) roundRect(ctx, x + w - w * frac, y, w * frac, h, 5);
  else roundRect(ctx, x, y, w * frac, h, 5);
  ctx.fill();
  if (full) drawText(ctx, 'SPECIAL READY!', x + w / 2, y + h / 2 + 1, 10, '#160a20', 'center', 900);
}

// --- Sparks ---------------------------------------------------------------
export function drawSparks(ctx, sparks, t) {
  for (const s of sparks) {
    const p = s.t / s.life;
    const alpha = 1 - p;
    if (s.kind === 'block') {
      ctx.strokeStyle = `rgba(170,230,255,${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s.x, s.y, 10 + p * 26, 0, Math.PI * 2); ctx.stroke();
      drawText(ctx, 'BLOCK', s.x, s.y - 34, 14, `rgba(170,230,255,${alpha})`);
    } else if (s.kind === 'armor') {
      ctx.strokeStyle = `rgba(255,220,120,${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(s.x, s.y, 8 + p * 20, 0, Math.PI * 2); ctx.stroke();
      drawText(ctx, 'ARMOR!', s.x, s.y - 34, 14, `rgba(255,220,120,${alpha})`);
    } else {
      const n = s.kind === 'heavy' ? 12 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + s.t * 0.3;
        const r = p * (s.kind === 'heavy' ? 52 : 34);
        ctx.strokeStyle = i % 2 ? `rgba(255,210,60,${alpha})` : `rgba(255,90,60,${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * r * 0.4, s.y + Math.sin(a) * r * 0.4);
        ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,240,180,${alpha})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, (1 - p) * 12 + 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawCenterBanner(ctx, lines, t) {
  let y = 250;
  for (const line of lines) {
    drawOutlinedText(ctx, line.text, CANVAS_W / 2, y, line.size, line.color);
    y += line.size + 14;
  }
}
