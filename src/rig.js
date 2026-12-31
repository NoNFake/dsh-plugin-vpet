import { normalizeSkin, SKINS } from './skins.js';

/** Articulated 2D SVG skeletal character rig with hierarchical bone pivots. */
export const BONE_PIVOTS = Object.freeze({
  root: Object.freeze([110, 222]),
  hips: Object.freeze([110, 178]),
  backHair: Object.freeze([110, 96]),
  tail: Object.freeze([132, 176]),
  legL: Object.freeze([98, 182]),
  legR: Object.freeze([122, 182]),
  torso: Object.freeze([110, 168]),
  armL: Object.freeze([86, 134]),
  handL: Object.freeze([74, 156]),
  armR: Object.freeze([134, 134]),
  handR: Object.freeze([146, 156]),
  head: Object.freeze([110, 120]),
  finL: Object.freeze([62, 92]),
  finR: Object.freeze([158, 92]),
  ahoge: Object.freeze([110, 38]),
});

const RIG_BONE_NAMES = Object.freeze([
  'hips', 'backHair', 'tail', 'legL', 'legR', 'torso',
  'armL', 'handL', 'armR', 'handR', 'head', 'finL', 'finR', 'ahoge',
]);

const RIG_PROP_NAMES = Object.freeze([
  'typing', 'coffee', 'reading', 'music', 'playing',
  'thinking', 'freezing', 'waiting', 'celebrate', 'error', 'sleeping', 'waving',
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
    handL: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    armR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    handR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    head: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    finL: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    finR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    ahoge: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
  };
}

