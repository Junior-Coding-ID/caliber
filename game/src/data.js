// CALIBER data tables: every card, enemy, relic and map node in one place.
// dt = torque change when the card fires. kind drives the dial colour and the
// intercept rule (only GUARD cards intercept an intent aimed at their slot).
export const SLOT_NAMES = ['9', '12', '3'];
export const SLOT_LABELS = ["9 O'CLOCK", "12 O'CLOCK", "3 O'CLOCK"];

export const CARDS = {
  brass:      { name: 'BRASS STRIKE',    dt: 1,  kind: 'STRIKE', dmg: 7,  text: 'Deal 7. Wind the dial.' },
  caliper:    { name: 'CALIPER GUARD',   dt: 1,  kind: 'GUARD',  blk: 6,  intercept: true, text: 'Gain 6 Block. INTERCEPTS its slot.' },
  windup:     { name: 'WIND-UP STRIKE',  dt: 2,  kind: 'STRIKE', dmg: 5,  text: 'Deal 5. +2 Torque: set up a redline.' },
  vent:       { name: 'STEAM VENT',      dt: -2, kind: 'STRIKE', dmg: 6,  all: true, text: 'Deal 6 to ALL enemies. Bleed 2 Torque.' },
  hairline:   { name: 'HAIRLINE CUT',    dt: 1,  kind: 'STRIKE', dmg: 6,  cracked: 2, text: 'Deal 6. Apply 2 CRACKED (+25% taken).' },
  anchor:     { name: 'ANCHOR BRACE',    dt: -1, kind: 'GUARD',  blk: 8,  text: 'Gain 8 Block. Shed 1 Torque.' },
  ratchet:    { name: 'RATCHET COIL',    dt: 2,  kind: 'GUARD',  blk: 5,  draw: 1, text: 'Gain 5 Block. Draw 1. Wind +2.' },
  relief:     { name: 'RELIEF VALVE',    dt: -3, kind: 'GUARD',  blk: 8,  text: 'Gain 8 Block. Dump 3 Torque fast.' },
  pinion:     { name: 'PINION JAB',      dt: 0,  kind: 'STRIKE', dmg: 8,  noonBonus: 4, text: 'Deal 8. +4 more in the 12 slot.' },
  counter:    { name: 'COUNTERWEIGHT',   dt: 0,  kind: 'GUARD',  blk: 7,  intercept: true, riposte: 6, text: 'Gain 7 Block. INTERCEPTS, ripostes 6.' },
  spike:      { name: 'TORQUE SPIKE',    dt: 2,  kind: 'STRIKE', dmg: 9,  text: 'Deal 9. Shove the needle +2.' },
  bleed:      { name: 'BLEED SCREW',     dt: -1, kind: 'STRIKE', dmg: 5,  draw: 1, text: 'Deal 5. Draw 1. Shed 1 Torque.' },
  overdrive:  { name: 'OVERDRIVE SPRING',dt: 3,  kind: 'GEAR',   blk: 4,  overclock: 2, text: 'Gain 4 Block. OVERCLOCK x2 turns. +3!' },
  guillotine: { name: 'GUILLOTINE HAND', dt: -2, kind: 'STRIKE', dmg: 14, needTorque: 4, text: 'Needs Torque 4+. Deal 14. Spends 2.' },
  esclock:    { name: 'ESCAPEMENT LOCK', dt: 1,  kind: 'GUARD',  blk: 9,  intercept: true, cracked: 2, text: 'Gain 9 Block. INTERCEPTS. 2 CRACKED.' },
  thermal:    { name: 'THERMAL DUMP',    dt: -4, kind: 'STRIKE', perTorque: 4, text: 'Deal 4 per Torque dumped (up to -4).' },
  master:     { name: 'MASTER CALIBER',  dt: 1,  kind: 'STRIKE', dmg: 12, master: true, text: 'Deal 12. In 3 slot at redline: no snapback.' },
  brake:      { name: 'ZERO-POINT BRAKE',dt: -6, kind: 'GUARD',  blkPerTorque: 3, text: 'Torque to 0. Block 3 per Torque shed.' },
  jammed:     { name: 'JAMMED GEAR',     dt: 0,  kind: 'CURSE',  curse: true, text: 'CURSE. Unplayable. It just sits there.' },
};
export const DRAFT_POOL = ['hairline', 'anchor', 'ratchet', 'relief', 'pinion', 'counter',
  'spike', 'bleed', 'overdrive', 'guillotine', 'esclock', 'thermal', 'master', 'brake', 'vent'];
