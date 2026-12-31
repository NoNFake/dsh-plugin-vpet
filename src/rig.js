import { normalizeSkin } from './skins.js';

/** Live2D-style 2D cutout skeletal puppet using full-head WebP layers & 2-segment arms. */
export const RIG_ASSET_KEYS = Object.freeze([
  'maid/head', 'maid/head_happy', 'maid/head_sleep', 'maid/head_star', 'maid/head_panic', 'maid/head_blank',
  'maid/back_hair', 'maid/torso', 'maid/tail',
  'maid/upper_arm_l', 'maid/upper_arm_r', 'maid/forearm_l', 'maid/forearm_r', 'maid/leg_l', 'maid/leg_r',
  'gothic/head', 'gothic/head_happy', 'gothic/head_sleep', 'gothic/head_star', 'gothic/head_panic', 'gothic/head_blank',
  'gothic/back_hair', 'gothic/torso', 'gothic/tail',
  'gothic/upper_arm_l', 'gothic/upper_arm_r', 'gothic/forearm_l', 'gothic/forearm_r', 'gothic/leg_l', 'gothic/leg_r',
  'gothic/coffee',
  'props/keyboard', 'props/coffee', 'props/book', 'props/orb',
]);

export const BONE_PIVOTS = Object.freeze({
  root: Object.freeze([110, 222]),
  hips: Object.freeze([110, 174]),
  backHair: Object.freeze([110, 72]),
  tail: Object.freeze([128, 174]),
  legL: Object.freeze([96, 172]),
  legR: Object.freeze([124, 172]),
  torso: Object.freeze([110, 158]),
  armL: Object.freeze([88, 128]),
  forearmL: Object.freeze([82, 142]),
  armR: Object.freeze([132, 128]),
  forearmR: Object.freeze([137, 142]),
  head: Object.freeze([110, 116]),
  patHand: Object.freeze([110, 24]),
});

const ARM_LAYOUT = Object.freeze({
  maid: Object.freeze({
    armLX: 65, armRX: 121, y: 122, w: 34, h: 42,
    pivots: Object.freeze({
      armL: Object.freeze([88, 128]),
      forearmL: Object.freeze([82, 142]),
      armR: Object.freeze([132, 128]),
      forearmR: Object.freeze([137, 142]),
    }),
  }),
  gothic: Object.freeze({
    armLX: 71, armRX: 115, y: 122, w: 34, h: 42,
    pivots: Object.freeze({
      armL: Object.freeze([92, 128]),
      forearmL: Object.freeze([88, 136]),
      armR: Object.freeze([127, 128]),
      forearmR: Object.freeze([132, 136]),
    }),
  }),
});

const RIG_BONE_NAMES = Object.freeze([
  'hips', 'backHair', 'tail', 'legL', 'legR', 'torso',
  'armL', 'forearmL', 'armR', 'forearmR', 'head', 'patHand',
]);

const RIG_PROP_NAMES = Object.freeze([
  'typing', 'coffee', 'reading', 'music', 'playing',
  'thinking', 'freezing', 'waiting', 'celebrate', 'error', 'sleeping', 'waving', 'petting',
]);

function rigPoseBase() {
  return {
    hips: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    backHair: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    tail: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    legL: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    legR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    torso: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    armL: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    forearmL: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    armR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    forearmR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    head: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    patHand: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
  };
}

const RIG_BONE_SPEEDS = Object.freeze({
  hips: 14,
  legL: 14,
  legR: 14,
  torso: 10.5,
  armL: 9.5,
  forearmL: 8.5,
  armR: 9.5,
  forearmR: 8.5,
  head: 8.0,
  backHair: 9.0,
  tail: 10.0,
  patHand: 16.0,
});

