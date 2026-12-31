import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { cleanPreferences, PetStateMachine, STATES, AUTONOMOUS_STATES, DEFAULTS } from '../src/state.js';
import { SKIN_IDS, SKINS, normalizeSkin } from '../src/skins.js';
import { evaluatePose, RIG_BONE_NAMES } from '../src/rig.js';
import { MESSAGES } from '../src/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Preferences: defaults, invalid skin fallback, legacy v1 compatibility
assert.deepEqual(cleanPreferences(null), DEFAULTS);
assert.equal(cleanPreferences({ skin: 'gothic', autonomy: false }).skin, 'gothic');
assert.equal(cleanPreferences({ skin: 'gothic', autonomy: false }).autonomy, false);
assert.equal(cleanPreferences({ skin: 'invalid' }).skin, 'maid');
assert.equal(normalizeSkin('nope'), 'maid');
const legacy = cleanPreferences({ scale: 1.2, hidden: false, motion: true, scope: 'current', sleepAfterMs: 30000, x: 100, y: 200 });
assert.equal(legacy.skin, 'maid');
assert.equal(legacy.autonomy, true);
assert.equal(cleanPreferences({ scale: 0.5 }).scale, 0.5);
assert.equal(cleanPreferences({ scale: 2.0 }).scale, 2.0);
assert.equal(cleanPreferences({ scale: 0.1 }).scale, 0.5);
assert.equal(cleanPreferences({ scale: 5.0 }).scale, 2.0);

// 2. Skins + i18n completeness across en, ru, zh
assert.deepEqual([...SKIN_IDS], ['maid', 'gothic', 'webp']);
for (const id of SKIN_IDS) {
  assert.ok(SKINS[id].swatches.length === 3);
  for (const lang of ['en', 'ru', 'zh']) {
    assert.ok(MESSAGES[lang][SKINS[id].labelKey], `missing ${lang}.${SKINS[id].labelKey}`);
  }
}
for (const st of STATES) {
  for (const lang of ['en', 'ru', 'zh']) {
    assert.ok(MESSAGES[lang][`state.${st}`], `missing ${lang}.state.${st}`);
  }
}

// 3. State machine: DSH priority + autonomous cycling + finishWalk + triggerActivity
let rngSeed = 1;
const detRng = () => { rngSeed = (rngSeed * 1103515245 + 12345) & 0x7fffffff; return rngSeed / 0x80000000; };
const sm = new PetStateMachine(0, 120000, detRng, true);
assert.equal(sm.view(0).state, 'freezing'); // unavailable
sm.update({ available: true, running: true, pending: false }, 100);
assert.equal(sm.view(200).state, 'typing');
sm.update({ available: true, running: true, pending: true }, 300);
assert.equal(sm.view(350).state, 'waiting');
sm.update({ available: true, running: false, pending: false }, 1000);
assert.equal(sm.view(1000).state, 'idle');
const seenAuto = new Set();
let t = 1000;
for (let i = 0; i < 40; i++) {
  t += 12000;
  if (t - 1000 >= 120000) { sm.idleSince = t; }
  const st = sm.view(t).state;
  if (AUTONOMOUS_STATES.includes(st)) seenAuto.add(st);
}
assert.ok(seenAuto.size >= 3, `expected varied autonomous states, got ${[...seenAuto]}`);

sm.triggerActivity(t + 100, 'walking');
assert.equal(sm.view(t + 100).state, 'walking');
sm.finishWalk(t + 500);
assert.equal(sm.view(t + 500).state, 'idle');

const sleeping = new PetStateMachine(0, 30000, () => 0.2, true);
sleeping.update({ available: true, running: false, pending: false }, 0);
assert.equal(sleeping.view(35000).state, 'sleeping');
sleeping.triggerActivity(36000, 'reading');
assert.equal(sleeping.view(36000).state, 'reading');

const passive = new PetStateMachine(0, 120000, () => 0.2, false);
passive.update({ available: true, running: false, pending: false }, 0);
for (let ms = 0; ms < 100000; ms += 10000) {
  assert.equal(passive.view(ms).state, 'idle');
}
passive.pet(1000);
assert.equal(passive.view(1200).state, 'petting');
assert.equal(passive.view(4000).state, 'idle');

// 4. Pose solver: finite transforms for every state + dragging + walking stride
for (const st of STATES) {
  for (const opts of [{}, { dragging: true }, { facing: -1, gazeX: 0.7, gazeY: -0.4 }]) {
    const pose = evaluatePose(st, 1.25, opts);
    assert.ok(Number.isFinite(pose.shadowScale));
    for (const bone of RIG_BONE_NAMES) {
      const b = pose.bones[bone];
      for (const k of ['x', 'y', 'r', 'sx', 'sy']) {
        assert.ok(Number.isFinite(b[k]), `${st}.${bone}.${k} not finite`);
      }
    }
  }
}
const w1 = evaluatePose('walking', 0, { walkPhase: Math.PI / 2 });
const w2 = evaluatePose('walking', 0, { walkPhase: -Math.PI / 2 });
const wLift = evaluatePose('walking', 0, { walkPhase: 0 });
assert.ok(w1.bones.legL.r > 10 && w1.bones.legR.r < -10, 'walking stride must alternate legs');
assert.ok(Math.sign(w1.bones.legL.r) === -Math.sign(w2.bones.legL.r), 'walking stride must reverse');
assert.ok(wLift.bones.legL.y < -3 && wLift.bones.legR.y === 0, 'swinging foot must lift while planted foot stays grounded');

// 5. Built lib/client.js loads cleanly in Node (preview mode + DSH plugin mode)
const code = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
let captured = null;
const sandbox = { window: { __ModuleLoader__: { load: mod => { captured = mod; } } } };
vm.runInNewContext(code, sandbox, { filename: 'lib/client.js' });
assert.equal(captured?.id, 'dsh-plugin-vpet');

const previewExports = captured.factory(null);
assert.equal(previewExports.STATES.length, 16);
const patPose = evaluatePose('petting', 0.2);
assert.equal(patPose.eyes, 'happy');
assert.equal(patPose.prop, 'petting');
assert.deepEqual([...previewExports.SKIN_IDS], ['maid', 'gothic', 'webp']);
assert.equal(typeof previewExports.PetRig, 'function');
assert.equal(typeof previewExports.VPetWidget, 'function');
assert.equal(previewExports.RIG_ASSET_KEYS.length, 35);
for (const key of previewExports.RIG_ASSET_KEYS) {
  const uri = previewExports.RIG_ASSETS[key];
  assert.ok(typeof uri === 'string' && uri.startsWith('data:image/webp;base64,'), `invalid rig asset: ${key}`);
}
for (const name of ['idle', 'typing', 'thinking', 'freezing', 'coffee', 'waiting', 'celebrate', 'error', 'sleeping', 'waving']) {
  const uri = previewExports.SPRITE_ASSETS[name];
  assert.ok(typeof uri === 'string' && uri.startsWith('data:image/webp;base64,'), `invalid sprite asset: ${name}`);
}
for (const hex of previewExports.SKINS.gothic.swatches) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  assert.ok(r - Math.max(g, b) < 20, `gothic swatch should have zero red: ${hex}`);
}

const mockReact = { createElement: () => null, useRef: () => ({}), useEffect: () => {}, Component: class {} };
const plugin = captured.factory(() => mockReact);
assert.equal(typeof plugin.apply, 'function');
assert.ok(Array.isArray(plugin.inject));

console.log(`All checks passed (${STATES.length} states, ${SKIN_IDS.length} skins, ${(Buffer.byteLength(code) / 1024).toFixed(1)} KiB bundle).`);