/** Pure pose solver: computes target bone transforms, face, and prop for any state. */
export function evaluatePose(state, t = 0, ctx = {}) {
  const b = rigPoseBase();
  const dragging = ctx.dragging === true;
  const walkPhase = Number.isFinite(ctx.walkPhase) ? ctx.walkPhase : t * 7.2;
  const gazeX = Number.isFinite(ctx.gazeX) ? Math.max(-1, Math.min(1, ctx.gazeX)) : 0;
  const gazeY = Number.isFinite(ctx.gazeY) ? Math.max(-1, Math.min(1, ctx.gazeY)) : 0;
  const facing = ctx.facing === -1 ? -1 : 1;

  let eyes = 'normal';
  let mouth = 'smile';
  let prop = '';
  let shadowScale = 1;
  let pupilX = gazeX * facing * 2.4;
  let pupilY = gazeY * 1.8;

  // Natural idle blink every ~4.6s
  const blinkWindow = t % 4.6;
  const blink = blinkWindow > 4.44;

  // Gentle baseline life motion shared across calm poses
  const breath = Math.sin(t * 2.1);
  b.hips.y = breath * 1.4;
  b.torso.r = Math.sin(t * 1.15) * 1.3;
  b.head.r = Math.sin(t * 1.05 + 0.6) * 2.2 + gazeX * facing * 3.5;
  b.head.y = breath * -0.8;
  b.tail.r = Math.sin(t * 2.6) * 10;
  b.backHair.r = Math.sin(t * 1.6 - 0.5) * 2.6;
  b.ahoge.r = Math.sin(t * 3.4) * 6;
  b.finL.r = Math.sin(t * 2.1 - 0.4) * 4;
  b.finR.r = -Math.sin(t * 2.1 - 0.4) * 4;
  b.armL.r = 8 + breath * 2.5;
  b.armR.r = -8 - breath * 2.5;
  b.handL.r = 4;
  b.handR.r = -4;

  if (dragging) {
    const kick = Math.sin(t * 11);
    b.hips.y = -12 + Math.sin(t * 5) * 2;
    b.torso.r = Math.sin(t * 4.5) * 4;
    b.head.r = -b.torso.r * 0.6;
    b.armL.r = 38 + Math.sin(t * 8) * 10;
    b.armR.r = -38 - Math.sin(t * 8) * 10;
    b.legL.r = 16 + kick * 18;
    b.legR.r = -16 - kick * 18;
    b.tail.r = Math.sin(t * 9) * 18;
    b.backHair.r = Math.sin(t * 5 - 0.7) * 6;
    eyes = 'happy';
    mouth = 'o';
    shadowScale = 0.68;
  } else if (state === 'walking') {
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const hop = Math.abs(s);
    b.hips.y = -hop * 5.2;
    b.torso.r = 4.5 + s * 2.4;
    b.head.r = -2 + c * 3;
    b.head.y = -hop * 1.4;
    b.legL.r = s * 28;
    b.legR.r = -s * 28;
    b.armL.r = -s * 26 + 8;
    b.armR.r = s * 26 - 8;
    b.handL.r = -s * 10;
    b.handR.r = s * 10;
    b.tail.r = Math.sin(walkPhase - 0.8) * 18;
    b.backHair.r = -6 + s * 4;
    b.ahoge.r = Math.sin(walkPhase * 2) * 9 - 4;
    b.finL.r = hop * 8;
    b.finR.r = -hop * 8;
    shadowScale = 1 - hop * 0.12;
    eyes = blink ? 'sleep' : 'normal';
    mouth = 'smile';
    pupilX = 1.6;
    pupilY = 0;
  } else if (state === 'typing') {
    const tap = Math.sin(t * 16);
    b.hips.y = 2 + Math.sin(t * 8) * 0.8;
    b.torso.r = 3 + Math.sin(t * 4) * 1;
    b.head.r = Math.sin(t * 3.5) * 1.8;
    b.armL.r = -26 + tap * 7;
    b.handL.r = -20 + Math.cos(t * 16) * 10;
    b.armR.r = 26 + tap * 7;
    b.handR.r = 20 - Math.cos(t * 16) * 10;
    b.tail.r = Math.sin(t * 5) * 13;
    eyes = blink ? 'sleep' : 'normal';
    mouth = 'small';
    pupilX = Math.sin(t * 3) * 1.4;
    pupilY = 2.2;
    prop = 'typing';
  } else if (state === 'thinking') {
    b.head.r = 9 + Math.sin(t * 1.4) * 2;
    b.torso.r = -2;
    b.armR.r = 78;
    b.handR.r = 34 + Math.sin(t * 2.5) * 4;
    b.armL.r = -10;
    b.handL.r = -12;
    b.tail.r = Math.sin(t * 1.7) * 6;
    eyes = blink ? 'sleep' : 'normal';
    mouth = 'o';
    pupilX = 2.2;
    pupilY = -2.2;
    prop = 'thinking';
  } else if (state === 'freezing') {
    const glitch = Math.sin(t * 43) > 0.92 ? (Math.sin(t * 97) * 2.4) : 0;
    b.hips.x = glitch;
    b.hips.y = 0;
    b.torso.r = 0;
    b.head.r = glitch * 0.8;
    b.armL.r = 5;
    b.armR.r = -5;
    b.tail.r = 0;
    b.backHair.r = 0;
    b.ahoge.r = 0;
    b.finL.r = 0;
    b.finR.r = 0;
    eyes = 'blank';
    mouth = 'o';
    pupilX = 0;
    pupilY = 0;
    prop = 'freezing';
  } else if (state === 'waiting') {
    b.hips.y = Math.sin(t * 2.4) * 1.6;
    b.head.r = Math.sin(t * 1.8) * 5;
    b.armL.r = -24;
    b.handL.r = -32;
    b.armR.r = 24;
    b.handR.r = 32;
    b.tail.r = Math.sin(t * 3.2) * 12;
    eyes = blink ? 'sleep' : 'normal';
    mouth = 'small';
    prop = 'waiting';
  } else if (state === 'celebrate') {
    const jump = Math.abs(Math.sin(t * 5.8));
    b.hips.y = -jump * 16;
    b.torso.r = Math.sin(t * 5.8) * 4;
    b.head.r = Math.sin(t * 5.8) * -4;
    b.armL.r = 128 + Math.sin(t * 11.6) * 14;
    b.armR.r = -128 - Math.sin(t * 11.6) * 14;
    b.legL.r = jump * 14;
    b.legR.r = -jump * 14;
    b.tail.r = Math.sin(t * 10) * 22;
    b.ahoge.r = Math.sin(t * 11) * 14;
    b.finL.r = jump * 12;
    b.finR.r = -jump * 12;
    shadowScale = 1 - jump * 0.3;
    eyes = 'star';
    mouth = 'open';
    prop = 'celebrate';
  } else if (state === 'error') {
    const shake = Math.sin(t * 38) * 2.2;
    b.hips.x = shake;
    b.hips.y = 2;
    b.torso.r = shake * 0.9;
    b.head.r = -shake * 0.6;
    b.armL.r = -54 + shake * 2;
    b.handL.r = -30;
    b.armR.r = 54 - shake * 2;
    b.handR.r = 30;
    b.tail.r = shake * 5;
    b.ahoge.r = -14 + shake * 3;
    eyes = 'panic';
    mouth = 'panic';
    pupilX = 0;
    pupilY = 0;
    prop = 'error';
  } else if (state === 'sleeping') {
    const zBreath = Math.sin(t * 1.15);
    b.hips.y = 16 + zBreath * 1.2;
    b.torso.r = 3 + zBreath * 1.2;
    b.head.r = 10 + zBreath * 2;
    b.head.y = 2;
    b.legL.r = 62;
    b.legL.y = -4;
    b.legR.r = -62;
    b.legR.y = -4;
    b.armL.r = -18;
    b.handL.r = -22;
    b.armR.r = 18;
    b.handR.r = 22;
    b.tail.r = Math.sin(t * 0.9) * 5;
    b.ahoge.r = -12 + zBreath * 3;
    shadowScale = 1.14;
    eyes = 'sleep';
    mouth = 'sleep';
    prop = 'sleeping';
  } else if (state === 'waving') {
    const wave = Math.sin(t * 9.5);
    b.hips.y = Math.abs(Math.sin(t * 4.5)) * -3.5;
    b.head.r = -6 + Math.sin(t * 3.5) * 3;
    b.armR.r = -122 + wave * 18;
    b.handR.r = wave * 20;
    b.armL.r = 16;
    b.tail.r = Math.sin(t * 6.5) * 18;
    eyes = 'happy';
    mouth = 'open';
    prop = 'waving';
  } else if (state === 'coffee') {
    const sip = Math.sin(t * 1.6);
    const lift = Math.max(0, sip) * 14;
    b.hips.y = breath * 1.2;
    b.head.r = Math.sin(t * 1.2) * 3 - lift * 0.25;
    b.armL.r = -38 - lift * 0.8;
    b.handL.r = -36 - lift * 0.5;
    b.armR.r = 38 + lift * 0.8;
    b.handR.r = 36 + lift * 0.5;
    b.tail.r = Math.sin(t * 2.1) * 9;
    eyes = sip > 0.35 ? 'happy' : (blink ? 'sleep' : 'normal');
    mouth = sip > 0.35 ? 'small' : 'smile';
    prop = 'coffee';
  } else if (state === 'reading') {
    const page = Math.sin(t * 1.3);
    b.hips.y = 3 + breath * 1.1;
    b.torso.r = 2;
    b.head.r = 4 + page * 3.5;
    b.head.y = 1.5;
    b.armL.r = -32;
    b.handL.r = -26;
    b.armR.r = 32;
    b.handR.r = 26;
    b.tail.r = Math.sin(t * 1.4) * 6;
    eyes = blink ? 'sleep' : 'normal';
    mouth = 'small';
    pupilX = page * 1.8;
    pupilY = 2.6;
    prop = 'reading';
  } else if (state === 'music') {
    const beat = Math.sin(t * 5.2);
    const bob = Math.abs(beat);
    b.hips.y = -bob * 4.5;
    b.torso.r = beat * 6;
    b.head.r = -beat * 7;
    b.armL.r = 18 + beat * 16;
    b.handL.r = 10 + beat * 10;
    b.armR.r = -18 + beat * 16;
    b.handR.r = -10 + beat * 10;
    b.tail.r = Math.sin(t * 5.2 - 0.6) * 16;
    b.finL.r = bob * 9;
    b.finR.r = -bob * 9;
    b.ahoge.r = Math.sin(t * 10.4) * 10;
    shadowScale = 1 - bob * 0.08;
    eyes = 'happy';
    mouth = 'open';
    prop = 'music';
  } else if (state === 'stretching') {
    const reach = Math.sin(t * 1.9) * 0.5 + 0.5;
    b.hips.y = -reach * 4;
    b.torso.sy = 1 + reach * 0.04;
    b.torso.r = Math.sin(t * 1.9) * 2.5;
    b.head.r = -4 - reach * 3;
    b.armL.r = 138 + reach * 16;
    b.armR.r = -138 - reach * 16;
    b.handL.r = 10;
    b.handR.r = -10;
    b.tail.r = -12 + reach * 22;
    b.finL.r = 10 * reach;
    b.finR.r = -10 * reach;
    eyes = 'happy';
    mouth = 'o';
  } else if (state === 'playing') {
    const juggle = Math.sin(t * 4.8);
    b.hips.y = Math.abs(juggle) * -3;
    b.torso.r = juggle * 3.5;
    b.head.r = -juggle * 5;
    b.armL.r = -14 + Math.max(0, juggle) * 60;
    b.handL.r = -14 + Math.max(0, juggle) * 20;
    b.armR.r = 14 - Math.max(0, -juggle) * 60;
    b.handR.r = 14 - Math.max(0, -juggle) * 20;
    b.tail.r = Math.sin(t * 6.2) * 16;
    eyes = blink ? 'sleep' : 'happy';
    mouth = 'smile';
    pupilX = juggle * 2.2;
    pupilY = -1.8;
    prop = 'playing';
  } else {
    // idle
    eyes = blink ? 'sleep' : 'normal';
    mouth = 'smile';
  }

  return { bones: b, eyes, mouth, prop, shadowScale, pupilX, pupilY };
}

