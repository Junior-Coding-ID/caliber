// CALIBER engine: the whole run as plain state transitions, no DOM.
// The dial is the energy system: three slots (9 / 12 / 3 o'clock) fire in
// order, each card moves Torque 0-6, redline (5-6) multiplies effects by
// 1.5 but ending a turn there snaps back. GUARD cards intercept intents
// aimed at their own slot, halving them.
import { CARDS, DRAFT_POOL, ENEMIES, RELICS, STARTER_DECK, buildMapNodes, ROUTE_STEPS } from './data.js';
import { makeRng, shuffle, clamp, isRedline, TORQUE_MAX } from './core.js';

let uid = 1;
export function cardInstance(id, up = false) { return { uid: uid++, id, up }; }
export function cardDef(inst) { return CARDS[inst.id]; }
// Upgraded cards hit about 40% harder; torque costs never change.
export function scaled(inst, field) {
  const base = CARDS[inst.id][field] || 0;
  return inst.up ? Math.round(base * 1.4) : base;
}

export function createRun(seed = 1) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title', hp: 50, maxHp: 50, cogs: 0,
    deck: STARTER_DECK.map((id) => cardInstance(id)),
    relics: [], nodes: buildMapNodes(), step: 0, visited: [],
    combat: null, draft: null, foundryMode: 'upgrade', log: [], floaters: [],
    roomsCleared: 0, turnsTotal: 0, message: '',
  };
}
export function availableNodes(run) {
  const ids = ROUTE_STEPS[Math.min(run.step, ROUTE_STEPS.length - 1)] || [];
  return run.nodes.filter((n) => ids.includes(n.id));
}
export function nodeById(run, id) { return run.nodes.find((n) => n.id === id); }

export function enterNode(run, node) {
  run.visited.push(node.id);
  run.step += 1;
  if (node.type === 'combat' || node.type === 'boss') startCombat(run, node);
  else if (node.type === 'foundry') { run.screen = 'foundry'; run.foundryMode = 'upgrade'; }
  else if (node.type === 'calibration') run.screen = 'calibration';
  else if (node.type === 'treasury') {
    const owned = new Set(run.relics);
    const pool = shuffle(run.rng, Object.keys(RELICS).filter((r) => !owned.has(r)));
    run.draft = { kind: 'relic', options: pool.slice(0, 3) };
    run.screen = 'draft';
  }
  return run;
}
export function afterRoom(run) {
  run.roomsCleared += 1;
  run.screen = run.hp <= 0 ? 'lose' : 'map';
  return run;
}

export function spawnEnemy(id, turn = 0) {
  const def = ENEMIES[id];
  return {
    id, name: def.name, glyph: def.glyph, hp: def.hp, maxHp: def.hp,
    block: 0, cracked: 0, strength: 0, boss: !!def.boss, elite: !!def.elite,
    phase: 1, pattern: def.pattern, intentTurn: turn, intents: [],
  };
}
export function rollIntents(enemy) {
  const count = enemy.boss ? 2 : 1;
  enemy.intents = [];
  for (let k = 0; k < count; k++) {
    const [kind, amount, slot] = enemy.pattern[(enemy.intentTurn + k) % enemy.pattern.length];
    let amt = amount + (kind === 'hit' ? enemy.strength : 0);
    if (enemy.boss && enemy.phase === 2 && kind === 'hit') amt += 3;
    enemy.intents.push({ kind, amount: amt, slot: kind === 'hit' ? slot : -1, intercepted: false });
  }
  return enemy.intents;
}
export function startCombat(run, node) {
  const ids = node.type === 'boss' ? ['boss']
    : (node.enemy === 'warden' ? ['warden'] : [node.enemy, 'hopper'].slice(0, run.step > 4 ? 2 : 1));
  const enemies = ids.map((id) => spawnEnemy(id));
  enemies.forEach(rollIntents);
  const drawPile = shuffle(run.rng, run.deck.map((c) => ({ ...c })));
  run.combat = {
    nodeId: node.id, enemies, drawPile, hand: [], discard: [],
    slots: [null, null, null], block: 0,
    torque: 2 + (run.relics.includes('flywheel') ? 1 : 0),
    overclock: 0, turn: 1, jammedSlot: -1, selected: -1,
    snapbackGuard: false, over: false,
  };
  run.screen = 'combat';
  drawCards(run, handSize(run));
  pushLog(run, node.type === 'boss' ? 'THE GRAND CHRONOMETRIST winds itself up.' : enemies.map((e) => e.name).join(' + ') + ' — read the red arrows.');
  return run.combat;
}
export function handSize(run) { return run.relics.includes('oilcan') ? 6 : 5; }
export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = shuffle(run.rng, c.discard); c.discard = [];
    }
    if (c.hand.length < 8) c.hand.push(c.drawPile.pop());
  }
}
export function pushLog(run, text) {
  run.log.unshift(text);
  run.log = run.log.slice(0, 5);
}
export function float(run, x, y, text, color) {
  run.floaters.push({ x, y, text, color, born: performance.now() });
  run.floaters = run.floaters.slice(-14);
}

