import { normalizeSkin } from './skins.js';

/** Live2D-style 2D cutout skeletal puppet using full-head transparent WebP layers. */
export const RIG_ASSET_KEYS = Object.freeze([
  'maid/head', 'maid/head_happy', 'maid/head_sleep', 'maid/head_star', 'maid/head_panic', 'maid/head_blank',
  'maid/back_hair', 'maid/torso', 'maid/tail', 'maid/arm_l', 'maid/arm_r', 'maid/leg_l', 'maid/leg_r',
  'gothic/head', 'gothic/head_happy', 'gothic/head_sleep', 'gothic/head_star', 'gothic/head_panic', 'gothic/head_blank',
  'gothic/back_hair', 'gothic/torso', 'gothic/tail', 'gothic/arm_l', 'gothic/arm_r', 'gothic/leg_l', 'gothic/leg_r',
  'gothic/headphones', 'gothic/coffee',
  'props/keyboard', 'props/coffee', 'props/book', 'props/headphones', 'props/orb',
]);

export const BONE_PIVOTS = Object.freeze({
  root: Object.freeze([110, 222]),
  hips: Object.freeze([110, 174]),
  backHair: Object.freeze([110, 74]),
  tail: Object.freeze([128, 174]),
  legL: Object.freeze([96, 172]),
  legR: Object.freeze([124, 172]),
  torso: Object.freeze([110, 158]),
  armL: Object.freeze([84, 120]),
  armR: Object.freeze([136, 120]),
  head: Object.freeze([110, 118]),
});

const RIG_BONE_NAMES = Object.freeze([
  'hips', 'backHair', 'tail', 'legL', 'legR', 'torso', 'armL', 'armR', 'head',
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
    armR: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
    head: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },
  };
}

