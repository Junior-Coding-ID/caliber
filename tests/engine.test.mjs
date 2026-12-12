// CALIBER logic tests: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cardInstance, chooseDraft, createRun, enterNode, executeTurn, nodeById,
  planCard, previewTurn, refreshIntercepts,
} from '../game/src/engine.js';
import { CARDS } from '../game/src/data.js';

function combatRun(seed = 7) {
  const run = createRun(seed);
  run.screen = 'map';
  enterNode(run, nodeById(run, 'o0'));
  return run;
}
test('starter deck is 10 cards and hand draws 5 at torque 2', () => {
  const run = combatRun();
  assert.equal(run.deck.length, 10);
  assert.equal(run.combat.hand.length, 5);
  assert.equal(run.combat.torque, 2);
  assert.equal(run.hp, 50);
});
test('18 draftable/starter cards plus the Jammed Gear curse exist', () => {
  assert.equal(Object.keys(CARDS).length, 19);
  assert.equal(CARDS.jammed.curse, true);
});
test('intercept: guard in the aimed slot halves the intent', () => {
  const run = combatRun();
  const c = run.combat;
  c.enemies[0].intents = [{ kind: 'hit', amount: 10, slot: 0, intercepted: false }];
  c.hand = [cardInstance('caliper')];
  assert.equal(planCard(run, 0, 0), true);
  refreshIntercepts(run);
  assert.equal(c.enemies[0].intents[0].intercepted, true);
  assert.equal(previewTurn(run).incoming, 5);
  const hp = run.hp;
  executeTurn(run);
  assert.ok(run.hp >= hp - 0); // 6 block absorbs the halved 5
});
test('guard in the wrong slot does not intercept', () => {
  const run = combatRun();
  const c = run.combat;
  c.enemies[0].intents = [{ kind: 'hit', amount: 10, slot: 2, intercepted: false }];
  c.hand = [cardInstance('caliper')];
  planCard(run, 0, 0);
  assert.equal(previewTurn(run).incoming, 10);
});
test('snapback: ending at torque 6 recoils 5, resets to 3, adds curse', () => {
  const run = combatRun();
  const c = run.combat;
  c.torque = 4;
  c.enemies[0].intents = [{ kind: 'block', amount: 0, slot: -1, intercepted: false }];
  c.hand = [cardInstance('windup')]; // +2 -> 6 redline
  planCard(run, 0, 0);
  assert.equal(previewTurn(run).snapback, true);
  const hp = run.hp;
  const res = executeTurn(run);
  assert.equal(res.snapped, true);
  assert.equal(run.hp, hp - 5);
  assert.equal(c.torque, 3);
  assert.ok(c.discard.some((x) => x.id === 'jammed') || c.hand.some((x) => x.id === 'jammed') || c.drawPile.some((x) => x.id === 'jammed'));
});
test('master caliber in 3 slot at redline prevents snapback', () => {
  const run = combatRun();
  const c = run.combat;
  c.torque = 5; c.enemies[0].hp = 999; c.enemies[0].maxHp = 999;
  c.enemies[0].intents = [{ kind: 'block', amount: 0, slot: -1, intercepted: false }];
  c.hand = [cardInstance('master')];
  planCard(run, 0, 2);
  assert.equal(previewTurn(run).snapback, false);
  const res = executeTurn(run);
  assert.equal(res.snapped, false);
});
test('redline multiplies damage by 1.5 and cracked by 1.25', () => {
  const run = combatRun();
  const c = run.combat;
  c.torque = 5; c.enemies[0].hp = 100; c.enemies[0].maxHp = 100; c.enemies[0].cracked = 1;
  c.enemies[0].intents = [{ kind: 'block', amount: 0, slot: -1, intercepted: false }];
  c.hand = [cardInstance('brass')]; // 7 -> round(10.5)=11 -> cracked round(13.75)=14
  planCard(run, 0, 0);
  executeTurn(run);
  assert.equal(c.enemies[0].hp, 86);
});
test('guillotine refuses to fire below torque 4', () => {
  const run = combatRun();
  const c = run.combat;
  c.torque = 2;
  c.hand = [cardInstance('guillotine')];
  planCard(run, 0, 0);
  assert.equal(previewTurn(run).valid, false);
  assert.equal(executeTurn(run).ok, false);
});
test('boss has two intents and phase II jams the 12 slot', () => {
  const run = createRun(11);
  run.screen = 'map'; run.step = 7;
  enterNode(run, nodeById(run, 'core'));
  const c = run.combat, boss = c.enemies[0];
  assert.equal(boss.intents.length, 2);
  boss.hp = 66;
  c.hand = [cardInstance('master')]; c.torque = 2;
  planCard(run, 0, 0);
  executeTurn(run);
  assert.equal(boss.phase, 2);
  assert.equal(c.jammedSlot, 1);
  c.hand = [cardInstance('brass')];
  assert.equal(planCard(run, 0, 1), false);
});
test('full simulated run: greedy dial play reaches a terminal screen', () => {
  const run = createRun(42);
  run.screen = 'map';
  let guard = 0;
  while (!['win', 'lose'].includes(run.screen) && guard++ < 600) {
    if (run.screen === 'map') {
      const ids = [['o0', 'o1'], ['o2', 'o3'], ['o4', 'o5'], ['i0', 'i1'], ['i2', 'i3'], ['i4', 'i5'], ['i4', 'i1'], ['core']];
      enterNode(run, nodeById(run, ids[Math.min(run.step, 7)][0]));
    } else if (run.screen === 'combat') {
      const c = run.combat;
      // greedy: guards onto aimed slots first, then strikes, vent when hot
      const aimed = new Set(c.enemies.flatMap((e) => e.intents.filter((i) => i.kind === 'hit').map((i) => i.slot)));
      for (let slot = 0; slot < 3; slot++) {
        if (slot === c.jammedSlot || c.slots[slot]) continue;
        let idx = c.hand.findIndex((x) => CARDS[x.id].intercept && aimed.has(slot));
        if (idx < 0) idx = c.hand.findIndex((x) => !CARDS[x.id].curse && !(CARDS[x.id].needTorque && c.torque < 4));
        if (idx >= 0) planCard(run, idx, slot);
      }
      if (previewTurn(run).snapback) {
        const ventIdx = c.hand.findIndex((x) => CARDS[x.id].dt < 0);
        if (ventIdx >= 0 && !c.slots[2]) planCard(run, ventIdx, 2);
      }
      executeTurn(run);
    } else if (run.screen === 'draft') chooseDraft(run, 0);
    else if (run.screen === 'foundry') { run.screen = 'map'; run.roomsCleared++; }
    else if (run.screen === 'calibration') { run.hp = Math.min(run.maxHp, run.hp + 18); run.screen = 'map'; run.roomsCleared++; }
    else break;
  }
  assert.ok(['win', 'lose'].includes(run.screen), 'run terminated: ' + run.screen);
  console.log('simulated run:', run.screen, 'hp', run.hp, 'rooms', run.roomsCleared, 'deck', run.deck.length, 'turns', run.turnsTotal);
});