// Planning: put hand card `handIndex` into dial slot 0/1/2 (9/12/3).
export function planCard(run, handIndex, slot) {
  const c = run.combat;
  if (!c || c.over || slot < 0 || slot > 2 || slot === c.jammedSlot) return false;
  const inst = c.hand[handIndex];
  if (!inst || CARDS[inst.id].curse) return false;
  if (c.slots[slot]) c.hand.push(c.slots[slot]);
  c.slots[slot] = inst;
  c.hand.splice(handIndex, 1);
  c.selected = -1;
  refreshIntercepts(run);
  return true;
}
export function unplanCard(run, slot) {
  const c = run.combat;
  if (!c || !c.slots[slot]) return false;
  c.hand.push(c.slots[slot]); c.slots[slot] = null; c.selected = -1;
  refreshIntercepts(run);
  return true;
}
export function slotIntercepts(run, slot) {
  const inst = run.combat?.slots[slot];
  return !!(inst && CARDS[inst.id].intercept);
}
export function refreshIntercepts(run) {
  const c = run.combat; if (!c) return;
  for (const e of c.enemies) for (const it of e.intents) {
    it.intercepted = it.kind === 'hit' && slotIntercepts(run, it.slot);
  }
}
// Live preview: walk the dial 9 -> 12 -> 3 exactly as execution will.
export function previewTurn(run) {
  const c = run.combat;
  let torque = c.torque, damage = 0, block = 0, valid = true;
  const steps = [];
  for (let slot = 0; slot < 3; slot++) {
    const inst = c.slots[slot];
    if (!inst) { steps.push(null); continue; }
    const def = CARDS[inst.id];
    const before = torque;
    torque = clamp(torque + def.dt, 0, TORQUE_MAX);
    const oc = isRedline(torque) || c.overclock > 0;
    const mult = oc ? 1.5 : 1;
    let dmg = Math.round((scaled(inst, 'dmg') + (slot === 1 ? (def.noonBonus || 0) : 0)) * mult);
    if (def.perTorque) dmg = Math.round(def.perTorque * Math.min(before, 4) * mult);
    const blk = Math.round((scaled(inst, 'blk') + (def.blkPerTorque ? def.blkPerTorque * before : 0)) * mult);
    if (def.needTorque && before < def.needTorque) valid = false;
    damage += def.all ? dmg * aliveEnemies(run).length : dmg;
    block += blk;
    steps.push({ slot, name: def.name, torque, dmg, blk, overclock: oc });
  }
  const incoming = incomingDamage(run);
  return {
    steps, endTorque: torque, damage, block, valid,
    snapback: isRedline(torque) && !snapbackPrevented(run, torque),
    incoming, netHp: Math.max(0, incoming - (c.block + block)),
  };
}
function snapbackPrevented(run, endTorque) {
  const third = run.combat.slots[2];
  return !!(third && CARDS[third.id].master && isRedline(endTorque));
}
export function incomingDamage(run) {
  let total = 0;
  for (const e of aliveEnemies(run)) for (const it of e.intents) {
    if (it.kind === 'hit') total += it.intercepted ? Math.ceil(it.amount / 2) : it.amount;
  }
  return total;
}
export function aliveEnemies(run) { return run.combat.enemies.filter((e) => e.hp > 0); }
export function targetEnemy(run) {
  return aliveEnemies(run).sort((a, b) => a.hp - b.hp)[0] || null;
}
function dealDamage(run, enemy, amount, label) {
  if (!enemy || amount <= 0) return 0;
  let dmg = amount;
  if (enemy.cracked > 0) dmg = Math.round(dmg * 1.25);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked; dmg -= blocked;
  enemy.hp -= dmg;
  pushLog(run, `${label} hits ${enemy.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (enemy.boss && enemy.phase === 1 && enemy.hp <= 60 && enemy.hp > 0) {
    enemy.phase = 2; run.combat.jammedSlot = 1;
    pushLog(run, 'PHASE II: +3 damage, the 12 slot is JAMMED shut.');
    if (run.combat.slots[1]) unplanCard(run, 1);
  }
  return dmg;
}

// Execution: fire the dial, take the enemy phase, then snapback.
export function executeTurn(run) {
  const c = run.combat;
  if (!c || c.over) return { ok: false };
  const preview = previewTurn(run);
  if (!preview.valid) { pushLog(run, 'GUILLOTINE HAND needs Torque 4+ before it fires.'); return { ok: false, reason: 'needTorque' }; }
  run.turnsTotal += 1;
  refreshIntercepts(run); // lock intercepts in before the slots empty
  let drawLater = 0;
  for (let slot = 0; slot < 3; slot++) {
    const inst = c.slots[slot];
    if (!inst) continue;
    const def = CARDS[inst.id];
    const before = c.torque;
    c.torque = clamp(c.torque + def.dt, 0, TORQUE_MAX);
    const mult = (isRedline(c.torque) || c.overclock > 0) ? 1.5 : 1;
    let dmg = Math.round((scaled(inst, 'dmg') + (slot === 1 ? (def.noonBonus || 0) : 0)) * mult);
    if (def.perTorque) dmg = Math.round(def.perTorque * Math.min(before, 4) * mult);
    const blk = Math.round((scaled(inst, 'blk') + (def.blkPerTorque ? def.blkPerTorque * before : 0)) * mult);
    if (blk) { c.block += blk; pushLog(run, `${def.name}: +${blk} Block${mult > 1 ? ' (OVERCLOCK)' : ''}.`); }
    if (dmg) {
      if (def.all) aliveEnemies(run).slice().forEach((e) => dealDamage(run, e, dmg, def.name));
      else dealDamage(run, targetEnemy(run), dmg, def.name);
    }
    if (def.cracked) { const t = targetEnemy(run); if (t) { t.cracked += def.cracked; pushLog(run, `${t.name} is CRACKED x${t.cracked}.`); } }
    if (def.overclock) c.overclock += def.overclock;
    if (def.draw) drawLater += def.draw;
    c.discard.push(inst); c.slots[slot] = null;
  }
  if (drawLater) drawCards(run, drawLater);
  if (aliveEnemies(run).length === 0) return winCombat(run);

  // Enemy phase: intercepted hits land at half strength on their slot.
  // (flags were locked in above; the dial slots are empty by now)
  for (const e of aliveEnemies(run)) {
    for (const it of e.intents) {
      if (it.kind === 'hit') {
        const raw = it.intercepted ? Math.ceil(it.amount / 2) : it.amount;
        const absorbed = Math.min(c.block, raw);
        c.block -= absorbed;
        run.hp -= (raw - absorbed);
        pushLog(run, `${e.name} strikes the ${['9', '12', '3'][it.slot]} slot for ${raw}${it.intercepted ? ' (INTERCEPTED -50%)' : ''}${absorbed ? `, ${absorbed} blocked` : ''}.`);
        if (it.intercepted && run.relics.includes('blueglass')) dealDamage(run, e, 4, 'COBALT LENS');
      } else if (it.kind === 'block') { e.block += it.amount; pushLog(run, `${e.name} gains ${it.amount} Block.`); }
      else if (it.kind === 'buff') { e.strength += it.amount; pushLog(run, `${e.name} winds up: +${it.amount} strength.`); }
      else if (it.kind === 'crack') { c.discard.push(cardInstance('jammed')); pushLog(run, `${e.name} jams a JAMMED GEAR into your discard.`); }
    }
    e.intentTurn += e.boss ? 2 : 1;
    if (e.cracked > 0) e.cracked -= 1;
    rollIntents(e);
  }
  if (aliveEnemies(run).length === 0) return winCombat(run);
  if (run.hp <= 0) { run.hp = 0; c.over = true; run.screen = 'lose'; return { ok: true, dead: true }; }

  // Snapback: ending in the redline bites through Block and jams the deck.
  let snapped = false;
  if (preview.snapback) {
    snapped = true;
    const recoil = run.relics.includes('governor') ? 2 : 5;
    run.hp -= recoil; c.torque = 3;
    c.discard.push(cardInstance('jammed'));
    pushLog(run, `SNAPBACK! Recoil ${recoil} through Block, Torque to 3, JAMMED GEAR added.`);
    if (run.hp <= 0) { run.hp = 0; c.over = true; run.screen = 'lose'; return { ok: true, dead: true, snapped }; }
  }
  if (c.overclock > 0) c.overclock -= 1;
  c.block = 0; c.turn += 1;
  c.discard.push(...c.hand); c.hand = [];
  drawCards(run, handSize(run));
  refreshIntercepts(run);
  return { ok: true, snapped, preview };
}
function winCombat(run) {
  const c = run.combat;
  c.over = true;
  const boss = c.enemies.some((e) => e.boss);
  const reward = boss ? 0 : 18 + Math.floor(run.rng() * 14) + (c.enemies.some((e) => e.elite) ? 25 : 0);
  run.cogs += reward;
  if (!boss) run.hp = Math.min(run.maxHp, run.hp + 5);
  pushLog(run, boss ? 'The Core stops ticking. You win.' : `Room cleared. +${reward} Cogs, field repair +5 HP.`);
  if (boss) { run.screen = 'win'; return { ok: true, won: true }; }
  const pool = shuffle(run.rng, DRAFT_POOL);
  run.draft = { kind: 'card', options: pool.slice(0, 3), cogs: reward };
  run.screen = 'draft';
  run.roomsCleared += 1;
  return { ok: true, won: true, reward };
}
export function chooseDraft(run, index) {
  const d = run.draft; if (!d) return false;
  if (index >= 0 && index < d.options.length) {
    if (d.kind === 'card') { run.deck.push(cardInstance(d.options[index])); pushLog(run, `Drafted ${CARDS[d.options[index]].name}.`); }
    else if (d.kind === 'relic') {
      const id = d.options[index]; run.relics.push(id);
      if (id === 'mainspring') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
      pushLog(run, `Relic: ${RELICS[id].name}.`);
    }
  }
  run.draft = null;
  if (d.kind === 'relic') run.roomsCleared += 1;
  run.screen = 'map';
  return true;
}
export function foundryApply(run, deckIndex) {
  const inst = run.deck[deckIndex]; if (!inst) return false;
  if (run.foundryMode === 'upgrade') { if (inst.up || CARDS[inst.id].curse) return false; inst.up = true; }
  else run.deck.splice(deckIndex, 1);
  run.roomsCleared += 1; run.screen = 'map';
  return true;
}
export function calibrationApply(run, choice) {
  if (choice === 'heal') run.hp = Math.min(run.maxHp, run.hp + 18);
  else { const t = run.deck.find((c) => !c.up && !CARDS[c.id].curse); if (t) t.up = true; }
  run.roomsCleared += 1; run.screen = 'map';
  return true;
}
export function deckCurve(run) {
  const curve = { '-': 0, '0': 0, '+1': 0, '+2': 0, '+3': 0 };
  for (const inst of run.deck) {
    const dt = CARDS[inst.id].dt;
    if (dt < 0) curve['-']++; else if (dt === 0) curve['0']++;
    else if (dt === 1) curve['+1']++; else if (dt === 2) curve['+2']++; else curve['+3']++;
  }
  return curve;
}