/** Pure pose solver: computes target bone transforms, expression key, and prop for any state. */
export function evaluatePose(state, t = 0, ctx = {}) {
  const b = rigPoseBase();
  const dragging = ctx.dragging === true;
  const walkPhase = Number.isFinite(ctx.walkPhase) ? ctx.walkPhase : t * 7.2;
  const gazeX = Number.isFinite(ctx.gazeX) ? Math.max(-1, Math.min(1, ctx.gazeX)) : 0;
  const gazeY = Number.isFinite(ctx.gazeY) ? Math.max(-1, Math.min(1, ctx.gazeY)) : 0;
  const facing = ctx.facing === -1 ? -1 : 1;

  let eyes = 'normal';
  let prop = '';
  let shadowScale = 1;

  // Natural idle blink every ~4.6s
  const blink = (t % 4.6) > 4.44;
  const breath = Math.sin(t * 2.1);

  // Subtle alive baseline motion
  b.hips.y = breath * 1.5;
  b.torso.r = Math.sin(t * 1.15) * 1.0;
  b.head.r = Math.sin(t * 1.05 + 0.6) * 1.8 + gazeX * facing * 3.8;
  b.head.y = breath * -0.8 + gazeY * 1.2;
  b.tail.r = Math.sin(t * 2.6) * 10;
  b.backHair.r = Math.sin(t * 1.55 - 0.5) * 2.2;
  b.armL.r = 4 + breath * 2;
  b.armR.r = -4 - breath * 2;

  if (dragging) {
    const kick = Math.sin(t * 11);
    b.hips.y = -11 + Math.sin(t * 5) * 2;
    b.torso.r = Math.sin(t * 4.5) * 3.6;
    b.head.r = -b.torso.r * 0.6;
    b.armL.r = 36 + Math.sin(t * 8) * 9;
    b.armR.r = -36 - Math.sin(t * 8) * 9;
    b.legL.r = 14 + kick * 16;
    b.legR.r = -14 - kick * 16;
    b.tail.r = Math.sin(t * 9) * 16;
    b.backHair.r = Math.sin(t * 5 - 0.7) * 5;
    eyes = 'happy';
    shadowScale = 0.68;
  } else if (state === 'walking') {
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const hop = Math.abs(s);
    b.hips.y = -hop * 5.2;
    b.torso.r = 3.2 + s * 2.0;
    b.head.r = -1.5 + c * 2.4;
    b.head.y = -hop * 1.1;
    b.legL.r = s * 22;
    b.legR.r = -s * 22;
    b.armL.r = -s * 20 + 5;
    b.armR.r = s * 20 - 5;
    b.tail.r = Math.sin(walkPhase - 0.8) * 15;
    b.backHair.r = -3.8 + s * 3.0;
    shadowScale = 1 - hop * 0.12;
    eyes = blink ? 'sleep' : 'normal';
  } else if (state === 'typing') {
    const tap = Math.sin(t * 16);
    b.hips.y = 2 + Math.sin(t * 8) * 0.7;
    b.torso.r = 2.2 + Math.sin(t * 4) * 0.8;
    b.head.r = Math.sin(t * 3.5) * 1.6;
    b.armL.r = -22 + tap * 6;
    b.armR.r = 22 - tap * 6;
    b.tail.r = Math.sin(t * 5) * 12;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'typing';
  } else if (state === 'thinking') {
    b.head.r = 7 + Math.sin(t * 1.4) * 1.6;
    b.torso.r = -1.4;
    b.armR.r = 52 + Math.sin(t * 2.2) * 3;
    b.armL.r = -8;
    b.tail.r = Math.sin(t * 1.7) * 6;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'thinking';
  } else if (state === 'freezing') {
    const glitch = Math.sin(t * 43) > 0.92 ? (Math.sin(t * 97) * 2.4) : 0;
    b.hips.x = glitch;
    b.hips.y = 0;
    b.torso.r = 0;
    b.head.r = glitch * 0.8;
    b.armL.r = 0;
    b.armR.r = 0;
    b.tail.r = 0;
    b.backHair.r = 0;
    eyes = 'blank';
    prop = 'freezing';
  } else if (state === 'waiting') {
    b.hips.y = Math.sin(t * 2.4) * 1.5;
    b.head.r = Math.sin(t * 1.8) * 4.2;
    b.armL.r = -18;
    b.armR.r = 18;
    b.tail.r = Math.sin(t * 3.2) * 10;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'waiting';
  } else if (state === 'celebrate') {
    const jump = Math.abs(Math.sin(t * 5.8));
    b.hips.y = -jump * 14;
    b.torso.r = Math.sin(t * 5.8) * 3.4;
    b.head.r = Math.sin(t * 5.8) * -3.2;
    b.armL.r = 86 + Math.sin(t * 11.6) * 14;
    b.armR.r = -86 - Math.sin(t * 11.6) * 14;
    b.legL.r = jump * 12;
    b.legR.r = -jump * 12;
    b.tail.r = Math.sin(t * 10) * 18;
    shadowScale = 1 - jump * 0.28;
    eyes = 'star';
    prop = 'celebrate';
  } else if (state === 'error') {
    const shake = Math.sin(t * 38) * 2.0;
    b.hips.x = shake;
    b.hips.y = 2;
    b.torso.r = shake * 0.8;
    b.head.r = -shake * 0.5;
    b.armL.r = 34 + shake * 2;
    b.armR.r = -34 + shake * 2;
    b.tail.r = shake * 4;
    eyes = 'panic';
    prop = 'error';
  } else if (state === 'sleeping') {
    const zBreath = Math.sin(t * 1.15);
    b.hips.y = 14 + zBreath * 1.2;
    b.torso.r = 2.2 + zBreath * 1.0;
    b.head.r = 7 + zBreath * 1.6;
    b.head.y = 2;
    b.legL.r = 36;
    b.legL.y = -3;
    b.legR.r = -36;
    b.legR.y = -3;
    b.armL.r = -8;
    b.armR.r = 8;
    b.tail.r = Math.sin(t * 0.9) * 5;
    shadowScale = 1.12;
    eyes = 'sleep';
    prop = 'sleeping';
  } else if (state === 'waving') {
    const wave = Math.sin(t * 9.5);
    b.hips.y = Math.abs(Math.sin(t * 4.5)) * -3.0;
    b.head.r = -4 + Math.sin(t * 3.5) * 2.2;
    b.armR.r = -88 + wave * 18;
    b.armL.r = 8;
    b.tail.r = Math.sin(t * 6.5) * 15;
    eyes = 'happy';
    prop = 'waving';
  } else if (state === 'coffee') {
    const sip = Math.sin(t * 1.6);
    const lift = Math.max(0, sip) * 8;
    b.hips.y = breath * 1.2;
    b.head.r = Math.sin(t * 1.2) * 2.2 - lift * 0.2;
    b.armL.r = -26 - lift * 0.5;
    b.armR.r = 26 + lift * 0.5;
    b.tail.r = Math.sin(t * 2.1) * 9;
    eyes = sip > 0.35 ? 'happy' : (blink ? 'sleep' : 'normal');
    prop = 'coffee';
  } else if (state === 'reading') {
    const page = Math.sin(t * 1.3);
    b.hips.y = 2.5 + breath * 1.0;
    b.torso.r = 1.4;
    b.head.r = 2.8 + page * 2.4;
    b.head.y = 1.5;
    b.armL.r = -22;
    b.armR.r = 22;
    b.tail.r = Math.sin(t * 1.4) * 6;
    eyes = blink ? 'sleep' : 'normal';
    prop = 'reading';
  } else if (state === 'music') {
    const beat = Math.sin(t * 5.2);
    const bob = Math.abs(beat);
    b.hips.y = -bob * 4.2;
    b.torso.r = beat * 4.5;
    b.head.r = -beat * 5.5;
    b.armL.r = 10 + beat * 14;
    b.armR.r = -10 + beat * 14;
    b.tail.r = Math.sin(t * 5.2 - 0.6) * 14;
    b.backHair.r = beat * 3.2;
    shadowScale = 1 - bob * 0.08;
    eyes = 'happy';
    prop = 'music';
  } else if (state === 'stretching') {
    const reach = Math.sin(t * 1.9) * 0.5 + 0.5;
    b.hips.y = -reach * 4;
    b.torso.sy = 1 + reach * 0.03;
    b.torso.r = Math.sin(t * 1.9) * 2.0;
    b.head.r = -2.8 - reach * 2.2;
    b.armL.r = 92 + reach * 16;
    b.armR.r = -92 - reach * 16;
    b.tail.r = -10 + reach * 16;
    eyes = 'happy';
  } else if (state === 'playing') {
    const juggle = Math.sin(t * 4.8);
    b.hips.y = Math.abs(juggle) * -3;
    b.torso.r = juggle * 2.8;
    b.head.r = -juggle * 3.8;
    b.armL.r = Math.max(0, juggle) * 40;
    b.armR.r = -Math.max(0, -juggle) * 40;
    b.tail.r = Math.sin(t * 6.2) * 14;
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
        <image data-part="back_hair" x="44" y="54" width="132" height="142" preserveAspectRatio="xMidYMid meet"/>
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
        <g data-bone="armL">
          <image data-part="arm_l" x="50" y="114" width="38" height="48" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <g data-bone="armR">
          <image data-part="arm_r" x="132" y="114" width="38" height="48" preserveAspectRatio="xMidYMid meet"/>
        </g>
        <image data-part="torso" x="58" y="108" width="104" height="96" preserveAspectRatio="xMidYMid meet"/>
        <g data-bone="head">
          <image data-part="head" x="40" y="16" width="140" height="122" preserveAspectRatio="xMidYMid meet"/>
          <image data-prop-group="music" data-part="headphones" x="48" y="28" width="124" height="102" preserveAspectRatio="xMidYMid meet"/>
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
      <text class="vp-float" x="26" y="54" font-size="22" font-weight="800" fill="var(--emote-a, #7ec8ff)">♪</text>
      <text class="vp-float-b" x="176" y="42" font-size="20" font-weight="800" fill="var(--emote-b, #a6d4ff)">♫</text>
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
      <circle class="vp-pulse" cx="122" cy="108" r="7" fill="#dce4f2" opacity="0.72" stroke="#1a1c26" stroke-width="1.3"/>
      <text class="vp-float" x="158" y="60" font-size="20" font-weight="800" fill="var(--emote-a, #a6c8ff)">z</text>
      <text class="vp-float-b" x="172" y="40" font-size="25" font-weight="800" fill="var(--emote-a, #7eb6ff)">Z</text>
    </g>
    <g data-prop-group="waving">
      <path class="vp-float" d="M176 50 C176 44 168 42 168 49 C168 54 176 60 176 60 C176 60 184 54 184 49 C184 42 176 44 176 50 Z" fill="var(--emote-heart, #ff6b93)" stroke="var(--emote-heart-stroke, #12141c)" stroke-width="1.6"/>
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
    this.setImage('arm_l', `${id}/arm_l`);
    this.setImage('arm_r', `${id}/arm_r`);
    this.setImage('leg_l', `${id}/leg_l`);
    this.setImage('leg_r', `${id}/leg_r`);
    this.setImage('headphones', id === 'gothic' ? 'gothic/headphones' : 'props/headphones');
    this.setImage('coffee', id === 'gothic' ? 'gothic/coffee' : 'props/coffee');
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
