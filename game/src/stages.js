// stages.js — the Sky Lantern Bridge over the night market.
// An original stage: dusk sky, a low sun, paper lanterns on ropes,
// market stalls and crowd silhouettes below, wooden bridge planks
// under the fighters. Drawn fresh every frame from canvas primitives;
// nothing is loaded from a file.
import { CANVAS_W, CANVAS_H, GROUND_Y, COLORS, mulberry32 } from './config.js';

const rand = mulberry32(20261129);
const LANTERNS = [];
for (let i = 0; i < 26; i++) {
  LANTERNS.push({
    x: 30 + rand() * (CANVAS_W - 60),
    y: 46 + rand() * 130,
    r: 12 + rand() * 16,
    hue: ['#ff5a3c', '#ffd23c', '#ff9d00', '#ff7ab8', '#7ae0c3'][Math.floor(rand() * 5)],
    phase: rand() * Math.PI * 2,
    speed: 0.5 + rand() * 0.8,
  });
}
const STALLS = [];
for (let i = 0; i < 7; i++) {
  STALLS.push({
    x: 20 + i * 180 + rand() * 40,
    w: 120 + rand() * 40,
    color: ['#c0392b', '#0f766e', '#8e44ad', '#b7791f'][i % 4],
    lit: rand() > 0.3,
  });
}
const CROWD = [];
for (let i = 0; i < 34; i++) {
  CROWD.push({ x: 10 + rand() * (CANVAS_W - 20), h: 26 + rand() * 22, bob: rand() * 6.28 });
}

export function drawStage(ctx, t, champion) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.45, COLORS.skyMid);
  sky.addColorStop(0.78, COLORS.skyLow);
  sky.addColorStop(1, '#3a1526');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Low sun + glow.
  const sunX = 980, sunY = 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,210,122,0.9)');
  glow.addColorStop(1, 'rgba(255,210,122,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();
  // Distant rooftops of the night market.
  ctx.fillStyle = '#241031';
  for (let i = 0; i < 12; i++) {
    const x = i * 112, w = 96, h = 60 + ((i * 37) % 70);
    ctx.fillRect(x, 470 - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, 470 - h); ctx.lineTo(x + w / 2, 470 - h - 26); ctx.lineTo(x + w + 8, 470 - h);
    ctx.closePath(); ctx.fill();
  }
  // Market stalls with warm awnings and lamps.
  for (const s of STALLS) {
    ctx.fillStyle = '#1c0b22';
    ctx.fillRect(s.x, 520, s.w, 76);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - 8, 520); ctx.lineTo(s.x + s.w + 8, 520);
    ctx.lineTo(s.x + s.w - 6, 492); ctx.lineTo(s.x + 6, 492);
    ctx.closePath(); ctx.fill();
    if (s.lit) {
      ctx.fillStyle = 'rgba(255,210,122,0.95)';
      ctx.fillRect(s.x + 12, 536, s.w - 24, 18);
      ctx.fillStyle = 'rgba(255,180,80,0.25)';
      ctx.fillRect(s.x, 556, s.w, 40);
    }
  }
  // Crowd silhouettes cheering below the bridge.
  ctx.fillStyle = '#160a20';
  for (const c of CROWD) {
    const bob = Math.sin(t * 0.06 + c.bob) * 2;
    ctx.beginPath(); ctx.arc(c.x, 596 - c.h + bob, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(c.x - 8, 596 - c.h + 6 + bob, 16, c.h - 6);
  }
  // Lantern ropes across the sky.
  ctx.strokeStyle = 'rgba(20,8,30,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(CANVAS_W / 2, 130, CANVAS_W, 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 150); ctx.quadraticCurveTo(CANVAS_W / 2, 210, CANVAS_W, 142); ctx.stroke();
  // Paper lanterns, swaying and glowing.
  for (const L of LANTERNS) {
    const sway = Math.sin(t * 0.02 * L.speed + L.phase) * 7;
    const x = L.x + sway, y = L.y + Math.sin(t * 0.015 + L.phase) * 3;
    const g = ctx.createRadialGradient(x, y, 2, x, y, L.r * 2.2);
    g.addColorStop(0, L.hue + 'cc');
    g.addColorStop(1, L.hue + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, L.r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.hue;
    ctx.beginPath(); ctx.ellipse(x, y, L.r * 0.72, L.r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - 1.5, y - L.r - 5, 3, 5);
    ctx.fillStyle = '#ffd23c';
    ctx.fillRect(x - L.r * 0.3, y - L.r * 0.25, L.r * 0.6, 2);
  }
  // Champion gold: extra bright lanterns at the gate.
  if (champion) {
    ctx.fillStyle = 'rgba(255,210,122,0.16)';
    ctx.fillRect(0, 0, CANVAS_W, 210);
  }
  // The bridge: ropes, planks, shadow under the fighters.
  ctx.strokeStyle = COLORS.rope; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y - 96); ctx.lineTo(CANVAS_W, GROUND_Y - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y - 30); ctx.lineTo(CANVAS_W, GROUND_Y - 30); ctx.stroke();
  for (let x = 0; x < CANVAS_W; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? COLORS.plank : COLORS.bridge;
    ctx.fillRect(x, GROUND_Y, 60, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, GROUND_Y + 20, 60, 6);
  }
  ctx.fillStyle = COLORS.bridgeDark;
  ctx.fillRect(0, GROUND_Y + 26, CANVAS_W, CANVAS_H - GROUND_Y - 26);
  ctx.fillStyle = 'rgba(255,190,90,0.10)';
  ctx.fillRect(0, GROUND_Y + 26, CANVAS_W, 4);
}