function rigSmooth(edge0, edge1, x) {
  const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

function rigHarmonic(t, f1, f2, phase = 0) {
  return Math.sin(t * f1 + phase) * 0.68 + Math.sin(t * f2 + phase * 1.7 + 0.4) * 0.32;
}

function rigSpringStep(state, target, stiffness, damping, dt) {
  const force = (target - state.p) * stiffness - state.v * damping;
  state.v = Math.max(-180, Math.min(180, state.v + force * dt));
  state.p += state.v * dt;
  if (!Number.isFinite(state.p) || !Number.isFinite(state.v)) {
    state.p = target;
    state.v = 0;
  }
  return state.p;
}

/** Pure pose solver: computes organic target bone transforms, expression key, and prop. */
export function evaluatePose(state, t = 0, ctx = {}) {
  const b = rigPoseBase();
  const dragging = ctx.dragging === true;
  const walkPhase = Number.isFinite(ctx.walkPhase) ? ctx.walkPhase : t * 6.4;
  const gazeX = Number.isFinite(ctx.gazeX) ? Math.max(-1, Math.min(1, ctx.gazeX)) : 0;
  const gazeY = Number.isFinite(ctx.gazeY) ? Math.max(-1, Math.min(1, ctx.gazeY)) : 0;
  const vx = Number.isFinite(ctx.vx) ? Math.max(-600, Math.min(600, ctx.vx)) : 0;
  const vy = Number.isFinite(ctx.vy) ? Math.max(-600, Math.min(600, ctx.vy)) : 0;
  const facing = ctx.facing === -1 ? -1 : 1;

  let eyes = 'normal';
  let prop = '';
  let shadowScale = 1;

  // Organic blink pattern with occasional cute double-blink
  const bc = t % 7.8;
  const blink = (bc > 2.35 && bc < 2.49) || (bc > 6.10 && bc < 6.23) || (bc > 6.32 && bc < 6.44);

  // Dual-harmonic non-metronome breathing & subtle weight sway
  const breath = rigHarmonic(t, 1.9, 0.77);
  const breathLag = rigHarmonic(t - 0.16, 1.9, 0.77);
  const sway = rigHarmonic(t, 0.92, 0.43, 0.8);

  b.hips.x = sway * 1.4;
  b.hips.y = breath * 1.4;
  b.torso.r = sway * 1.6;
  b.torso.sx = 1 + breath * 0.012;
  b.torso.sy = 1 - breath * 0.012;
  b.head.r = rigHarmonic(t - 0.22, 0.92, 0.43, 1.1) * 2.2 + gazeX * facing * 4.5;
  b.head.y = breathLag * -0.9 + gazeY * 1.2;
  b.tail.r = rigHarmonic(t, 2.2, 1.15) * 10;
  b.backHair.r = rigHarmonic(t - 0.18, 1.35, 0.63) * 2.4;
  b.armL.r = 1 + breathLag * 1.6;
  b.forearmL.r = -2 + breathLag * 2.8;
  b.armR.r = -1 - breathLag * 1.6;
  b.forearmR.r = 2 - breathLag * 2.8;

  if (dragging) {
    const pendulum = Math.max(-18, Math.min(18, -vx * facing * 0.045));
    const lift = Math.max(-6, Math.min(6, vy * 0.012));
    const kick = Math.sin(t * 7.5);
    b.hips.y = -9 + Math.sin(t * 3.8) * 1.6 + lift * 0.5;
    b.hips.sx = 0.97;
    b.hips.sy = 1.03;
    b.torso.r = pendulum * 0.85 + Math.sin(t * 3.2) * 2.2;
    b.head.r = -b.torso.r * 0.45 + pendulum * 0.2;
    b.armL.r = 20 + Math.sin(t * 6) * 5;
    b.armL.y = -1;
    b.forearmL.r = 12 + Math.sin(t * 6 - 0.5) * 8;
    b.armR.r = -20 - Math.sin(t * 6) * 5;
    b.armR.y = -1;
    b.forearmR.r = -12 - Math.sin(t * 6 - 0.5) * 8;
    b.legL.r = 9 + kick * 10;
    b.legR.r = -9 - kick * 10;
    b.tail.r = pendulum * 0.9 + Math.sin(t * 7) * 12;
    b.backHair.r = pendulum * 0.55 + Math.sin(t * 4.2 - 0.6) * 4;
    eyes = 'happy';
    shadowScale = 0.66;
  } else if (state === 'walking') {
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const hop = Math.abs(s);
    const squash = (1 - hop) * 0.032;
    b.hips.x = c * 2.2;
    b.hips.y = -Math.pow(hop, 0.82) * 4.8 + 1.0;
    b.hips.sx = 1 + squash;
    b.hips.sy = 1 - squash;
    b.torso.r = 2.4 + c * 2.0;
    b.head.r = -1.2 + Math.sin(walkPhase - 0.45) * 2.4;
    b.head.y = -hop * 1.0;
    // Planted foot stays grounded; swinging foot lifts smoothly off the floor
    b.legL.r = s * 14;
    b.legL.y = -Math.max(0, c) * 5.5;
    b.legR.r = -s * 14;
    b.legR.y = -Math.max(0, -c) * 5.5;
    b.armL.r = -s * 8 + 1;
    b.forearmL.r = -Math.sin(walkPhase - 0.45) * 13 - 4;
    b.forearmL.sy = 0.97 + s * 0.03;
    b.armR.r = s * 8 - 1;
    b.forearmR.r = Math.sin(walkPhase - 0.45) * 13 + 4;
    b.forearmR.sy = 0.97 - s * 0.03;
    b.tail.r = Math.sin(walkPhase - 0.7) * 13;
    b.backHair.r = -2.8 + Math.sin(walkPhase - 0.55) * 3.0;
    shadowScale = 1 - hop * 0.14;
    eyes = blink ? 'sleep' : 'normal';
  } else if (state === 'typing') {
    const tapL = Math.sin(t * 14.5) * 0.6 + Math.sin(t * 21.3) * 0.4;
    const tapR = Math.sin(t * 14.5 + 2.1) * 0.6 + Math.sin(t * 19.7 + 0.7) * 0.4;
    b.hips.y = 2 + Math.sin(t * 4.2) * 0.7;
    b.torso.r = 2.0 + Math.sin(t * 2.8) * 0.9;
    b.head.r = rigHarmonic(t, 2.1, 1.3) * 1.8;
    b.armL.r = -10;
    b.forearmL.r = -22 + tapL * 7;
    b.armR.r = 10;
    b.forearmR.r = 22 - tapR * 7;
    b.tail.r = rigHarmonic(t, 3.8, 1.9) * 10;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'typing';
  } else if (state === 'thinking') {
    const nod = rigHarmonic(t, 1.3, 0.55);
    b.head.r = 6.5 + nod * 2.2;
    b.torso.r = -1.6 + nod * 0.8;
    b.armR.r = 22;
    b.armR.y = -2;
    b.forearmR.r = 32 + Math.sin(t * 1.8) * 3;
    b.armL.r = -4;
    b.forearmL.r = -10;
    b.tail.r = rigHarmonic(t, 1.5, 0.7) * 6;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'thinking';
  } else if (state === 'freezing') {
    const glitch = Math.sin(t * 37) > 0.93 ? (Math.sin(t * 89) * 2.2) : 0;
    b.hips.x = glitch;
    b.hips.y = 0;
    b.torso.r = 0;
    b.torso.sx = 1;
    b.torso.sy = 1;
    b.head.r = glitch * 0.8;
    b.armL.r = 0;
    b.forearmL.r = 0;
    b.armR.r = 0;
    b.forearmR.r = 0;
    b.tail.r = 0;
    b.backHair.r = 0;
    eyes = 'blank';
    prop = 'freezing';
  } else if (state === 'waiting') {
    const shift = rigHarmonic(t, 1.8, 0.85);
    b.hips.x = shift * 2.2;
    b.hips.y = Math.abs(shift) * 1.2;
    b.head.r = rigHarmonic(t - 0.2, 1.8, 0.85) * 4.5;
    b.armL.r = -10 + shift * 2;
    b.forearmL.r = -18 + shift * 2;
    b.armR.r = 10 + shift * 2;
    b.forearmR.r = 18 + shift * 2;
    b.tail.r = rigHarmonic(t, 2.8, 1.2) * 10;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'waiting';
  } else if (state === 'celebrate') {
    // Eased joyful bounce with apex hang-time & landing squash
    const p = (t * 1.65) % 1;
    const air = p < 0.76 ? Math.sin((p / 0.76) * Math.PI) : 0;
    const land = p >= 0.76 ? Math.sin(((p - 0.76) / 0.24) * Math.PI) : 0;
    const sq = land * 0.075 - air * 0.04;
    b.hips.y = -air * 14 + land * 2.8;
    b.hips.sx = 1 + sq;
    b.hips.sy = 1 - sq;
    b.torso.r = Math.sin(t * 5.1) * 3.0;
    b.head.r = Math.sin(t * 5.1 - 0.3) * -2.8;
    b.armL.r = 38 + air * 8;
    b.armL.y = -1.5;
    b.forearmL.r = 24 + Math.sin(t * 9.5) * 14;
    b.armR.r = -38 - air * 8;
    b.armR.y = -1.5;
    b.forearmR.r = -24 - Math.sin(t * 9.5) * 14;
    b.legL.r = air * 9;
    b.legR.r = -air * 9;
    b.tail.r = Math.sin(t * 8.2) * 16;
    shadowScale = 1 - air * 0.30 + land * 0.08;
    eyes = 'star';
    prop = 'celebrate';
  } else if (state === 'error') {
    const tremor = Math.sin(t * 32) * 1.8 * (0.65 + 0.35 * Math.sin(t * 5.5));
    b.hips.x = tremor;
    b.hips.y = 2;
    b.hips.sx = 1.03;
    b.hips.sy = 0.97;
    b.torso.r = tremor * 0.75;
    b.head.r = -tremor * 0.5;
    b.armL.r = 22 + tremor * 1.5;
    b.armL.y = -1;
    b.forearmL.r = -24 + tremor * 2;
    b.armR.r = -22 + tremor * 1.5;
    b.armR.y = -1;
    b.forearmR.r = 24 + tremor * 2;
    b.tail.r = tremor * 3.5;
    eyes = 'panic';
    prop = 'error';
  } else if (state === 'sleeping') {
    const zBreath = Math.sin(t * 1.05);
    b.hips.y = 17 + zBreath * 0.9;
    b.torso.r = -1.5 + zBreath * 0.9;
    b.torso.sx = 1.05 + zBreath * 0.02;
    b.torso.sy = 0.96 - zBreath * 0.02;
    b.head.r = -5.5 + Math.sin(t * 1.05 - 0.35) * 1.8;
    b.head.y = 3.5 + zBreath * 0.8;
    // Legs tucked softly underneath the skirt
    b.legL.r = -54;
    b.legL.x = 4;
    b.legL.y = -17;
    b.legL.sy = 0.72;
    b.legR.r = 54;
    b.legR.x = -4;
    b.legR.y = -17;
    b.legR.sy = 0.72;
    // Both hands resting gently on her lap/apron
    b.armL.r = -16;
    b.armL.x = 2;
    b.armL.y = 2;
    b.forearmL.r = -28;
    b.armR.r = 16;
    b.armR.x = -2;
    b.armR.y = 2;
    b.forearmR.r = 28;
    b.tail.y = 4;
    b.tail.r = -6 + Math.sin(t * 0.85) * 4;
    shadowScale = 1.18;
    eyes = 'sleep';
    prop = 'sleeping';
  } else if (state === 'waving') {
    const wave = Math.sin(t * 7.2);
    const bounce = Math.sin(t * 3.6);
    b.hips.x = bounce * 1.5;
    b.hips.y = Math.abs(bounce) * -2.6;
    b.torso.r = -2.2 + bounce * 1.2;
    b.head.r = -4.5 + Math.sin(t * 3.6 - 0.3) * 2.2;
    b.armR.r = -42 + wave * 5;
    b.armR.y = -1;
    b.forearmR.r = -26 + wave * 18;
    b.forearmR.sy = 0.97 + Math.cos(t * 7.2) * 0.02;
    b.armL.r = 4 + bounce * 1.5;
    b.forearmL.r = -6;
    b.tail.r = Math.sin(t * 5.2) * 14;
    eyes = 'happy';
    prop = 'waving';
  } else if (state === 'petting') {
    const pat = Math.pow(Math.sin(t * 7.8) * 0.5 + 0.5, 1.3);
    b.patHand.y = pat * 10 - 2;
    b.patHand.r = (pat - 0.5) * -8;
    b.patHand.x = Math.sin(t * 3.9) * 2.5;
    b.head.y = pat * 2.8;
    b.head.r = Math.sin(t * 3.9) * 3.2;
    b.head.sx = 1 + pat * 0.03;
    b.head.sy = 1 - pat * 0.03;
    b.armL.r = -8;
    b.forearmL.r = -14;
    b.armR.r = 8;
    b.forearmR.r = 14;
    b.tail.r = Math.sin(t * 8.5) * 15;
    eyes = 'happy';
    prop = 'petting';
  } else if (state === 'coffee') {
    // Realistic sip cycle: rest -> gently raise & sip -> hold -> lower
    const cy = t % 5.2;
    const raise = cy < 1.0 ? rigSmooth(0.2, 0.9, cy)
      : cy < 2.6 ? 1
      : cy < 3.5 ? 1 - rigSmooth(2.6, 3.5, cy)
      : 0;
    b.hips.y = breath * 1.2;
    b.torso.r = sway * 1.2 - raise * 1.4;
    b.head.r = sway * 1.8 - raise * 3.2;
    b.armL.r = -12 - raise * 4;
    b.forearmL.r = -20 - raise * 10;
    b.armR.r = 12 + raise * 4;
    b.forearmR.r = 20 + raise * 10;
    b.tail.r = rigHarmonic(t, 1.8, 0.9) * 8;
    eyes = raise > 0.65 ? 'happy' : (blink ? 'sleep' : 'normal');
    prop = 'coffee';
  } else if (state === 'reading') {
    // Calm reading with gentle page-turn nod every ~3.4s
    const pt = t % 3.4;
    const turn = pt > 2.6 ? Math.sin(((pt - 2.6) / 0.8) * Math.PI) : 0;
    b.hips.y = 2.0 + breath * 0.9;
    b.torso.r = 1.2 + rigHarmonic(t, 0.9, 0.4) * 0.9;
    b.head.r = 2.4 + turn * 4.0 + rigHarmonic(t, 1.1, 0.5) * 1.5;
    b.head.y = 1.2 + turn * 1.2;
    b.armL.r = -12;
    b.forearmL.r = -22 - turn * 4;
    b.armR.r = 12;
    b.forearmR.r = 22 + turn * 4;
    b.tail.r = rigHarmonic(t, 1.2, 0.6) * 5.5;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'reading';
  } else if (state === 'music') {
    const beat = Math.sin(t * 5.18);
    const bounce = Math.abs(beat);
    const sq = Math.pow(1 - bounce, 2) * 0.045;
    b.hips.x = beat * 2.2;
    b.hips.y = -bounce * 4.0;
    b.hips.sx = 1 + sq;
    b.hips.sy = 1 - sq;
    b.torso.r = beat * 3.8;
    b.head.r = Math.sin(t * 5.18 - 0.35) * -4.8;
    b.armL.r = 10 + beat * 8;
    b.forearmL.r = -18 + beat * 14;
    b.armR.r = -10 + beat * 8;
    b.forearmR.r = 18 + beat * 14;
    b.tail.r = Math.sin(t * 5.18 - 0.65) * 13;
    b.backHair.r = Math.sin(t * 5.18 - 0.45) * 3.2;
    shadowScale = 1 - bounce * 0.09;
    eyes = 'happy';
    prop = 'music';
  } else if (state === 'stretching') {
    // Asymmetric stretch: slow rise -> hold peak -> gentle exhale release
    const sc = t % 4.0;
    const reach = sc < 1.3 ? rigSmooth(0, 1.3, sc)
      : sc < 2.6 ? 1 + Math.sin((sc - 1.3) * 4.8) * 0.06
      : 1 - rigSmooth(2.6, 4.0, sc);
    b.hips.y = -reach * 4.2;
    b.torso.sy = 1 + reach * 0.04;
    b.torso.sx = 1 - reach * 0.025;
    b.torso.r = rigHarmonic(t, 1.4, 0.7) * 1.8 * reach;
    b.head.r = -3.8 * reach;
    b.armL.r = 46 * reach + 2;
    b.armL.y = -1.5 * reach;
    b.forearmL.r = 18 * reach;
    b.armR.r = -46 * reach - 2;
    b.armR.y = -1.5 * reach;
    b.forearmR.r = -18 * reach;
    b.tail.r = -8 + reach * 16;
    eyes = reach > 0.3 ? 'happy' : 'normal';
  } else if (state === 'playing') {
    const juggle = rigHarmonic(t, 4.2, 2.1);
    b.hips.y = -Math.abs(juggle) * 2.8;
    b.hips.x = juggle * 1.8;
    b.torso.r = juggle * 2.6;
    b.head.r = -juggle * 3.8;
    b.armL.r = Math.max(0, juggle) * 22 + 2;
    b.forearmL.r = Math.max(0, juggle) * 18 - 8;
    b.armR.r = -Math.max(0, -juggle) * 22 - 2;
    b.forearmR.r = -Math.max(0, -juggle) * 18 + 8;
    b.tail.r = Math.sin(t * 5.6) * 13;
    eyes = blink ? 'sleep' : 'happy';
    prop = 'playing';
  } else {
    eyes = blink ? 'sleep' : 'normal';
  }

  return { bones: b, eyes, prop, shadowScale };
}

function buildRigMarkup() {
  return `
<svg class="vpet-svg" viewBox="0 0 220 240" width="100%" height="100%" role="img" aria-hidden="true" data-skin="maid" data-prop="">
  <ellipse data-part="shadow" cx="110" cy="220" rx="44" ry="8" fill="#101830" opacity="0.28"/>
  <g data-bone="root">
    <g data-bone="hips">
      <g data-bone="backHair">
        <image data-part="back_hair" x="43" y="48" width="134" height="148" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g data-bone="tail">
        <image data-part="tail" x="122" y="136" width="72" height="52" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g data-bone="legL">
        <image data-part="leg_l" x="83" y="168" width="25" height="52" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g data-bone="legR">
        <image data-part="leg_r" x="112" y="168" width="25" height="52" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g data-bone="torso">
        <image data-part="torso" x="58" y="108" width="104" height="96" preserveAspectRatio="xMidYMid meet"/>
        <g data-bone="armL">
          <g data-bone="forearmL">
            <image data-part="forearm_l" x="65" y="122" width="34" height="42" preserveAspectRatio="xMidYMid meet"/>
          </g>
          <image data-part="upper_arm_l" x="65" y="122" width="34" height="42" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g data-bone="armR">
          <g data-bone="forearmR">
            <image data-part="forearm_r" x="121" y="122" width="34" height="42" preserveAspectRatio="xMidYMid meet"/>
          </g>
          <image data-part="upper_arm_r" x="121" y="122" width="34" height="42" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g data-bone="head">
          <image data-part="head" x="40" y="12" width="140" height="122" preserveAspectRatio="xMidYMid meet"/>
        </g>
      </g>
    </g>

    <!-- Contextual anime props & lightweight emote overlays -->
    <g data-prop-group="typing">
      <image data-part="keyboard" x="52" y="148" width="116" height="36" preserveAspectRatio="xMidYMid meet"/>
    </g>
    <g data-prop-group="coffee">
      <image data-part="coffee" x="91" y="128" width="38" height="34" preserveAspectRatio="xMidYMid meet"/>
      <path class="vp-steam" d="M106 124 C103 117 108 113 106 108 M114 124 C111 117 116 113 114 108" fill="none" stroke="#e4e8f0" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <g data-prop-group="reading">
      <image data-part="book" x="68" y="140" width="84" height="50" preserveAspectRatio="xMidYMid meet"/>
    </g>
    <g data-prop-group="music">
      <text class="vp-float" x="24" y="58" font-size="22" font-weight="800" fill="var(--emote-a, #7ec8ff)">♪</text>
      <text class="vp-float-b" x="174" y="42" font-size="21" font-weight="800" fill="var(--emote-b, #a6d4ff)">♫</text>
      <text class="vp-pulse" x="164" y="88" font-size="16" font-weight="800" fill="var(--emote-a, #7ec8ff)">♬</text>
    </g>
    <g data-prop-group="playing">
      <image class="vp-float" data-part="orb" x="154" y="102" width="50" height="34" preserveAspectRatio="xMidYMid meet"/>
    </g>
    <g data-prop-group="thinking">
      <circle class="vp-pulse" cx="168" cy="52" r="4" fill="#eef0f6" stroke="#181a24" stroke-width="1.6"/>
      <circle class="vp-float" cx="179" cy="39" r="6" fill="#eef0f6" stroke="#181a24" stroke-width="1.6"/>
      <text class="vp-float-b" x="184" y="28" font-size="22" font-weight="800" fill="var(--emote-a, #68a5ff)">?</text>
    </g>
    <g data-prop-group="freezing">
      <g class="vp-spin" style="transform-origin:178px 46px">
        <circle cx="178" cy="46" r="14" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="5"/>
        <path d="M178 32 A14 14 0 0 1 192 46" fill="none" stroke="var(--emote-a, #6ee2ff)" stroke-width="5" stroke-linecap="round"/>
      </g>
    </g>
    <g data-prop-group="waiting">
      <text class="vp-float" x="168" y="52" font-size="28" font-weight="800" fill="var(--emote-a, #68a5ff)" stroke="#12141c" stroke-width="1">?</text>
    </g>
    <g data-prop-group="celebrate">
      <path class="vp-pulse" d="M36 42 L39 51 L48 54 L39 57 L36 66 L33 57 L24 54 L33 51 Z" fill="var(--emote-star, #ffe169)"/>
      <path class="vp-float" d="M180 36 L183 44 L191 47 L183 50 L180 58 L177 50 L169 47 L177 44 Z" fill="var(--emote-star, #ffe169)"/>
      <path class="vp-float-b" d="M172 90 L174 95 L179 97 L174 99 L172 104 L170 99 L165 97 L170 95 Z" fill="var(--emote-a, #7be0ff)"/>
    </g>
    <g data-prop-group="error">
      <text class="vp-pulse" x="168" y="50" font-size="30" font-weight="900" fill="var(--emote-err, #ff5470)" stroke="#12141c" stroke-width="1">!</text>
    </g>
    <g data-prop-group="sleeping">
      <circle class="vp-pulse" cx="96" cy="132" r="8" fill="#dce4f2" opacity="0.72" stroke="#1a1c26" stroke-width="1.4"/>
      <text class="vp-float" x="44" y="70" font-size="18" font-weight="800" fill="var(--emote-a, #a6c8ff)">z</text>
      <text class="vp-float-b" x="30" y="50" font-size="23" font-weight="800" fill="var(--emote-a, #7eb6ff)">Z</text>
    </g>
    <g data-prop-group="waving">
      <path class="vp-float" d="M176 50 C176 44 168 42 168 49 C168 54 176 60 176 60 C176 60 184 54 184 49 C184 42 176 44 176 50 Z" fill="var(--emote-heart, #ff6b93)" stroke="var(--emote-heart-stroke, #12141c)" stroke-width="1.6"/>
    </g>
    <g data-prop-group="petting">
      <g data-bone="patHand">
        <path d="M88 18 C88 10 96 6 108 6 C122 6 130 10 132 18 L134 25 C135 28 131 31 128 28 L126 24 L125 31 C124 34 119 34 119 30 L118 24 L115 32 C114 35 109 35 108 31 L107 24 L103 31 C102 34 97 33 97 29 L97 23 L92 27 C89 29 86 26 88 22 Z" fill="#ffe5d6" stroke="#1a1d2e" stroke-width="2" stroke-linejoin="round"/>
        <path d="M96 14 Q108 9 122 14" fill="none" stroke="#f5c6ae" stroke-width="2" stroke-linecap="round"/>
      </g>
      <path class="vp-float" d="M44 52 C44 47 38 46 38 51 C38 55 44 60 44 60 C44 60 50 55 50 51 C50 46 44 47 44 52 Z" fill="var(--emote-heart, #ff6b93)" stroke="var(--emote-heart-stroke, #12141c)" stroke-width="1.4"/>
      <path class="vp-float-b" d="M174 44 C174 40 169 39 169 43 C169 46 174 50 174 50 C174 50 179 46 179 43 C179 39 174 40 174 44 Z" fill="var(--emote-heart, #ff6b93)" stroke="var(--emote-heart-stroke, #12141c)" stroke-width="1.3"/>
    </g>
  </g>
</svg>`;
}

function rigFmt(n) {
  return Math.round(n * 100) / 100;
}

export class PetRig {
  constructor(container, { assets = {}, skin = 'maid' } = {}) {
    this.container = container;
    this.assets = assets;
    container.innerHTML = buildRigMarkup();
    this.svg = container.querySelector('svg');
    this.rootBone = this.svg.querySelector('[data-bone="root"]');
    this.shadow = this.svg.querySelector('[data-part="shadow"]');
    this.parts = {};
    for (const el of this.svg.querySelectorAll('[data-part]')) {
      this.parts[el.dataset.part] = el;
    }
    this.bones = {};
    for (const name of RIG_BONE_NAMES) {
      this.bones[name] = this.svg.querySelector(`[data-bone="${name}"]`);
    }
    this.current = rigPoseBase();
    this.time = 0;
    this.lastEyes = '';
    this.lastProp = '';
    this.lastFacing = 0;
    this.hairSpring = { p: 0, v: 0 };
    this.tailSpring = { p: 0, v: 0 };
    this.squashSpring = { p: 0, v: 0 };
    this.forearmLSpring = { p: 0, v: 0 };
    this.forearmRSpring = { p: 0, v: 0 };
    this.prevHipsY = 0;
    this.prevArmLR = 0;
    this.prevArmRR = 0;

    // Bind static shared props once
    this.setImage('keyboard', 'props/keyboard');
    this.setImage('book', 'props/book');
    this.setImage('orb', 'props/orb');

    this.setSkin(skin);
    this.snap('idle');
  }

  setImage(partName, assetKey) {
    const el = this.parts[partName];
    const src = this.assets?.[assetKey];
    if (el && src) el.setAttribute('href', src);
  }

  setSkin(skinId) {
    const id = normalizeSkin(skinId);
    this.skin = id;
    this.svg.dataset.skin = id;
    if (id === 'gothic') {
      this.svg.style.setProperty('--emote-a', '#c8ccd8');
      this.svg.style.setProperty('--emote-b', '#8e94a6');
      this.svg.style.setProperty('--emote-star', '#e4e7f0');
      this.svg.style.setProperty('--emote-err', '#d4d8e4');
      this.svg.style.setProperty('--emote-heart', '#1d1d26');
      this.svg.style.setProperty('--emote-heart-stroke', '#c8ccd8');
    } else {
      this.svg.style.removeProperty('--emote-a');
      this.svg.style.removeProperty('--emote-b');
      this.svg.style.removeProperty('--emote-star');
      this.svg.style.removeProperty('--emote-err');
      this.svg.style.removeProperty('--emote-heart');
      this.svg.style.removeProperty('--emote-heart-stroke');
    }
    this.setImage('back_hair', `${id}/back_hair`);
    this.setImage('tail', `${id}/tail`);
    this.setImage('torso', `${id}/torso`);
    this.setImage('upper_arm_l', `${id}/upper_arm_l`);
    this.setImage('upper_arm_r', `${id}/upper_arm_r`);
    this.setImage('forearm_l', `${id}/forearm_l`);
    this.setImage('forearm_r', `${id}/forearm_r`);
    this.setImage('leg_l', `${id}/leg_l`);
    this.setImage('leg_r', `${id}/leg_r`);
    this.setImage('coffee', id === 'gothic' ? 'gothic/coffee' : 'props/coffee');
    const layout = ARM_LAYOUT[id] || ARM_LAYOUT.maid;
    this.pivots = { ...BONE_PIVOTS, ...layout.pivots };
    for (const part of ['upper_arm_l', 'forearm_l']) {
      const el = this.parts[part];
      if (!el) continue;
      el.setAttribute('x', String(layout.armLX));
      el.setAttribute('y', String(layout.y));
      el.setAttribute('width', String(layout.w));
      el.setAttribute('height', String(layout.h));
    }
    for (const part of ['upper_arm_r', 'forearm_r']) {
      const el = this.parts[part];
      if (!el) continue;
      el.setAttribute('x', String(layout.armRX));
      el.setAttribute('y', String(layout.y));
      el.setAttribute('width', String(layout.w));
      el.setAttribute('height', String(layout.h));
    }
    this.lastEyes = '';
    this.applyHead(this.lastRequestedEyes || 'normal');
  }

  applyHead(eyes) {
    this.lastRequestedEyes = eyes;
    const key = eyes !== 'normal' ? `${this.skin}/head_${eyes}` : `${this.skin}/head`;
    this.setImage('head', this.assets?.[key] ? key : `${this.skin}/head`);
  }

  applyPose(pose, facing = 1) {
    const f = facing === -1 ? -1 : 1;
    if (f !== this.lastFacing) {
      this.lastFacing = f;
      const [rx] = BONE_PIVOTS.root;
      this.rootBone.setAttribute('transform', f === -1 ? `translate(${rx * 2} 0) scale(-1 1)` : '');
      this.svg.dataset.facing = String(f);
    }
    const pivots = this.pivots || BONE_PIVOTS;
    for (const name of RIG_BONE_NAMES) {
      const el = this.bones[name];
      if (!el) continue;
      const p = pose.bones[name];
      const [px, py] = pivots[name];
      const scaled = p.sx !== 1 || p.sy !== 1;
      const tx = rigFmt(p.x), ty = rigFmt(p.y), r = rigFmt(p.r);
      const tf = scaled
        ? `translate(${tx} ${ty}) rotate(${r} ${px} ${py}) translate(${px} ${py}) scale(${rigFmt(p.sx)} ${rigFmt(p.sy)}) translate(${-px} ${-py})`
        : `translate(${tx} ${ty}) rotate(${r} ${px} ${py})`;
      el.setAttribute('transform', tf);
    }
    if (this.shadow) {
      this.shadow.setAttribute('rx', String(rigFmt(44 * pose.shadowScale)));
      this.shadow.setAttribute('opacity', String(rigFmt(0.28 * pose.shadowScale)));
    }
    if (pose.eyes !== this.lastEyes) {
      this.lastEyes = pose.eyes;
      this.applyHead(pose.eyes);
    }
    if (pose.prop !== this.lastProp) {
      this.lastProp = pose.prop;
      this.svg.dataset.prop = pose.prop;
    }
  }

  impulse(strength = 0.04) {
    this.squashSpring.v += strength * 5.0;
  }

  snap(state, ctx = {}) {
    const target = evaluatePose(state, this.time, ctx);
    for (const name of RIG_BONE_NAMES) {
      Object.assign(this.current[name], target.bones[name]);
    }
    this.hairSpring.p = target.bones.backHair.r;
    this.hairSpring.v = 0;
    this.tailSpring.p = target.bones.tail.r;
    this.tailSpring.v = 0;
    this.squashSpring.p = 0;
    this.squashSpring.v = 0;
    this.forearmLSpring.p = target.bones.forearmL.r;
    this.forearmLSpring.v = 0;
    this.forearmRSpring.p = target.bones.forearmR.r;
    this.forearmRSpring.v = 0;
    this.prevHipsY = this.current.hips.y;
    this.prevArmLR = this.current.armL.r;
    this.prevArmRR = this.current.armR.r;
    this.applyPose(target, ctx.facing);
  }

  step(state, dt, ctx = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, Number.isFinite(dt) ? dt : 0.016));
    this.time += safeDt;
    const target = evaluatePose(state, this.time, ctx);
    for (const name of RIG_BONE_NAMES) {
      if (name === 'backHair' || name === 'tail' || name === 'forearmL' || name === 'forearmR') continue;
      const cur = this.current[name];
      const tgt = target.bones[name];
      const alpha = 1 - Math.exp(-(RIG_BONE_SPEEDS[name] || 10) * safeDt);
      cur.x += (tgt.x - cur.x) * alpha;
      cur.y += (tgt.y - cur.y) * alpha;
      cur.r += (tgt.r - cur.r) * alpha;
      cur.sx += (tgt.sx - cur.sx) * alpha;
      cur.sy += (tgt.sy - cur.sy) * alpha;
    }
    for (const fn of ['forearmL', 'forearmR']) {
      const cur = this.current[fn];
      const tgt = target.bones[fn];
      const a = 1 - Math.exp(-(RIG_BONE_SPEEDS[fn] || 9) * safeDt);
      cur.x += (tgt.x - cur.x) * a;
      cur.y += (tgt.y - cur.y) * a;
      cur.sx += (tgt.sx - cur.sx) * a;
      cur.sy += (tgt.sy - cur.sy) * a;
    }

    // Secondary 2nd-order springs for organic hair, tail, forearms & click squash
    const hipsVy = (this.current.hips.y - this.prevHipsY) / safeDt;
    this.prevHipsY = this.current.hips.y;
    const armLV = (this.current.armL.r - this.prevArmLR) / safeDt;
    const armRV = (this.current.armR.r - this.prevArmRR) / safeDt;
    this.prevArmLR = this.current.armL.r;
    this.prevArmRR = this.current.armR.r;
    this.current.forearmL.r = rigSpringStep(this.forearmLSpring, target.bones.forearmL.r - armLV * 0.08, 115, 11, safeDt);
    this.current.forearmR.r = rigSpringStep(this.forearmRSpring, target.bones.forearmR.r - armRV * 0.08, 115, 11, safeDt);
    const facing = ctx.facing === -1 ? -1 : 1;
    const vx = Number.isFinite(ctx.vx) ? Math.max(-500, Math.min(500, ctx.vx)) : 0;
    const dragLag = -vx * facing * 0.015;
    const hairTarget = target.bones.backHair.r - this.current.torso.r * 0.35 + dragLag + hipsVy * 0.05;
    const tailTarget = target.bones.tail.r + dragLag * 1.4 - hipsVy * 0.14;
    this.current.backHair.r = rigSpringStep(this.hairSpring, hairTarget, 82, 8.5, safeDt);
    this.current.tail.r = rigSpringStep(this.tailSpring, tailTarget, 96, 7.2, safeDt);

    const q = Math.max(-0.045, Math.min(0.045, rigSpringStep(this.squashSpring, 0, 180, 14, safeDt)));
    if (Math.abs(q) > 0.0005) {
      this.current.hips.sx *= 1 + q;
      this.current.hips.sy *= 1 - q;
    }
    this.applyPose({ ...target, bones: this.current }, ctx.facing);
  }
}

export { RIG_BONE_NAMES, RIG_PROP_NAMES };