export const STARTER_DECK = ['brass', 'brass', 'brass', 'brass', 'caliper', 'caliper', 'caliper',
  'windup', 'windup', 'vent'];

// Intent pattern entries cycle deterministically: [kind, amount, slotOffset].
// kind: hit (aimed at a slot), block, buff (+damage next), crack (adds curse).
export const ENEMIES = {
  hound:   { name: 'TICK-HOUND', hp: 28, ring: 1, glyph: 'hound', pattern: [['hit', 7, 0], ['hit', 9, 1], ['block', 6, 0], ['hit', 11, 2]] },
  sentry:  { name: 'PENDULUM SENTRY', hp: 34, ring: 1, glyph: 'sentry', pattern: [['hit', 8, 1], ['block', 8, 0], ['hit', 12, 0], ['buff', 3, 0]] },
  hopper:  { name: 'RUST HOPPER', hp: 24, ring: 1, glyph: 'hopper', pattern: [['hit', 6, 2], ['hit', 6, 0], ['hit', 10, 1], ['block', 5, 0]] },
  grinder: { name: 'GEAR-GRINDER', hp: 44, ring: 2, glyph: 'grinder', pattern: [['hit', 11, 0], ['hit', 9, 2], ['buff', 3, 0], ['hit', 14, 1]] },
  twin:    { name: 'TWIN-SPRING', hp: 48, ring: 2, glyph: 'twin', pattern: [['hit', 8, 0], ['hit', 8, 2], ['block', 10, 0], ['hit', 15, 1]] },
  warden:  { name: 'ESCAPEMENT WARDEN', hp: 68, ring: 2, elite: true, glyph: 'warden', pattern: [['hit', 12, 1], ['crack', 0, 0], ['hit', 10, 0], ['hit', 16, 2], ['block', 12, 0]] },
  boss:    { name: 'THE GRAND CHRONOMETRIST', hp: 120, ring: 3, boss: true, glyph: 'boss', pattern: [['hit', 9, 0], ['hit', 8, 2], ['hit', 11, 1], ['block', 12, 0], ['buff', 2, 0]] },
};

export const RELICS = {
  mainspring: { name: 'MAINSPRING HEART', text: '+10 Max HP, heal 10 now.' },
  governor:   { name: 'BRASS GOVERNOR', text: 'Snapback recoil 5 becomes 2.' },
  blueglass:  { name: 'COBALT LENS', text: 'Intercepts also deal 4 back.' },
  flywheel:   { name: 'FLYWHEEL', text: 'Start each fight at +1 Torque.' },
  oilcan:     { name: 'OILER\'S CAN', text: 'Draw 6 cards each turn instead of 5.' },
};

// Orrery map: 6 outer (Ring I) + 6 inner (Ring II) + the CORE. A run walks
// 8 rooms inward: two choices per step, then the boss at the centre.
export function buildMapNodes() {
  const outer = [
    { type: 'combat', enemy: 'hound', label: 'TICK-HOUND' },
    { type: 'combat', enemy: 'hopper', label: 'RUST HOPPER' },
    { type: 'foundry', label: 'FOUNDRY' },
    { type: 'combat', enemy: 'sentry', label: 'PENDULUM SENTRY' },
    { type: 'calibration', label: 'CALIBRATION' },
    { type: 'combat', enemy: 'hound', label: 'TICK-HOUND' },
  ];
  const inner = [
    { type: 'combat', enemy: 'grinder', label: 'GEAR-GRINDER' },
    { type: 'treasury', label: 'TREASURY' },
    { type: 'combat', enemy: 'twin', label: 'TWIN-SPRING' },
    { type: 'foundry', label: 'FOUNDRY' },
    { type: 'combat', enemy: 'warden', label: 'ELITE WARDEN' },
    { type: 'calibration', label: 'CALIBRATION' },
  ];
  const nodes = [];
  outer.forEach((n, i) => nodes.push({ ...n, id: 'o' + i, ring: 1, angle: -60 + i * 60 }));
  inner.forEach((n, i) => nodes.push({ ...n, id: 'i' + i, ring: 2, angle: -30 + i * 60 }));
  nodes.push({ id: 'core', ring: 3, angle: 0, type: 'boss', enemy: 'boss', label: 'THE CORE' });
  return nodes;
}
// Which two nodes are on offer at each of the 8 steps of a run.
export const ROUTE_STEPS = [
  ['o0', 'o1'], ['o2', 'o3'], ['o4', 'o5'],
  ['i0', 'i1'], ['i2', 'i3'], ['i4', 'i5'],
  ['i4', 'i1'], ['core'],
];