function buildRigMarkup() {
  return `
<svg class="vpet-svg" viewBox="0 0 220 240" width="100%" height="100%" role="img" aria-hidden="true" data-skin="maid" data-eyes="normal" data-mouth="smile" data-prop="">
  <defs>
    <linearGradient id="vp-hair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3a52a8"/>
      <stop offset="58%" stop-color="#4e73d6"/>
      <stop offset="86%" stop-color="#5ec4f2"/>
      <stop offset="100%" stop-color="#87e0ff"/>
    </linearGradient>
    <linearGradient id="vp-hair-dark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22316e"/>
      <stop offset="72%" stop-color="#2e4fa8"/>
      <stop offset="100%" stop-color="#42a5db"/>
    </linearGradient>
    <linearGradient id="vp-tail" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3c62bf"/>
      <stop offset="100%" stop-color="#69d2ff"/>
    </linearGradient>
    <linearGradient id="vp-eye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#192a5e"/>
      <stop offset="55%" stop-color="#2c63cc"/>
      <stop offset="100%" stop-color="#6ed4ff"/>
    </linearGradient>
    <linearGradient id="vp-dress" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--dress-1)"/>
      <stop offset="100%" stop-color="var(--dress-2)"/>
    </linearGradient>
    <radialGradient id="vp-orb" cx="38%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="var(--prop-glow)"/>
      <stop offset="100%" stop-color="var(--prop-2)"/>
    </radialGradient>
    <radialGradient id="vp-blush" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ff8fa8" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#ff8fa8" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <ellipse data-part="shadow" cx="110" cy="222" rx="46" ry="8" fill="#101830" opacity="0.28"/>

  <g data-bone="root">
    <g data-bone="hips">
      <!-- Back wavy hair -->
      <g data-bone="backHair">
        <path d="M58 88 C38 112 36 150 48 176 C56 194 48 206 58 214 C72 210 74 192 84 198 C92 204 100 214 110 212 C120 214 128 204 136 198 C146 192 148 210 162 214 C172 206 164 194 172 176 C184 150 182 112 162 88 Z" fill="url(#vp-hair-dark)" stroke="var(--ink-line)" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M54 146 C48 164 56 184 66 194 M166 146 C172 164 164 184 154 194" fill="none" stroke="#7fdcff" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
      </g>

      <!-- Whale tail -->
      <g data-bone="tail">
        <path d="M128 176 C148 180 164 174 176 160 C172 150 182 142 192 146 C184 156 182 164 186 172 C194 170 202 174 202 184 C190 186 178 180 172 174 C162 188 144 192 126 188 Z" fill="url(#vp-tail)" stroke="var(--ink-line)" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M138 182 C152 184 164 180 172 172" fill="none" stroke="#b9eeff" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      </g>

      <!-- Legs -->
      <g data-bone="legL">
        <rect x="91" y="180" width="14" height="22" rx="6" fill="#ffe7da" stroke="var(--ink-line)" stroke-width="2"/>
        <rect x="90" y="191" width="16" height="19" rx="5" fill="var(--sock)" stroke="var(--ink-line)" stroke-width="2"/>
        <path data-skin-only="gothic" d="M90 192 L106 192" stroke="var(--ribbon)" stroke-width="2.4"/>
        <path d="M87 209 C87 204 107 204 107 211 C107 218 103 221 96 221 C89 221 86 216 87 209 Z" fill="var(--shoe)" stroke="var(--ink-line)" stroke-width="2.2"/>
        <path d="M90 209 L104 209" stroke="var(--shoe-hi)" stroke-width="2" stroke-linecap="round"/>
        <rect data-skin-only="gothic" x="94" y="207" width="6" height="4" rx="1" fill="var(--trim)"/>
      </g>
      <g data-bone="legR">
        <rect x="115" y="180" width="14" height="22" rx="6" fill="#ffe7da" stroke="var(--ink-line)" stroke-width="2"/>
        <rect x="114" y="191" width="16" height="19" rx="5" fill="var(--sock)" stroke="var(--ink-line)" stroke-width="2"/>
        <path data-skin-only="gothic" d="M114 192 L130 192" stroke="var(--ribbon)" stroke-width="2.4"/>
        <path d="M113 211 C113 204 133 204 133 209 C134 216 131 221 124 221 C117 221 113 218 113 211 Z" fill="var(--shoe)" stroke="var(--ink-line)" stroke-width="2.2"/>
        <path d="M116 209 L130 209" stroke="var(--shoe-hi)" stroke-width="2" stroke-linecap="round"/>
        <rect data-skin-only="gothic" x="120" y="207" width="6" height="4" rx="1" fill="var(--trim)"/>
      </g>

      <!-- Torso & dress -->
      <g data-bone="torso">
        <!-- Left arm -->
        <g data-bone="armL">
          <ellipse cx="84" cy="136" rx="10" ry="9" fill="url(#vp-dress)" stroke="var(--ink-line)" stroke-width="2.2"/>
          <path d="M74 140 L67 156 L81 158 L87 142 Z" fill="var(--dress-1)" stroke="var(--ink-line)" stroke-width="2.1" stroke-linejoin="round"/>
          <path d="M67 155 Q74 160 81 157" fill="none" stroke="var(--lace)" stroke-width="3.2" stroke-linecap="round"/>
          <g data-bone="handL">
            <circle cx="74" cy="160" r="6.5" fill="#ffe7da" stroke="var(--ink-line)" stroke-width="2"/>
          </g>
        </g>

        <!-- Right arm -->
        <g data-bone="armR">
          <ellipse cx="136" cy="136" rx="10" ry="9" fill="url(#vp-dress)" stroke="var(--ink-line)" stroke-width="2.2"/>
          <path d="M146 140 L153 156 L139 158 L133 142 Z" fill="var(--dress-1)" stroke="var(--ink-line)" stroke-width="2.1" stroke-linejoin="round"/>
          <path d="M139 157 Q146 160 153 155" fill="none" stroke="var(--lace)" stroke-width="3.2" stroke-linecap="round"/>
          <g data-bone="handR">
            <circle cx="146" cy="160" r="6.5" fill="#ffe7da" stroke="var(--ink-line)" stroke-width="2"/>
          </g>
        </g>

        <!-- Skirt scalloped lace hem -->
        <path d="M64 185 Q72 195 80 186 Q88 196 96 187 Q103 197 110 188 Q117 197 124 187 Q132 196 140 186 Q148 195 156 185 L148 168 L72 168 Z" fill="var(--lace)" stroke="var(--ink-line)" stroke-width="2.2" stroke-linejoin="round"/>

        <!-- Main dress body -->
        <path d="M88 128 L132 128 L142 152 L156 180 C142 188 78 188 64 180 L78 152 Z" fill="url(#vp-dress)" stroke="var(--ink-line)" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M70 175 C92 183 128 183 150 175" fill="none" stroke="var(--trim)" stroke-width="2.6" stroke-dasharray="4 3"/>

        <!-- CLASSIC MAID OUTFIT DETAILS -->
        <g data-skin-only="maid">
          <!-- White collar -->
          <path d="M92 126 Q110 140 128 126 L124 134 Q110 146 96 134 Z" fill="var(--lace)" stroke="var(--ink-line)" stroke-width="1.8"/>
          <!-- Apron -->
          <path d="M94 148 L126 148 L134 181 C122 186 98 186 86 181 Z" fill="var(--apron)" stroke="var(--ink-line)" stroke-width="2"/>
          <path d="M96 150 L124 150 L130 178 C120 182 100 182 90 178 Z" fill="var(--apron-shade)" opacity="0.35"/>
          <!-- Little whale emblem on apron -->
          <path d="M102 167 C102 160 115 160 117 166 C119 164 121 163 122 166 C120 168 118 168 117 168 C115 173 102 173 102 167 Z" fill="#4e7ee0"/>
          <circle cx="107" cy="166" r="1.2" fill="#ffffff"/>
          <!-- Neck bow -->
          <path d="M110 133 L97 128 L97 140 Z M110 133 L123 128 L123 140 Z" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1.7" stroke-linejoin="round"/>
          <circle cx="110" cy="134" r="3.6" fill="var(--ribbon-dark)" stroke="var(--ink-line)" stroke-width="1.5"/>
          <!-- Trim waistband -->
          <rect x="86" y="145" width="48" height="6" rx="3" fill="var(--lace)" stroke="var(--ink-line)" stroke-width="1.6"/>
        </g>

        <!-- GOTHIC LOLITA OUTFIT DETAILS -->
        <g data-skin-only="gothic">
          <!-- Black lace choker + ruby gem -->
          <rect x="96" y="122" width="28" height="7" rx="3" fill="#120b18" stroke="var(--trim)" stroke-width="1.4"/>
          <polygon points="110,124 114,129 110,134 106,129" fill="var(--ribbon)" stroke="var(--trim)" stroke-width="1.2"/>
          <!-- Corset bodice + crimson lacing -->
          <path d="M96 134 L124 134 L121 154 L99 154 Z" fill="#150d1e" stroke="var(--trim)" stroke-width="1.5"/>
          <path d="M103 136 L117 142 M117 136 L103 142 M103 143 L117 149 M117 143 L103 149" stroke="var(--ribbon)" stroke-width="2" stroke-linecap="round"/>
          <!-- Pointed overskirt ruffles -->
          <path d="M77 154 L93 176 L110 158 L127 176 L143 154 L134 150 L86 150 Z" fill="var(--dress-hi)" stroke="var(--ink-line)" stroke-width="2" stroke-linejoin="round"/>
          <path d="M77 154 L93 176 L110 158 L127 176 L143 154" fill="none" stroke="var(--lace)" stroke-width="1.6" stroke-dasharray="3 2"/>
          <!-- Gothic bat-wing waist bow -->
          <path d="M110 151 L91 144 L95 153 L89 158 L108 154 Z M110 151 L129 144 L125 153 L131 158 L112 154 Z" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M110 154 L103 172 L108 168 L110 154 L112 168 L117 172 Z" fill="var(--ribbon-dark)" stroke="var(--ink-line)" stroke-width="1.5"/>
          <circle cx="110" cy="152" r="4" fill="#1a1124" stroke="var(--trim)" stroke-width="1.5"/>
          <!-- Silver crescent moon crest -->
          <path d="M113 166 A6 6 0 1 0 113 176 A4.8 4.8 0 1 1 113 166 Z" fill="var(--trim)"/>
        </g>

        <!-- Neck -->
        <rect x="103" y="116" width="14" height="12" rx="5" fill="#ffe0d1" stroke="var(--ink-line)" stroke-width="2"/>

        <!-- Head -->
        <g data-bone="head">
          <!-- Ear whale fins + bows -->
          <g data-bone="finL">
            <path d="M64 88 C46 82 36 90 30 100 C40 104 52 102 64 98 Z" fill="url(#vp-tail)" stroke="var(--ink-line)" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M62 88 L49 82 L50 93 Z M62 88 L68 78 L72 88 Z" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1.6" stroke-linejoin="round"/>
          </g>
          <g data-bone="finR">
            <path d="M156 88 C174 82 184 90 190 100 C180 104 168 102 156 98 Z" fill="url(#vp-tail)" stroke="var(--ink-line)" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M158 88 L171 82 L170 93 Z M158 88 L152 78 L148 88 Z" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1.6" stroke-linejoin="round"/>
          </g>

          <!-- Face -->
          <path d="M66 80 C66 50 84 40 110 40 C136 40 154 50 154 80 C154 108 136 122 110 122 C84 122 66 108 66 80 Z" fill="#ffece1" stroke="var(--ink-line)" stroke-width="2.5"/>

          <!-- Blush -->
          <ellipse cx="82" cy="102" rx="10" ry="5.5" fill="url(#vp-blush)"/>
          <ellipse cx="138" cy="102" rx="10" ry="5.5" fill="url(#vp-blush)"/>

          <!-- Eyes: NORMAL -->
          <g data-eyes-group="normal">
            <ellipse cx="89" cy="91" rx="9.5" ry="11" fill="#ffffff" stroke="var(--ink-line)" stroke-width="2"/>
            <ellipse cx="131" cy="91" rx="9.5" ry="11" fill="#ffffff" stroke="var(--ink-line)" stroke-width="2"/>
            <g data-bone="pupils">
              <ellipse cx="89" cy="92" rx="7" ry="8.8" fill="url(#vp-eye)"/>
              <ellipse cx="131" cy="92" rx="7" ry="8.8" fill="url(#vp-eye)"/>
              <circle cx="89" cy="92" r="3.4" fill="#101836"/>
              <circle cx="131" cy="92" r="3.4" fill="#101836"/>
              <circle cx="86" cy="87" r="2.8" fill="#ffffff"/>
              <circle cx="128" cy="87" r="2.8" fill="#ffffff"/>
              <circle cx="92" cy="97" r="1.4" fill="#ffffff" opacity="0.85"/>
              <circle cx="134" cy="97" r="1.4" fill="#ffffff" opacity="0.85"/>
            </g>
            <path d="M79 84 Q89 77 99 84 M121 84 Q131 77 141 84" fill="none" stroke="var(--ink-line)" stroke-width="2.8" stroke-linecap="round"/>
          </g>

          <!-- Eyes: HAPPY -->
          <g data-eyes-group="happy">
            <path d="M80 94 Q89 82 98 94 M122 94 Q131 82 140 94" fill="none" stroke="var(--ink-line)" stroke-width="3.2" stroke-linecap="round"/>
          </g>

          <!-- Eyes: SLEEP -->
          <g data-eyes-group="sleep">
            <path d="M80 92 Q89 98 98 92 M122 92 Q131 98 140 92" fill="none" stroke="var(--ink-line)" stroke-width="2.8" stroke-linecap="round"/>
          </g>

          <!-- Eyes: BLANK (freezing) -->
          <g data-eyes-group="blank">
            <circle cx="89" cy="91" r="7.5" fill="#ffffff" stroke="var(--ink-line)" stroke-width="2.4"/>
            <circle cx="131" cy="91" r="7.5" fill="#ffffff" stroke="var(--ink-line)" stroke-width="2.4"/>
          </g>

          <!-- Eyes: PANIC (error) -->
          <g data-eyes-group="panic">
            <circle cx="89" cy="91" r="9.5" fill="#ffffff" stroke="var(--ink-line)" stroke-width="2.2"/>
            <circle cx="131" cy="91" r="9.5" fill="#ffffff" stroke="var(--ink-line)" stroke-width="2.2"/>
            <circle cx="89" cy="91" r="2.6" fill="#182240"/>
            <circle cx="131" cy="91" r="2.6" fill="#182240"/>
            <path d="M80 79 L97 82 M140 79 L123 82" stroke="var(--ink-line)" stroke-width="2.2" stroke-linecap="round"/>
          </g>

          <!-- Eyes: STAR (celebrate) -->
          <g data-eyes-group="star">
            <ellipse cx="89" cy="91" rx="9" ry="10.5" fill="#1d2f6b" stroke="var(--ink-line)" stroke-width="2"/>
            <ellipse cx="131" cy="91" rx="9" ry="10.5" fill="#1d2f6b" stroke="var(--ink-line)" stroke-width="2"/>
            <path d="M89 83 L91.2 88.8 L97 91 L91.2 93.2 L89 99 L86.8 93.2 L81 91 L86.8 88.8 Z" fill="#ffe169"/>
            <path d="M131 83 L133.2 88.8 L139 91 L133.2 93.2 L131 99 L128.8 93.2 L123 91 L128.8 88.8 Z" fill="#ffe169"/>
          </g>

          <!-- Mouths -->
          <path data-mouth-group="smile" d="M104 107 Q110 112 116 107" fill="none" stroke="#8a4b4f" stroke-width="2.2" stroke-linecap="round"/>
          <path data-mouth-group="open" d="M103 106 Q110 118 117 106 Z" fill="#e56b84" stroke="#8a4b4f" stroke-width="1.8" stroke-linejoin="round"/>
          <path data-mouth-group="small" d="M107 108 Q110 110 113 108" fill="none" stroke="#8a4b4f" stroke-width="2" stroke-linecap="round"/>
          <circle data-mouth-group="o" cx="110" cy="109" r="3" fill="#e56b84" stroke="#8a4b4f" stroke-width="1.6"/>
          <path data-mouth-group="panic" d="M102 110 Q106 105 110 110 Q114 105 118 110" fill="none" stroke="#8a4b4f" stroke-width="2.2" stroke-linecap="round"/>
          <path data-mouth-group="sleep" d="M107 108 Q110 109.5 113 108" fill="none" stroke="#8a4b4f" stroke-width="1.8" stroke-linecap="round"/>

          <!-- Front hair / layered bangs -->
          <path d="M58 92 C54 62 72 34 110 34 C148 34 166 62 162 92 L152 84 C150 68 144 62 138 78 L131 62 C126 76 118 82 114 66 L106 82 C100 66 94 74 88 62 L81 80 C76 66 68 74 66 86 Z" fill="url(#vp-hair)" stroke="var(--ink-line)" stroke-width="2.4" stroke-linejoin="round"/>
          <!-- Side locks -->
          <path d="M62 84 C58 104 60 122 68 134 C66 118 68 104 72 90 Z" fill="url(#vp-hair)" stroke="var(--ink-line)" stroke-width="2" stroke-linejoin="round"/>
          <path d="M158 84 C162 104 160 122 152 134 C154 118 152 104 148 90 Z" fill="url(#vp-hair)" stroke="var(--ink-line)" stroke-width="2" stroke-linejoin="round"/>
          <!-- Glossy hair highlight band -->
          <path d="M76 58 Q96 47 110 50 Q124 47 144 58" fill="none" stroke="#a6e2ff" stroke-width="4" stroke-linecap="round" opacity="0.65"/>

          <!-- HEADGEAR: Classic Maid headband -->
          <g data-skin-only="maid">
            <path d="M68 54 Q76 34 88 44 Q98 28 110 38 Q122 28 132 44 Q144 34 152 54 Q110 39 68 54 Z" fill="var(--lace)" stroke="var(--ink-line)" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M72 52 Q110 39 148 52" fill="none" stroke="var(--ribbon)" stroke-width="2.4" stroke-linecap="round"/>
          </g>

          <!-- HEADGEAR: Gothic Lolita lace headdress + crimson roses + tiny bat wings -->
          <g data-skin-only="gothic">
            <!-- Tiny bat wings on headdress -->
            <path d="M72 48 L50 32 L58 46 L48 52 L70 54 Z M148 48 L170 32 L162 46 L172 52 L150 54 Z" fill="#171022" stroke="var(--ink-line)" stroke-width="2" stroke-linejoin="round"/>
            <!-- Black lace ruffled band -->
            <path d="M66 55 Q74 34 87 43 Q98 27 110 37 Q122 27 133 43 Q146 34 154 55 Q110 40 66 55 Z" fill="#1b1226" stroke="var(--ink-line)" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M70 52 Q110 39 150 52" fill="none" stroke="var(--lace)" stroke-width="1.8" stroke-dasharray="3 2.5"/>
            <!-- Crimson roses -->
            <circle cx="80" cy="46" r="5.5" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1.6"/>
            <circle cx="140" cy="46" r="5.5" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1.6"/>
            <!-- Silver mini cross -->
            <path d="M110 29 V41 M105 34 H115" stroke="var(--trim)" stroke-width="2.3" stroke-linecap="round"/>
          </g>

          <!-- Headphones (visible during music state) -->
          <g data-prop-group="music">
            <path d="M63 82 C60 32 160 32 157 82" fill="none" stroke="#222a44" stroke-width="5" stroke-linecap="round"/>
            <rect x="55" y="78" width="13" height="24" rx="6" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="2"/>
            <rect x="152" y="78" width="13" height="24" rx="6" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="2"/>
          </g>

          <!-- Springy ahoge -->
          <g data-bone="ahoge">
            <path d="M110 36 C108 18 124 8 134 18 C124 18 118 24 115 36 Z" fill="#4e73d6" stroke="var(--ink-line)" stroke-width="2" stroke-linejoin="round"/>
          </g>
        </g>
      </g>
    </g>

    <!-- CONTEXTUAL PROPS -->
    <g data-prop-group="typing">
      <rect x="58" y="160" width="104" height="22" rx="6" fill="var(--prop-1)" stroke="var(--ink-line)" stroke-width="2.2"/>
      <path d="M66 167 H154 M66 173 H154" stroke="var(--prop-2)" stroke-width="2.4" stroke-dasharray="6 4"/>
      <rect class="vp-pulse" x="96" y="165" width="12" height="4" rx="1" fill="var(--prop-glow)"/>
    </g>

    <g data-prop-group="coffee">
      <rect x="97" y="138" width="26" height="24" rx="5" fill="var(--prop-1)" stroke="var(--ink-line)" stroke-width="2"/>
      <path d="M123 144 C131 144 131 156 123 156" fill="none" stroke="var(--ink-line)" stroke-width="2.2"/>
      <circle cx="110" cy="150" r="4" fill="var(--prop-2)" opacity="0.8"/>
      <path class="vp-steam" d="M104 132 C101 124 107 120 104 114 M114 132 C111 124 117 120 114 114" fill="none" stroke="var(--lace)" stroke-width="2.2" stroke-linecap="round"/>
    </g>

    <g data-prop-group="reading">
      <path d="M74 152 Q92 144 110 152 Q128 144 146 152 L144 178 Q128 170 110 178 Q92 170 76 178 Z" fill="var(--prop-2)" stroke="var(--ink-line)" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M78 153 Q94 147 110 154 L110 175 Q94 168 80 174 Z M142 153 Q126 147 110 154 L110 175 Q126 168 140 174 Z" fill="#fffdf6" stroke="var(--ink-line)" stroke-width="1.3"/>
      <path d="M84 159 H104 M84 165 H102 M116 159 H136 M116 165 H132" stroke="#8a96b8" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <g data-prop-group="music">
      <text class="vp-float" x="34" y="54" font-size="22" font-weight="700" fill="var(--ribbon)">♪</text>
      <text class="vp-float-b" x="172" y="42" font-size="20" font-weight="700" fill="var(--prop-glow)">♫</text>
    </g>

    <g data-prop-group="playing">
      <g class="vp-float">
        <circle cx="176" cy="112" r="14" fill="url(#vp-orb)" stroke="var(--ink-line)" stroke-width="2"/>
        <circle cx="171" cy="107" r="3.4" fill="#ffffff" opacity="0.85"/>
      </g>
    </g>

    <g data-prop-group="thinking">
      <circle class="vp-pulse" cx="164" cy="56" r="4" fill="#ffffff" stroke="var(--ink-line)" stroke-width="1.6"/>
      <circle class="vp-float" cx="176" cy="42" r="6" fill="#ffffff" stroke="var(--ink-line)" stroke-width="1.6"/>
      <text class="vp-float-b" x="180" y="30" font-size="22" font-weight="800" fill="var(--ribbon)">?</text>
    </g>

    <g data-prop-group="freezing">
      <g class="vp-spin" style="transform-origin:174px 48px">
        <circle cx="174" cy="48" r="14" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="5"/>
        <path d="M174 34 A14 14 0 0 1 188 48" fill="none" stroke="var(--prop-glow)" stroke-width="5" stroke-linecap="round"/>
      </g>
    </g>

    <g data-prop-group="waiting">
      <text class="vp-float" x="166" y="54" font-size="28" font-weight="800" fill="var(--ribbon)" stroke="var(--ink-line)" stroke-width="1">?</text>
    </g>

    <g data-prop-group="celebrate">
      <path class="vp-pulse" d="M40 46 L43 55 L52 58 L43 61 L40 70 L37 61 L28 58 L37 55 Z" fill="#ffe169"/>
      <path class="vp-float" d="M178 40 L181 48 L189 51 L181 54 L178 62 L175 54 L167 51 L175 48 Z" fill="#ffe169"/>
      <path class="vp-float-b" d="M168 94 L170 99 L175 101 L170 103 L168 108 L166 103 L161 101 L166 99 Z" fill="#7be0ff"/>
    </g>

    <g data-prop-group="error">
      <text class="vp-pulse" x="166" y="52" font-size="30" font-weight="900" fill="#ff5470" stroke="var(--ink-line)" stroke-width="1">!</text>
      <path class="vp-float" d="M46 66 C42 74 42 78 46 80 C50 78 50 74 46 66 Z" fill="#7fdcff" stroke="var(--ink-line)" stroke-width="1.3"/>
    </g>

    <g data-prop-group="sleeping">
      <circle class="vp-pulse" cx="122" cy="112" r="7" fill="#d6f0ff" opacity="0.72" stroke="var(--ink-line)" stroke-width="1.3"/>
      <text class="vp-float" x="158" y="64" font-size="20" font-weight="800" fill="#a6c8ff">z</text>
      <text class="vp-float-b" x="172" y="44" font-size="25" font-weight="800" fill="#7eb6ff">Z</text>
    </g>

    <g data-prop-group="waving">
      <path class="vp-float" d="M174 52 C174 46 166 44 166 51 C166 56 174 62 174 62 C174 62 182 56 182 51 C182 44 174 46 174 52 Z" fill="#ff6b93" stroke="var(--ink-line)" stroke-width="1.3"/>
    </g>
  </g>
</svg>`;
}

