// CALIBER render: Swiss technical-manual / brutalist risograph on one canvas.
// Paper, ink, signal red, cobalt. Everything is drawn from live state; the
// hit boxes registered here are exactly what input.js clicks against.
import { CARDS, RELICS, SLOT_LABELS } from './data.js';
import { availableNodes, deckCurve, previewTurn, scaled } from './engine.js';
import { isRedline } from './core.js';

export const W = 1280, H = 720;
export const PAPER = '#F5F2EB', INK = '#121212', RED = '#E03A26', BLUE = '#1D4ED8', WHITE = '#FFFFFF';
export const DIAL = { x: 640, y: 348, r: 178 };
export const SLOT_POS = [
  { x: DIAL.x - 205, y: DIAL.y }, { x: DIAL.x, y: DIAL.y - 205 }, { x: DIAL.x + 205, y: DIAL.y },
];
export let hits = [];
function hit(x, y, w, h, action, data = {}) { hits.push({ x, y, w, h, action, ...data }); }
function rect(ctx, x, y, w, h, fill, line = INK, lw = 3) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
}
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 900) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color = INK, lh = null, align = 'left') {
  ctx.font = `700 ${size}px Arial, sans-serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) {
      text(ctx, line, x, yy, size, color, align, 700); yy += lh || size + 5; line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(ctx, line, x, yy, size, color, align, 700);
  return yy;
}
function paperBg(ctx) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(18,18,18,0.10)';
  for (let x = 14; x < W; x += 28) for (let y = 14; y < H; y += 28) {
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill();
  }
  rect(ctx, 10, 10, W - 20, H - 20, null, INK, 4);
}
function kindColor(kind) {
  return kind === 'STRIKE' ? RED : kind === 'GUARD' ? BLUE : kind === 'CURSE' ? INK : '#B8860B';
}
export function drawCard(ctx, x, y, w, h, inst, opts = {}) {
  const def = CARDS[inst.id];
  const col = kindColor(def.kind);
  // risograph misregistration: red and cobalt ghosts behind the ink plate
  rect(ctx, x + 5, y + 5, w, h, RED, null); rect(ctx, x - 4, y - 3, w, h, BLUE, null);
  rect(ctx, x, y, w, h, opts.dim ? '#DDD8CC' : WHITE, opts.selected ? RED : INK, opts.selected ? 6 : 4);
  rect(ctx, x, y, w, Math.max(30, h * 0.2), col, null);
  text(ctx, def.kind + (inst.up ? ' +' : ''), x + 10, y + Math.max(22, h * 0.145), Math.min(19, w * 0.11), WHITE);
  const dt = def.dt > 0 ? '+' + def.dt : '' + def.dt;
  ctx.beginPath(); ctx.arc(x + w - 26, y + Math.max(15, h * 0.1), 21, 0, 7);
  ctx.fillStyle = def.dt >= 0 ? RED : BLUE; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, dt, x + w - 26, y + Math.max(15, h * 0.1) + 7, 20, WHITE, 'center');
  const nameSize = w > 200 ? 25 : h < 130 ? 15 : 17;
  const nameEnd = wrap(ctx, def.name, x + 10, y + h * 0.2 + nameSize + 4, h < 130 ? w - 58 : w - 18, nameSize, INK, nameSize + 2);
  if (h > 220) { // draft-size cards get a big dial motif, not empty paper
    drawGear(ctx, x + w / 2, y + h * 0.52, 58, 12, col, 0.4);
    ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.52, 44, 0, 7); ctx.fillStyle = WHITE; ctx.fill();
    text(ctx, def.kind, x + w / 2, y + h * 0.52 + 8, 24, col, 'center');
    text(ctx, 'TORQUE ' + (def.dt > 0 ? '+' + def.dt : def.dt), x + w / 2, y + h * 0.52 + 86, 20, INK, 'center');
  }
  const big = def.dmg ? scaled(inst, 'dmg') + ' DMG' : def.blk ? scaled(inst, 'blk') + ' BLOCK'
    : def.perTorque ? '4 x TORQUE' : def.blkPerTorque ? '3 x TORQUE' : def.curse ? 'DEAD WEIGHT' : '';
  if (big) text(ctx, big, x + 10, Math.max(nameEnd + (h < 130 ? 24 : 30), y + h - 52), w > 200 ? 30 : h < 130 ? 19 : 21, col);
  if (h >= 130) wrap(ctx, def.text, x + 10, y + h - 30, w > 200 ? w - 18 : w - 44, w > 200 ? 16 : 12.5, INK, 16);
  if (opts.key) text(ctx, opts.key, x + w - 12, y + h - 10, 15, RED, 'right');
}
function topBar(ctx, run) {
  rect(ctx, 10, 10, W - 20, 56, INK, null);
  text(ctx, 'CALIBER', 30, 50, 36, PAPER);
  text(ctx, 'ESCAPEMENT DECKBUILDER', 205, 48, 16, RED);
  const c = run.combat;
  const items = [
    ['HP', `${run.hp}/${run.maxHp}`, run.hp <= 15 ? RED : PAPER],
    ['TORQUE', c ? `${c.torque}/6` : '—', c && isRedline(c.torque) ? RED : PAPER],
    ['BLOCK', c ? `${c.block}` : '0', BLUE === '#1D4ED8' ? '#7FA6FF' : PAPER],
    ['DECK', `${run.deck.length}`, PAPER],
    ['COGS', `${run.cogs}`, PAPER],
    ['ROOM', `${Math.min(run.step + (run.screen === 'map' ? 1 : 0), 8)}/8`, PAPER],
  ];
  items.forEach(([label, val, col], i) => {
    const x = 470 + i * 132;
    text(ctx, label, x, 32, 13, '#B9B2A4');
    text(ctx, val, x, 58, 26, col);
  });
  if (run.relics.length) text(ctx, 'RELICS: ' + run.relics.map((r) => RELICS[r].name).join(' · '), 30, 84, 13, BLUE);
}
function drawGear(ctx, x, y, r, teeth, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    ctx.save(); ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-r * 0.14, -r * 1.18, r * 0.28, r * 0.42); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, 7); ctx.fill();
  ctx.restore();
}
function drawEnemyGlyph(ctx, glyph, x, y, s, now) {
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.fillStyle = INK;
  const bob = Math.sin(now / 420 + x) * 4;
  ctx.translate(0, bob);
  if (glyph === 'hound') {
    ctx.fillRect(-s, -s * 0.3, s * 1.7, s * 0.62);
    ctx.beginPath(); ctx.moveTo(s * 0.55, -s * 0.3); ctx.lineTo(s * 1.25, -s * 0.05); ctx.lineTo(s * 0.55, s * 0.32); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.3); ctx.lineTo(-s * 1.15, -s * 0.95); ctx.lineTo(-s * 0.35, -s * 0.3); ctx.fill();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(s * 0.72, -s * 0.12, 6, 0, 7); ctx.fill();
    ctx.fillStyle = INK; [-0.75, -0.25, 0.3].forEach((p) => ctx.fillRect(s * p, s * 0.32, 12, s * 0.55));
    drawGear(ctx, -s * 0.15, 0, s * 0.3, 8, RED, now / 900);
  } else if (glyph === 'sentry') {
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * 0.35); ctx.stroke();
    drawGear(ctx, 0, -s, s * 0.34, 9, BLUE, -now / 1200);
    ctx.beginPath(); ctx.arc(0, s * 0.62, s * 0.42, 0, 7); ctx.fillStyle = RED; ctx.fill(); ctx.stroke();
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(0, s * 0.62, s * 0.16, 0, 7); ctx.fill();
  } else if (glyph === 'hopper') {
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.85, s * 0.55, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = RED; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.4); ctx.lineTo(-s * 0.9, s); ctx.lineTo(-s * 0.2, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.35); ctx.lineTo(s * 0.95, s); ctx.stroke();
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(s * 0.45, -s * 0.28, 9, 0, 7); ctx.fill();
  } else if (glyph === 'grinder') {
    drawGear(ctx, -s * 0.42, 0, s * 0.62, 10, INK, now / 700);
    drawGear(ctx, s * 0.5, -s * 0.1, s * 0.48, 9, RED, -now / 700);
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(s * 0.5, -s * 0.1, 8, 0, 7); ctx.fill();
  } else if (glyph === 'twin') {
    [-0.5, 0.5].forEach((p, i) => {
      ctx.strokeStyle = i ? RED : BLUE; ctx.lineWidth = 8; ctx.beginPath();
      for (let t = 0; t <= 20; t++) {
        const px = s * p + Math.sin(t * 1.5) * s * 0.22, py = -s + (t / 20) * s * 1.7;
        t ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      } ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * p, s * 0.82, s * 0.24, 0, 7); ctx.fill();
    });
  } else { // warden + boss: a clock face that stares back
    const r = glyph === 'boss' ? s * 1.05 : s * 0.85;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = WHITE; ctx.fill(); ctx.lineWidth = 10; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = i % 3 ? INK : RED; ctx.lineWidth = i % 3 ? 4 : 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
      ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.55, -r * 0.4); ctx.stroke();
    ctx.strokeStyle = RED; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.25, r * 0.7); ctx.stroke();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
    drawGear(ctx, -r * 0.95, r * 0.8, r * 0.3, 8, BLUE, now / 1000);
    drawGear(ctx, r * 0.95, r * 0.8, r * 0.3, 8, RED, -now / 1000);
  }
  ctx.restore();
}
function intentChip(ctx, it, x, y) {
  const col = it.kind === 'hit' ? (it.intercepted ? BLUE : RED) : INK;
  rect(ctx, x, y, 262, 40, col, INK, 3);
  const label = it.kind === 'hit'
    ? (it.intercepted ? `INTERCEPT ${it.amount}>${Math.ceil(it.amount / 2)} DMG @${SLOT_LABELS[it.slot]}`
                      : `INTENT ${it.amount} DMG @${SLOT_LABELS[it.slot]}`)
    : it.kind === 'block' ? `INTENT: +${it.amount} BLOCK`
    : it.kind === 'buff' ? `INTENT: +${it.amount} STRENGTH` : 'INTENT: JAM YOUR DECK';
  text(ctx, label, x + 10, y + 27, label.length > 30 ? 15 : 17, WHITE);
}
function drawEnemyPanel(ctx, run, e, x, y, now) {
  const w = 300, h = e.boss ? 292 : 252;
  rect(ctx, x + 6, y + 6, w, h, e.boss ? RED : BLUE, null);
  rect(ctx, x, y, w, h, WHITE, INK, 4);
  rect(ctx, x, y, w, 40, e.boss ? RED : INK, null);
  text(ctx, e.name, x + 12, y + 29, e.name.length > 20 ? 14 : 21, WHITE);
  if (e.elite) text(ctx, 'ELITE', x + w - 12, y + 29, 16, RED, 'right');
  if (e.boss) text(ctx, e.phase === 2 ? 'PHASE II' : 'PHASE I', x + w - 14, y + 64, 17, RED, 'right');
  drawEnemyGlyph(ctx, e.glyph, x + w / 2, y + (e.boss ? 128 : 112), e.boss ? 62 : 52, now);
  const hy = y + h - (e.intents.length * 46 + 52);
  rect(ctx, x + 14, hy, w - 28, 22, '#DDD8CC', INK, 3);
  rect(ctx, x + 14, hy, (w - 28) * Math.max(0, e.hp / e.maxHp), 22, RED, null);
  text(ctx, `HP ${Math.max(0, e.hp)}/${e.maxHp}${e.block ? '  BLOCK ' + e.block : ''}${e.cracked ? '  CRACKED x' + e.cracked : ''}${e.strength ? '  STR +' + e.strength : ''}`,
    x + w / 2, hy + 17, 16, INK, 'center');
  e.intents.forEach((it, i) => intentChip(ctx, it, x + 19, hy + 30 + i * 46));
  return { x, y, w, h };
}
function arrow(ctx, x1, y1, x2, y2, color, label) {
  ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.setLineDash([14, 8]);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 46, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(y2 - (Math.min(y1, y2) - 46), x2 - (x1 + x2) / 2);
  ctx.fillStyle = color; ctx.save(); ctx.translate(x2, y2); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-24, -13); ctx.lineTo(-24, 13); ctx.closePath(); ctx.fill(); ctx.restore();
  if (label) {
    const mx = (x1 + x2) / 2 - 36, my = Math.min(y1, y2) - 52;
    rect(ctx, mx - 92, my - 17, 184, 30, color, INK, 3);
    text(ctx, label, mx, my + 5, 16, WHITE, 'center');
  }
}

function drawDial(ctx, run, now, mouse) {
  const c = run.combat;
  const preview = previewTurn(run);
  // torque arc segments 0-6 inside the ring, 5-6 in redline red
  ctx.beginPath(); ctx.arc(DIAL.x + 7, DIAL.y + 7, DIAL.r, 0, 7); ctx.fillStyle = RED; ctx.fill();
  ctx.beginPath(); ctx.arc(DIAL.x - 6, DIAL.y - 5, DIAL.r, 0, 7); ctx.fillStyle = BLUE; ctx.fill();
  ctx.beginPath(); ctx.arc(DIAL.x, DIAL.y, DIAL.r, 0, 7); ctx.fillStyle = WHITE; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0;
    ctx.strokeStyle = INK; ctx.lineWidth = big ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(DIAL.x + Math.cos(a) * (DIAL.r - (big ? 26 : 14)), DIAL.y + Math.sin(a) * (DIAL.r - (big ? 26 : 14)));
    ctx.lineTo(DIAL.x + Math.cos(a) * (DIAL.r - 4), DIAL.y + Math.sin(a) * (DIAL.r - 4)); ctx.stroke();
  }
  for (let t = 0; t <= 6; t++) {
    const a = Math.PI * 0.75 + (t / 6) * Math.PI * 1.5;
    const x = DIAL.x + Math.cos(a) * (DIAL.r - 52), y = DIAL.y + Math.sin(a) * (DIAL.r - 52);
    ctx.beginPath(); ctx.arc(x, y, 19, 0, 7);
    ctx.fillStyle = t <= c.torque ? (t >= 5 ? RED : t >= 3 ? '#E8A33D' : BLUE) : '#DDD8CC';
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, '' + t, x, y + 7, 19, t <= c.torque ? WHITE : INK, 'center');
  }
  text(ctx, 'TORQUE', DIAL.x, DIAL.y - 58, 20, INK, 'center');
  text(ctx, `${c.torque}/6`, DIAL.x, DIAL.y + 18, 76, isRedline(c.torque) ? RED : INK, 'center');
  const status = c.overclock > 0 ? `OVERCLOCK x1.5 (${c.overclock})`
    : isRedline(c.torque) ? 'REDLINE x1.5 SNAPBACK!' : 'ENERGY = TORQUE';
  const pulse = isRedline(c.torque) && Math.floor(now / 350) % 2 === 0;
  rect(ctx, DIAL.x - 132, DIAL.y + 34, 264, 34, pulse ? RED : INK, null);
  text(ctx, status, DIAL.x, DIAL.y + 58, 17, WHITE, 'center');
  // needle to previewed end torque
  const a = Math.PI * 0.75 + (preview.endTorque / 6) * Math.PI * 1.5;
  ctx.strokeStyle = RED; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(DIAL.x, DIAL.y + 78);
  ctx.lineTo(DIAL.x + Math.cos(a) * 92, DIAL.y + 78 + Math.sin(a) * 30); ctx.stroke();
  // the three dial slots
  SLOT_POS.forEach((p, slot) => {
    const w = 158, h = 112, x = p.x - w / 2, y = p.y - h / 2;
    const inst = c.slots[slot];
    const jammed = slot === c.jammedSlot;
    if (inst) drawCard(ctx, x, y, w, h, inst, {});
    else {
      rect(ctx, x, y, w, h, jammed ? '#3A3A3A' : 'rgba(255,255,255,0.72)', jammed ? RED : INK, 4);
      text(ctx, jammed ? 'JAMMED' : SLOT_LABELS[slot], p.x, p.y - 4, 21, jammed ? RED : INK, 'center');
      text(ctx, jammed ? 'PHASE II LOCK' : 'DROP CARD ' + 'QWE'[slot], p.x, p.y + 24, 14, jammed ? WHITE : BLUE, 'center');
    }
    const step = preview.steps[slot];
    if (step) text(ctx, `-> TORQUE ${step.torque}${step.overclock ? ' x1.5' : ''}`, p.x, y + h + 22, 16, step.overclock ? RED : BLUE, 'center');
    hit(x, y, w, h, 'slot', { slot });
  });
}
function drawCombat(ctx, run, now, mouse) {
  const c = run.combat;
  const alive = c.enemies.filter((e) => e.hp > 0);
  const panels = [];
  if (alive.length === 1 && alive[0].boss) {
    panels.push(drawEnemyPanel(ctx, run, alive[0], 36, 96, now));
    // boss second-intent explainer plate on the right
    rect(ctx, 944, 96, 300, 292, INK, INK, 4);
    text(ctx, 'TWO INTENTS', 964, 140, 30, RED);
    text(ctx, 'EVERY TURN', 964, 174, 30, PAPER);
    wrap(ctx, 'Guard the exact slot each red arrow points at. An intercepted hit lands at half strength. In Phase II the 12 slot jams shut and every hit gains +3.', 964, 214, 262, 18, PAPER, 24);
    rect(ctx, 964, 330, 260, 44, isRedline(c.torque) ? RED : BLUE, null);
    text(ctx, isRedline(c.torque) ? 'SNAPBACK: -5 HP + CURSE' : 'END BELOW 5: NO SNAPBACK', 1094, 359, 17, WHITE, 'center');
  } else {
    alive.forEach((e, i) => panels.push(drawEnemyPanel(ctx, run, e, i === 0 ? 36 : 944, 96, now)));
    if (alive.length === 1) {
      rect(ctx, 944, 96, 300, 252, INK, INK, 4);
      text(ctx, 'READ THE', 964, 142, 32, PAPER); text(ctx, 'RED ARROW', 964, 180, 32, RED);
      wrap(ctx, 'It names the slot under attack. Put a GUARD card in that exact slot and the hit is halved: INTERCEPT -50%.', 964, 222, 262, 18, PAPER, 24);
    }
  }
  drawDial(ctx, run, now, mouse);
  // intent arrows on top of the dial rim
  alive.forEach((e, i) => {
    const p = panels[i]; if (!p) return;
    e.intents.filter((it) => it.kind === 'hit').forEach((it) => {
      const target = SLOT_POS[it.slot];
      const sx = p.x < 640 ? p.x + p.w : p.x, sy = p.y + p.h - 40;
      arrow(ctx, sx, sy, target.x + (target.x < sx ? 84 : -84), target.y - 30,
        it.intercepted ? BLUE : RED, it.intercepted ? `INTERCEPT -50% = ${Math.ceil(it.amount / 2)}` : `${it.amount} DMG -> ${SLOT_LABELS[it.slot]}`);
    });
  });
  // live preview plate (left) + log / execute (right)
  const pv = previewTurn(run);
  rect(ctx, 36, 398, 300, 136, WHITE, INK, 4);
  text(ctx, `LIVE PREVIEW 9>12>3 · TURN ${c.turn}`, 52, 424, 17, INK);
  text(ctx, `DMG ${pv.damage}   BLOCK +${pv.block}`, 52, 456, 24, RED);
  text(ctx, `TORQUE ${c.torque} -> ${pv.endTorque}${pv.snapback ? '  SNAPBACK!' : ''}`, 52, 486, 20, pv.snapback ? RED : BLUE);
  text(ctx, `INCOMING ${pv.incoming}  NET HP -${pv.netHp}`, 52, 514, 18, INK);
  rect(ctx, 944, 412, 300, 66, pv.valid ? RED : '#8A8578', INK, 4);
  text(ctx, 'EXECUTE DIAL  [SPACE]', 1094, 454, 24, WHITE, 'center');
  hit(944, 412, 300, 66, 'execute');
  rect(ctx, 944, 486, 300, 48, WHITE, INK, 3);
  text(ctx, 'MAP [M]   DECK [D]   CLEAR [C]', 1094, 517, 17, INK, 'center');
  hit(944, 486, 300, 48, 'deckview');
  // hand
  const hand = c.hand, cw = 166, ch = 138, gap = 10;
  const totalW = hand.length * cw + (hand.length - 1) * gap;
  const x0 = (W - totalW) / 2;
  text(ctx, `HAND — click a card, then a slot (keys 1-6, then Q/W/E)`, W / 2, 546, 16, INK, 'center');
  hand.forEach((inst, i) => {
    const sel = c.selected === i;
    const x = x0 + i * (cw + gap), y = 554 - (sel ? 22 : 0);
    drawCard(ctx, x, y, cw, ch, inst, { selected: sel, key: '[' + (i + 1) + ']', dim: CARDS[inst.id].curse });
    hit(x, y, cw, ch, 'hand', { index: i });
  });
  // draw + discard piles flanking the hand
  [[36, 'DRAW', c.drawPile.length, BLUE], [1132, 'DISCARD', c.discard.length, RED]].forEach(([x, label, n, col]) => {
    rect(ctx, x + 5, 559, 104, 134, col, null);
    rect(ctx, x, 554, 104, 134, INK, INK, 4);
    text(ctx, label, x + 52, 592, 17, PAPER, 'center');
    text(ctx, '' + n, x + 52, 646, 44, PAPER, 'center');
    text(ctx, 'CARDS', x + 52, 674, 13, PAPER, 'center');
  });
  if (run.showDeck) drawDeckOverlay(ctx, run);
  if (run.showMap) drawMap(ctx, run, now, true);
}
function drawDeckOverlay(ctx, run) {
  rect(ctx, 190, 92, 900, 540, 'rgba(245,242,235,0.97)', INK, 5);
  text(ctx, `YOUR DECK — ${run.deck.length} CARDS  [D / click to close]`, 640, 140, 30, INK, 'center');
  const curve = deckCurve(run);
  text(ctx, 'TORQUE CURVE  ' + Object.entries(curve).map(([k, v]) => `${k}: ${v}`).join('    '), 640, 176, 20, BLUE, 'center');
  run.deck.slice(0, 18).forEach((inst, i) => {
    const x = 226 + (i % 6) * 142, y = 198 + Math.floor(i / 6) * 138;
    drawCard(ctx, x, y, 132, 126, inst, {});
  });
  hit(190, 92, 900, 540, 'closedeck');
}
function nodePos(n) {
  if (n.ring === 3) return { x: 588, y: 392 };
  const r = n.ring === 1 ? 292 : 192, a = (n.angle * Math.PI) / 180;
  return { x: 588 + Math.cos(a) * r, y: 392 + Math.sin(a) * r * 0.86 };
}
function drawMap(ctx, run, now, overlay = false) {
  if (overlay) rect(ctx, 10, 66, W - 20, H - 76, 'rgba(245,242,235,0.96)', null);
  text(ctx, 'ORRERY MAP — WALK INWARD TO THE CORE', 588, 108, 34, INK, 'center');
  text(ctx, 'RING I (outer)  >  RING II  >  THE CORE.  Pick a glowing room.', 588, 136, 18, BLUE, 'center');
  [292, 192].forEach((r, i) => {
    ctx.beginPath(); ctx.ellipse(588, 392, r, r * 0.86, 0, 0, 7);
    ctx.strokeStyle = i ? BLUE : INK; ctx.lineWidth = 4; ctx.setLineDash([16, 10]); ctx.stroke(); ctx.setLineDash([]);
  });
  const avail = new Set(availableNodes(run).map((n) => n.id));
  // route spokes
  run.nodes.forEach((n) => {
    const p = nodePos(n);
    ctx.strokeStyle = 'rgba(18,18,18,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(588, 392); ctx.lineTo(p.x, p.y); ctx.stroke();
  });
  run.nodes.forEach((n) => {
    const p = nodePos(n), isAvail = avail.has(n.id) && !overlay;
    const visited = run.visited.includes(n.id);
    const r = n.ring === 3 ? 56 : 36;
    const pulse = isAvail && Math.floor(now / 400) % 2 === 0;
    ctx.beginPath(); ctx.arc(p.x + 5, p.y + 5, r, 0, 7); ctx.fillStyle = RED; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = n.ring === 3 ? RED : isAvail ? (pulse ? BLUE : WHITE) : visited ? INK : WHITE;
    ctx.fill(); ctx.lineWidth = isAvail ? 6 : 4; ctx.strokeStyle = INK; ctx.stroke();
    const icon = n.type === 'boss' ? 'CORE' : n.type === 'foundry' ? 'UP' : n.type === 'calibration' ? '+HP'
      : n.type === 'treasury' ? 'RELIC' : n.enemy === 'warden' ? 'ELITE' : 'FIGHT';
    text(ctx, visited ? 'X' : icon, p.x, p.y + 7, n.ring === 3 ? 24 : 15,
      (n.ring === 3 || visited || (isAvail && pulse)) ? WHITE : INK, 'center');
    text(ctx, n.label, p.x, p.y + r + 20, 14, isAvail ? BLUE : INK, 'center');
    if (isAvail) hit(p.x - r, p.y - r, r * 2, r * 2, 'node', { id: n.id });
  });
  // side plate: deck + run status
  rect(ctx, 972, 150, 272, 448, WHITE, INK, 4);
  text(ctx, 'RUN LEDGER', 992, 190, 24, INK);
  const curve = deckCurve(run);
  const rows = [`HP ${run.hp}/${run.maxHp}`, `DECK ${run.deck.length} CARDS`, `COGS ${run.cogs}`,
    `ROOMS CLEARED ${run.roomsCleared}`, `STEP ${Math.min(run.step + 1, 8)} OF 8`, '',
    'TORQUE CURVE', ...Object.entries(curve).map(([k, v]) => `  ${k} : ${'█'.repeat(v)} ${v}`), '',
    'RELICS', ...(run.relics.length ? run.relics.map((r) => '  ' + RELICS[r].name) : ['  none yet'])];
  rows.forEach((row, i) => text(ctx, row, 992, 224 + i * 23, 16, i === 6 || i === 13 ? BLUE : INK));
  if (overlay) { text(ctx, '[M] CLOSE MAP', 588, 688, 18, RED, 'center'); hit(10, 66, W - 20, H - 76, 'closemap'); }
}
function drawDraft(ctx, run, now) {
  const d = run.draft;
  const isRelic = d.kind === 'relic';
  text(ctx, isRelic ? 'TREASURY — TAKE ONE RELIC' : 'ROOM CLEARED — DRAFT ONE CARD', W / 2, 128, 42, INK, 'center');
  text(ctx, isRelic ? 'Relics bend the rules for the rest of the run.'
    : `+${d.cogs || 0} Cogs banked. Your deck is ${run.deck.length} cards; make it stranger.`, W / 2, 162, 20, BLUE, 'center');
  d.options.forEach((id, i) => {
    const x = 196 + i * 308, y = 196, w = 272, h = 372;
    if (isRelic) {
      rect(ctx, x + 6, y + 6, w, h, RED, null); rect(ctx, x, y, w, h, WHITE, INK, 4);
      rect(ctx, x, y, w, 64, BLUE, null); text(ctx, 'RELIC', x + 16, y + 44, 26, WHITE);
      drawGear(ctx, x + w / 2, y + 168, 62, 10, INK, now / 1400 + i);
      wrap(ctx, RELICS[id].name, x + w / 2, y + 282, w - 30, 26, INK, 30, 'center');
      wrap(ctx, RELICS[id].text, x + w / 2, y + 330, w - 36, 18, BLUE, 23, 'center');
    } else drawCard(ctx, x, y, w, h, { id, up: false }, { key: '[' + (i + 1) + ']' });
    hit(x, y, w, h, 'draft', { index: i });
  });
  const curve = deckCurve(run);
  text(ctx, 'DECK TORQUE CURVE   ' + Object.entries(curve).map(([k, v]) => `${k}: ${'█'.repeat(v)} ${v}`).join('     '), W / 2, 612, 20, INK, 'center');
  rect(ctx, 540, 632, 200, 50, INK, INK, 3);
  text(ctx, 'SKIP  [0]', 640, 665, 22, PAPER, 'center');
  hit(540, 632, 200, 50, 'draft', { index: -1 });
}
function drawFoundry(ctx, run) {
  text(ctx, 'FOUNDRY — ' + (run.foundryMode === 'upgrade' ? 'UPGRADE ONE CARD (+40%)' : 'PURGE ONE CARD FOREVER'), W / 2, 122, 38, INK, 'center');
  [['upgrade', 'UPGRADE'], ['purge', 'PURGE']].forEach(([mode, label], i) => {
    const x = 470 + i * 180;
    rect(ctx, x, 140, 160, 46, run.foundryMode === mode ? RED : WHITE, INK, 4);
    text(ctx, label, x + 80, 171, 21, run.foundryMode === mode ? WHITE : INK, 'center');
    hit(x, 140, 160, 46, 'foundrymode', { mode });
  });
  run.deck.slice(0, 16).forEach((inst, i) => {
    const x = 92 + (i % 8) * 140, y = 212 + Math.floor(i / 8) * 196;
    drawCard(ctx, x, y, 128, 178, inst, { dim: run.foundryMode === 'upgrade' && (inst.up || CARDS[inst.id].curse) });
    hit(x, y, 128, 178, 'foundry', { index: i });
  });
  text(ctx, 'One service, then back to the orrery. Upgraded cards keep their torque cost.', W / 2, 648, 18, BLUE, 'center');
}
function drawCalibration(ctx, run) {
  text(ctx, 'CALIBRATION — TRUE THE NEEDLE', W / 2, 150, 44, INK, 'center');
  const opts = [
    ['heal', 'REPAIR', `Heal 18 HP (${run.hp} -> ${Math.min(run.maxHp, run.hp + 18)})`, RED],
    ['upgrade', 'RECALIBRATE', 'Upgrade a card in your deck (+40%)', BLUE],
  ];
  opts.forEach(([choice, title, body, col], i) => {
    const x = 256 + i * 400, y = 220;
    rect(ctx, x + 6, y + 6, 368, 300, col, null); rect(ctx, x, y, 368, 300, WHITE, INK, 4);
    text(ctx, title, x + 184, y + 92, 40, col, 'center');
    wrap(ctx, body, x + 184, y + 170, 320, 22, INK, 30, 'center');
    hit(x, y, 368, 300, 'calibration', { choice });
  });
}
function drawTitle(ctx, run, now) {
  drawGear(ctx, 640, 252, 148, 14, INK, now / 4000);
  ctx.beginPath(); ctx.arc(640, 252, 130, 0, 7); ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = i % 3 ? INK : RED; ctx.lineWidth = i % 3 ? 4 : 9;
    ctx.beginPath(); ctx.moveTo(640 + Math.cos(a) * 102, 252 + Math.sin(a) * 102);
    ctx.lineTo(640 + Math.cos(a) * 122, 252 + Math.sin(a) * 122); ctx.stroke();
  }
  text(ctx, 'CALIBER', 644, 278, 84, RED, 'center');
  text(ctx, 'CALIBER', 636, 272, 84, INK, 'center');
  text(ctx, 'A ROGUELIKE DECKBUILDER ON A CLOCK FACE', 640, 452, 24, BLUE, 'center');
  wrap(ctx, 'Slot cards at 9, 12 and 3 o\'clock. They fire in order and move your Torque 0-6. Redline hits 1.5x — but ending there snaps back. Guard the exact slot the red arrow names to intercept it.', 640, 492, 860, 19, INK, 26, 'center');
  rect(ctx, 490, 548, 300, 72, RED, INK, 5);
  text(ctx, 'START RUN  [ENTER]', 640, 595, 28, WHITE, 'center');
  hit(490, 548, 300, 72, 'start');
  text(ctx, 'Mouse + keyboard 1-6 / Q W E / SPACE / M / D   ·   8 rooms to the Core   ·   seed ' + run.seed, 640, 664, 16, INK, 'center');
}
function drawEnd(ctx, run, won) {
  text(ctx, won ? 'THE CORE STOPS.' : 'THE DIAL STOPS YOU.', W / 2, 210, 64, won ? BLUE : RED, 'center');
  text(ctx, won ? 'You beat THE GRAND CHRONOMETRIST.' : 'Your run ends on the orrery.', W / 2, 262, 24, INK, 'center');
  const rows = [`ROOMS CLEARED ${run.roomsCleared}`, `TURNS TAKEN ${run.turnsTotal}`,
    `DECK ${run.deck.length} CARDS`, `COGS ${run.cogs}`, `HP LEFT ${Math.max(0, run.hp)}/${run.maxHp}`,
    `RELICS ${run.relics.length ? run.relics.map((r) => RELICS[r].name).join(', ') : 'none'}`];
  rows.forEach((row, i) => text(ctx, row, W / 2, 330 + i * 36, 23, INK, 'center'));
  rect(ctx, 490, 572, 300, 68, INK, INK, 4);
  text(ctx, 'NEW RUN  [ENTER]', 640, 615, 26, PAPER, 'center');
  hit(490, 572, 300, 68, 'restart');
}
export function render(run, ctx, mouse, now) {
  hits = [];
  paperBg(ctx);
  if (run.screen === 'title') { drawTitle(ctx, run, now); return; }
  topBar(ctx, run);
  if (run.screen === 'combat') drawCombat(ctx, run, now, mouse);
  else if (run.screen === 'map') drawMap(ctx, run, now);
  else if (run.screen === 'draft') drawDraft(ctx, run, now);
  else if (run.screen === 'foundry') drawFoundry(ctx, run);
  else if (run.screen === 'calibration') drawCalibration(ctx, run);
  else if (run.screen === 'win') drawEnd(ctx, run, true);
  else if (run.screen === 'lose') drawEnd(ctx, run, false);
  // combat log strip + floaters
  if (run.screen === 'combat' && run.log.length) {
    rect(ctx, 36, 694, 1208, 22, INK, null);
    text(ctx, run.log[0], 52, 710, 15, PAPER);
  }
  run.floaters = run.floaters.filter((f) => now - f.born < 1100);
  run.floaters.forEach((f) => {
    const t = (now - f.born) / 1100;
    ctx.globalAlpha = 1 - t;
    text(ctx, f.text, f.x, f.y - t * 56, 34, f.color, 'center');
    ctx.globalAlpha = 1;
  });
}
