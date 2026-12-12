// CALIBER boot: canvas, resize, the render loop, and ?stage=1..4 presets
// that pose real game states for screenshots (same code paths as play).
import { render, W, H } from './render.js';
import { makeInput } from './input.js';
import {
  cardInstance, chooseDraft, createRun, enterNode, nodeById, planCard,
  refreshIntercepts, spawnEnemy, rollIntents,
} from './engine.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
let run = createRun(seed);
const mouse = { x: -1, y: -1 };

function restart() {
  run = createRun(seed + Math.floor(Math.random() * 100000));
  bind();
}
let input = makeInput(run, restart);
function bind() { input = makeInput(run, restart); }

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
addEventListener('resize', fit); fit();
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointermove', (ev) => Object.assign(mouse, toGame(ev)));
canvas.addEventListener('pointerdown', (ev) => { const p = toGame(ev); input.click(p.x, p.y); });
addEventListener('keydown', (ev) => {
  if (ev.key === ' ') ev.preventDefault();
  input.key(ev.key);
});

// Screenshot stages: build the state through the same engine calls a player
// makes, then freeze on that screen. stage=1 combat hero, 2 orrery map,
// 3 draft, 4 boss phase II at redline.
function stage(n) {
  if (n === 1) {
    run.screen = 'map';
    enterNode(run, nodeById(run, 'o0')); // Tick-Hound, then add a second foe
    const c = run.combat;
    const sentry = spawnEnemy('sentry'); rollIntents(sentry);
    c.enemies.push(sentry);
    c.torque = 4; run.hp = 42; run.cogs = 37;
    c.hand = [cardInstance('caliper'), cardInstance('brass'), cardInstance('windup'),
      cardInstance('vent'), cardInstance('pinion')];
    c.enemies[0].intents = [{ kind: 'hit', amount: 9, slot: 0, intercepted: false }];
    c.enemies[1].intents = [{ kind: 'hit', amount: 12, slot: 2, intercepted: false }];
    planCard(run, 0, 0); // Caliper Guard intercepts the 9 o'clock arrow
    planCard(run, 2, 2); // Steam Vent at 3 bleeds Torque back out of redline
    c.hand.push(cardInstance('hairline'), cardInstance('anchor'));
    refreshIntercepts(run);
  } else if (n === 2) {
    run.screen = 'map'; run.step = 3; run.visited = ['o0', 'o3', 'o4'];
    run.roomsCleared = 3; run.hp = 38; run.cogs = 64;
    run.relics = ['blueglass'];
    run.deck.push(cardInstance('pinion'), cardInstance('counter'), cardInstance('spike', true));
  } else if (n === 3) {
    run.hp = 38; run.cogs = 82; run.roomsCleared = 2; run.step = 2;
    run.deck.push(cardInstance('pinion'), cardInstance('counter'));
    run.draft = { kind: 'card', options: ['guillotine', 'master', 'brake'], cogs: 31 };
    run.screen = 'draft';
  } else if (n === 4) {
    run.step = 7; run.visited = ['o0', 'o3', 'o4', 'i0', 'i2', 'i4', 'i1'];
    run.roomsCleared = 7; run.hp = 27; run.cogs = 141;
    run.relics = ['blueglass', 'governor'];
    run.deck.push(cardInstance('master'), cardInstance('thermal'), cardInstance('counter'), cardInstance('spike', true));
    enterNode(run, nodeById(run, 'core'));
    const c = run.combat, boss = c.enemies[0];
    boss.hp = 54; boss.phase = 2; boss.cracked = 2; c.jammedSlot = 1;
    boss.intents = [
      { kind: 'hit', amount: 15, slot: 0, intercepted: false },
      { kind: 'hit', amount: 13, slot: 2, intercepted: false },
    ];
    c.torque = 6; c.block = 7;
    c.hand = [cardInstance('thermal'), cardInstance('counter'), cardInstance('master'),
      cardInstance('vent'), cardInstance('relief')];
    planCard(run, 1, 2); // Counterweight intercepts the 3 o'clock intent
    c.hand.push(cardInstance('jammed'));
    refreshIntercepts(run);
  }
  bind();
}
const stageParam = Number(params.get('stage'));
if (stageParam >= 1 && stageParam <= 4) stage(stageParam);

function frame(now) {
  render(run, ctx, mouse, now);
  const status = document.getElementById('status');
  if (status) status.textContent = run.log[0] || run.screen;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