function rigFmt(n) {
  return Math.round(n * 100) / 100;
}

export class PetRig {
  constructor(container, { skin = 'maid' } = {}) {
    this.container = container;
    container.innerHTML = buildRigMarkup();
    this.svg = container.querySelector('svg');
    this.rootBone = this.svg.querySelector('[data-bone="root"]');
    this.pupils = this.svg.querySelector('[data-bone="pupils"]');
    this.shadow = this.svg.querySelector('[data-part="shadow"]');
    this.bones = {};
    for (const name of RIG_BONE_NAMES) {
      this.bones[name] = this.svg.querySelector(`[data-bone="${name}"]`);
    }
    this.current = rigPoseBase();
    this.time = 0;
    this.lastEyes = '';
    this.lastMouth = '';
    this.lastProp = '';
    this.lastFacing = 0;
    this.setSkin(skin);
    this.snap('idle');
  }

  setSkin(skinId) {
    const id = normalizeSkin(skinId);
    const skin = SKINS[id];
    this.skin = id;
    this.svg.dataset.skin = id;
    for (const [key, value] of Object.entries(skin.palette)) {
      this.svg.style.setProperty(key, value);
    }
  }

  applyPose(pose, facing = 1) {
    const f = facing === -1 ? -1 : 1;
    if (f !== this.lastFacing) {
      this.lastFacing = f;
      const [rx, ry] = BONE_PIVOTS.root;
      this.rootBone.setAttribute('transform', f === -1 ? `translate(${rx * 2} 0) scale(-1 1)` : '');
      // Keep SVG text props readable when flipped horizontally
      this.svg.dataset.facing = String(f);
    }
    for (const name of RIG_BONE_NAMES) {
      const el = this.bones[name];
      if (!el) continue;
      const p = pose.bones[name];
      const [px, py] = BONE_PIVOTS[name];
      const scaled = p.sx !== 1 || p.sy !== 1;
      const tx = rigFmt(p.x), ty = rigFmt(p.y), r = rigFmt(p.r);
      const tf = scaled
        ? `translate(${tx} ${ty}) rotate(${r} ${px} ${py}) translate(${px} ${py}) scale(${rigFmt(p.sx)} ${rigFmt(p.sy)}) translate(${-px} ${-py})`
        : `translate(${tx} ${ty}) rotate(${r} ${px} ${py})`;
      el.setAttribute('transform', tf);
    }
    if (this.pupils) {
      this.pupils.setAttribute('transform', `translate(${rigFmt(pose.pupilX)} ${rigFmt(pose.pupilY)})`);
    }
    if (this.shadow) {
      this.shadow.setAttribute('rx', String(rigFmt(46 * pose.shadowScale)));
      this.shadow.setAttribute('opacity', String(rigFmt(0.28 * pose.shadowScale)));
    }
    if (pose.eyes !== this.lastEyes) {
      this.lastEyes = pose.eyes;
      this.svg.dataset.eyes = pose.eyes;
    }
    if (pose.mouth !== this.lastMouth) {
      this.lastMouth = pose.mouth;
      this.svg.dataset.mouth = pose.mouth;
    }
    if (pose.prop !== this.lastProp) {
      this.lastProp = pose.prop;
      this.svg.dataset.prop = pose.prop;
    }
  }

  snap(state, ctx = {}) {
    const target = evaluatePose(state, this.time, ctx);
    for (const name of RIG_BONE_NAMES) {
      Object.assign(this.current[name], target.bones[name]);
    }
    this.applyPose(target, ctx.facing);
  }

  step(state, dt, ctx = {}) {
    const safeDt = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
    this.time += safeDt;
    const target = evaluatePose(state, this.time, ctx);
    const alpha = 1 - Math.exp(-12 * safeDt);
    for (const name of RIG_BONE_NAMES) {
      const cur = this.current[name];
      const tgt = target.bones[name];
      cur.x += (tgt.x - cur.x) * alpha;
      cur.y += (tgt.y - cur.y) * alpha;
      cur.r += (tgt.r - cur.r) * alpha;
      cur.sx += (tgt.sx - cur.sx) * alpha;
      cur.sy += (tgt.sy - cur.sy) * alpha;
    }
    this.applyPose({ ...target, bones: this.current }, ctx.facing);
  }
}

export { RIG_BONE_NAMES, RIG_PROP_NAMES };
