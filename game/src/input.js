// CALIBER input: mouse clicks against render.js hit boxes, plus a full
// keyboard path (1-6 select, Q/W/E slot, SPACE execute, M map, D deck).
import { hits, DIAL, RED, BLUE } from './render.js';
import {
  calibrationApply, chooseDraft, enterNode, executeTurn, float, foundryApply,
  nodeById, planCard, unplanCard,
} from './engine.js';

export function makeInput(run, restart) {
  function doExecute() {
    if (run.screen !== 'combat') return;
    const hpBefore = run.hp;
    const enemyHp = run.combat.enemies.map((e) => e.hp);
    const res = executeTurn(run);
    run.combat?.enemies.forEach((e, i) => {
      const dealt = enemyHp[i] - e.hp;
      if (dealt > 0) float(run, i === 0 ? 186 : 1094, 120, '-' + dealt, RED);
    });
    if (run.hp < hpBefore) float(run, DIAL.x, DIAL.y - 120, '-' + (hpBefore - run.hp) + ' HP', RED);
    if (res.snapped) float(run, DIAL.x, DIAL.y + 130, 'SNAPBACK!', RED);
    if (res.won) float(run, DIAL.x, 180, 'ROOM CLEARED', BLUE);
  }
  function click(x, y) {
    // topmost hit wins: overlays register last
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (x < h.x || x > h.x + h.w || y < h.y || y > h.y + h.h) continue;
      const c = run.combat;
      switch (h.action) {
        case 'start': run.screen = 'map'; return;
        case 'restart': restart(); return;
        case 'node': enterNode(run, nodeById(run, h.id)); return;
        case 'hand': c.selected = c.selected === h.index ? -1 : h.index; return;
        case 'slot':
          if (c.selected >= 0) planCard(run, c.selected, h.slot);
          else unplanCard(run, h.slot);
          return;
        case 'execute': doExecute(); return;
        case 'deckview': run.showDeck = !run.showDeck; return;
        case 'closedeck': run.showDeck = false; return;
        case 'closemap': run.showMap = false; return;
        case 'draft': chooseDraft(run, h.index); return;
        case 'foundrymode': run.foundryMode = h.mode; return;
        case 'foundry': foundryApply(run, h.index); return;
        case 'calibration': calibrationApply(run, h.choice); return;
        default: return;
      }
    }
  }
  function key(k) {
    const c = run.combat;
    if (run.screen === 'title' && (k === 'Enter' || k === ' ')) { run.screen = 'map'; return; }
    if ((run.screen === 'win' || run.screen === 'lose') && k === 'Enter') { restart(); return; }
    if (run.screen === 'draft') {
      if (k >= '1' && k <= '3') chooseDraft(run, Number(k) - 1);
      if (k === '0') chooseDraft(run, -1);
      return;
    }
    if (run.screen !== 'combat' || !c) return;
    if (k >= '1' && k <= '8') { const i = Number(k) - 1; if (i < c.hand.length) c.selected = i; }
    else if (k === 'q' || k === 'Q') { if (c.selected >= 0) planCard(run, c.selected, 0); else unplanCard(run, 0); }
    else if (k === 'w' || k === 'W') { if (c.selected >= 0) planCard(run, c.selected, 1); else unplanCard(run, 1); }
    else if (k === 'e' || k === 'E') { if (c.selected >= 0) planCard(run, c.selected, 2); else unplanCard(run, 2); }
    else if (k === ' ') doExecute();
    else if (k === 'm' || k === 'M') { run.showMap = !run.showMap; run.showDeck = false; }
    else if (k === 'd' || k === 'D') { run.showDeck = !run.showDeck; run.showMap = false; }
    else if (k === 'c' || k === 'C') { [0, 1, 2].forEach((s) => unplanCard(run, s)); }
    else if (k === 'Escape') { run.showMap = false; run.showDeck = false; c.selected = -1; }
  }
  return { click, key, doExecute };
}
