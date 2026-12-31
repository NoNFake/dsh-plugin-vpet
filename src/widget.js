import { PetStateMachine, cleanPreferences, clampPosition, STORAGE_KEY } from './state.js';
import { SKIN_IDS, SKINS } from './skins.js';
import { PetRig } from './rig.js';
import { normalizeLanguage, translate } from './i18n.js';
import { bubbleLayout } from './bubble-layout.js';

const SPRITE_FALLBACK = Object.freeze({
  walking: 'idle',
  reading: 'thinking',
  music: 'waving',
  stretching: 'idle',
  playing: 'celebrate',
  petting: 'waving',
});

/** Framework-independent Shadow DOM widget driving the articulated SVG PetRig or classic WebP sprites. */
export class VPetWidget {
  constructor(host, { assets, sprites, css, storage, language = 'en', now = () => Date.now(), onView = () => {}, onScopeChange = () => {} } = {}) {
    this.host = host;
    this.assets = assets;
    this.sprites = sprites || {};
    this.language = normalizeLanguage(language);
    this.originalLang = host.getAttribute('lang');
    this.now = now;
    this.onView = onView;
    this.onScopeChange = onScopeChange;
    this.cleanups = [];
    this.disposed = false;
    this.storage = storage;
    if (storage === undefined) { try { this.storage = window.localStorage; } catch { this.storage = null; } }
    let saved;
    try { saved = JSON.parse(this.storage?.getItem(STORAGE_KEY) || 'null'); } catch { /* ignore */ }
    this.preferences = cleanPreferences(saved);
    this.machine = new PetStateMachine(now(), this.preferences.sleepAfterMs, Math.random, this.preferences.autonomy);
    this.facing = 1;
    this.walkPhase = 0;
    this.walkTarget = null;
    this.pointer = null;
    this.velX = 0;
    this.velY = 0;
    this.prevPos = null;
    this.headRub = 0;
    this.headRubAt = 0;
    this.headRubLast = null;
    this.lastPetAt = 0;
    this.rafId = 0;
    this.lastFrameAt = 0;
    this.currentView = this.machine.view(now());
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;

    this.root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    this.root.replaceChildren();
    const sheet = document.createElement('style');
    sheet.textContent = css;
    this.root.append(sheet);
    const skinButtons = SKIN_IDS.map(id => {
      const s = SKINS[id];
      const dots = s.swatches.map(c => `<span class="skin-swatch" style="background:${c}"></span>`).join('');
      return `<button class="skin-option" type="button" data-skin="${id}" aria-pressed="false"><span class="skin-swatches">${dots}</span><span class="skin-label" data-i18n="${s.labelKey}"></span></button>`;
    }).join('');
    const template = document.createElement('template');
    template.innerHTML = `
      <div class="pet" data-state="idle">
        <div class="bubble" aria-hidden="true"><span class="bubble-message"></span></div>
        <button type="button" class="pet-button" aria-label="Whale-Maid VPet" aria-keyshortcuts="Enter Space ArrowUp ArrowDown ArrowLeft ArrowRight">
          <span class="pet-art"></span>
          <img class="pet-sprite" alt="" draggable="false" hidden />
          <span class="working-badge" hidden></span>
        </button>
      </div>
      <section class="panel" role="dialog" data-i18n-aria="panel.aria" hidden>
        <div class="panel-head"><strong data-i18n="panel.title"></strong><button class="close" type="button" data-i18n-aria="panel.close">✕</button></div>
        <p class="subtitle" data-i18n="panel.subtitle1"></p>
        <div class="setting-block">
          <span class="setting-title" data-i18n="setting.skin"></span>
          <div class="skin-grid" role="group" data-i18n-aria="setting.skin">${skinButtons}</div>
        </div>
        <div class="setting"><label for="vpet-scope" data-i18n="setting.scope"></label><span class="select-control"><select id="vpet-scope"><option value="current" data-i18n="setting.scopeCurrent"></option><option value="global" data-i18n="setting.scopeGlobal"></option></select></span></div>
        <div class="setting"><label for="vpet-size"><span data-i18n="setting.size"></span> <output class="size-value"></output></label><input id="vpet-size" type="range" min="50" max="200" step="5" /></div>
        <div class="setting"><label for="vpet-autonomy" data-i18n="setting.autonomy"></label><input id="vpet-autonomy" type="checkbox" role="switch" /></div>
        <div class="setting"><label for="vpet-motion" data-i18n="setting.motion"></label><input id="vpet-motion" type="checkbox" role="switch" /></div>
        <div class="setting"><label for="vpet-sleep" data-i18n="setting.sleep"></label><span class="select-control"><select id="vpet-sleep"><option value="30000" data-i18n="setting.seconds30"></option><option value="120000" data-i18n="setting.minutes2"></option><option value="300000" data-i18n="setting.minutes5"></option></select></span></div>
        <div class="panel-actions"><button class="action reset" type="button" data-i18n="action.reset"></button><button class="action hide" type="button" data-i18n="action.hide"></button></div>
      </section>
      <button class="restore" type="button" hidden data-i18n-aria="action.restoreAria" data-i18n="action.restore"></button>`;
    this.root.append(template.content.cloneNode(true));
    this.pet = this.root.querySelector('.pet');
    this.button = this.root.querySelector('.pet-button');
    this.art = this.root.querySelector('.pet-art');
    this.spriteImg = this.root.querySelector('.pet-sprite');
    this.badge = this.root.querySelector('.working-badge');
    this.scope = this.root.querySelector('#vpet-scope');
    this.bubble = this.root.querySelector('.bubble');
    this.bubbleText = this.root.querySelector('.bubble-message');
    this.panel = this.root.querySelector('.panel');
    this.restore = this.root.querySelector('.restore');
    this.range = this.root.querySelector('#vpet-size');
    this.autonomyInput = this.root.querySelector('#vpet-autonomy');
    this.motion = this.root.querySelector('#vpet-motion');
    this.sleep = this.root.querySelector('#vpet-sleep');
    this.skinButtons = [...this.root.querySelectorAll('.skin-option')];
    this.rig = new PetRig(this.art, { assets: this.assets, skin: this.preferences.skin });

    this.listen(this.button, 'pointerdown', e => this.pointerDown(e));
    this.listen(this.button, 'pointermove', e => this.pointerMove(e));
    this.listen(this.button, 'pointerup', e => this.pointerEnd(e));
    this.listen(this.button, 'pointercancel', e => this.pointerEnd(e, true));
    this.listen(this.button, 'pointerleave', () => { this.headRub = 0; this.headRubLast = null; });
    this.listen(this.button, 'lostpointercapture', () => { this.drag = null; delete this.pet.dataset.dragging; });
    this.listen(this.button, 'click', e => {
      if (this.suppressClick) { this.suppressClick = false; return; }
      if (e.detail === 0) { this.openPanel(); return; }
      this.walkTarget = null;
      const rect = this.button.getBoundingClientRect();
      const isHead = (e.clientY - rect.top) / Math.max(1, rect.height) <= 0.56;
      if (isHead) {
        this.rig.impulse(0.02);
        this.machine.pet(this.now());
      } else {
        this.rig.impulse(0.04);
        this.machine.touch(this.now());
      }
      this.paint();
    });
    this.listen(this.button, 'dblclick', e => {
      e.preventDefault();
      this.walkTarget = null;
      this.rig.impulse(0.05);
      this.machine.triggerActivity(this.now());
      this.paint();
    });
    this.listen(this.button, 'contextmenu', e => { e.preventDefault(); this.openPanel(); });
    this.listen(this.button, 'keydown', e => {
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!directions[e.key]) return;
      e.preventDefault(); const [dx, dy] = directions[e.key]; const step = e.shiftKey ? 20 : 5;
      this.walkTarget = null;
      if (dx !== 0) this.facing = dx < 0 ? -1 : 1;
      this.preferences.x = this.position.x + dx * step;
      this.preferences.y = this.position.y + dy * step;
      this.reposition(); this.save();
    });
    for (const btn of this.skinButtons) {
      this.listen(btn, 'click', () => {
        const nextSkin = btn.dataset.skin;
        if (nextSkin === this.preferences.skin) return;
        this.preferences.skin = nextSkin;
        this.applyPreferences();
        this.save();
      });
    }
    this.listen(this.root.querySelector('.close'), 'click', () => this.closePanel());
    this.listen(this.root, 'keydown', e => {
      if (e.key !== 'Escape' || this.panel.hidden) return;
      e.preventDefault(); e.stopPropagation(); this.closePanel();
    });
    this.listen(document, 'pointerdown', e => {
      if (!this.panel.hidden && !e.composedPath().includes(host)) this.closePanel(false);
    });
    this.listen(window, 'pointermove', e => {
      if (e.pointerType === 'touch') return;
      this.pointer = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    this.listen(this.range, 'input', () => {
      this.preferences.scale = Number(this.range.value) / 100; this.applyPreferences(); this.save();
    });
    this.listen(this.scope, 'change', () => {
      const scope = this.scope.value === 'current' ? 'current' : 'global';
      if (scope === this.preferences.scope) return;
      this.preferences.scope = scope; this.save();
      this.onScopeChange(scope); this.paint();
    });
    this.listen(this.autonomyInput, 'change', () => {
      this.preferences.autonomy = this.autonomyInput.checked;
      this.machine.autonomy = this.preferences.autonomy;
      if (!this.preferences.autonomy) { this.walkTarget = null; this.machine.activity = undefined; }
      this.save(); this.paint();
    });
    this.listen(this.motion, 'change', () => {
      this.preferences.motion = this.motion.checked; this.applyPreferences(); this.save();
    });
    this.listen(this.sleep, 'change', () => {
      this.preferences.sleepAfterMs = Number(this.sleep.value);
      this.machine.sleepAfterMs = this.preferences.sleepAfterMs; this.save(); this.paint();
    });
    this.listen(this.root.querySelector('.reset'), 'click', () => {
      this.walkTarget = null;
      this.preferences.x = null; this.preferences.y = null; this.reposition(); this.save();
    });
    this.listen(this.root.querySelector('.hide'), 'click', () => {
      this.preferences.hidden = true; this.closePanel(false); this.applyPreferences(); this.save(); this.restore.focus();
    });
    this.listen(this.restore, 'click', () => {
      this.preferences.hidden = false; this.machine.touch(this.now()); this.applyPreferences(); this.save(); this.button.focus(); this.paint();
    });
    this.listen(window, 'resize', () => { this.walkTarget = null; this.reposition(); });
    this.listen(document, 'visibilitychange', () => { this.visibility(); this.syncLoop(); this.paint(); });
    this.listen(window, 'storage', e => {
      if (e.key !== STORAGE_KEY && e.key !== null) return;
      let preferences;
      try { preferences = cleanPreferences(JSON.parse(e.newValue || 'null')); } catch { return; }
      const changedScope = preferences.scope !== this.preferences.scope;
      this.preferences = preferences; this.applyPreferences();
      if (changedScope) this.onScopeChange(this.preferences.scope);
      this.paint();
    });
    this.interval = setInterval(() => { if (!document.hidden && !this.preferences.hidden) this.paint(); }, 500);
    this.cleanups.push(() => clearInterval(this.interval));
    this.cleanups.push(() => this.stopLoop());
    this.applyPreferences(); this.setLanguage(this.language);
    this.syncLoop();
  }
  setLanguage(language) {
    if (this.disposed) return;
    this.language = normalizeLanguage(language);
    this.host.setAttribute('lang', this.language);
    for (const el of this.root.querySelectorAll('[data-i18n]')) el.textContent = translate(this.language, el.dataset.i18n);
    for (const el of this.root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', translate(this.language, el.dataset.i18nAria));
    this.paint();
    if (!this.panel.hidden) this.positionPanel();
  }
  setSkin(skinId) {
    this.preferences.skin = skinId;
    this.applyPreferences();
    this.save();
  }
  setScale(scale) {
    this.preferences.scale = Math.min(2, Math.max(0.5, scale));
    this.applyPreferences();
    this.save();
  }
  listen(target, event, callback, options) {
    target.addEventListener(event, callback, options);
    this.cleanups.push(() => target.removeEventListener(event, callback, options));
  }
  save() { try { this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.preferences)); } catch { /* ignore */ } }
  visibility() { this.host.dataset.paused = String(document.hidden || this.preferences.hidden); }
  topClearance() {
    return Math.max(56, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dsh-frame-top-clearance')) || 0);
  }
  applyPreferences() {
    this.range.value = String(Math.round(this.preferences.scale * 100));
    this.root.querySelector('.size-value').textContent = `${this.range.value}%`;
    this.scope.value = this.preferences.scope;
    this.autonomyInput.checked = this.preferences.autonomy;
    this.motion.checked = this.preferences.motion;
    this.sleep.value = String(this.preferences.sleepAfterMs);
    this.machine.sleepAfterMs = this.preferences.sleepAfterMs;
    this.machine.autonomy = this.preferences.autonomy;
    this.host.dataset.motion = String(this.preferences.motion);
    this.host.dataset.skin = this.preferences.skin;
    const isWebp = this.isWebpSkin();
    this.art.hidden = isWebp;
    this.spriteImg.hidden = !isWebp;
    if (!isWebp) this.rig.setSkin(this.preferences.skin);
    else this.paintSprite(this.currentView.state);
    for (const btn of this.skinButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.skin === this.preferences.skin));
    }
    this.pet.hidden = this.preferences.hidden; this.restore.hidden = !this.preferences.hidden;
    if (this.preferences.hidden) this.closePanel(false);
    this.visibility(); this.reposition(); this.syncLoop();
  }
  isWebpSkin() {
    return this.preferences.skin === 'webp';
  }
  paintSprite(state) {
    const key = this.sprites[state] ? state : (SPRITE_FALLBACK[state] || 'idle');
    const src = this.sprites[key] || this.sprites.idle;
    if (src && this.spriteImg.dataset.spriteKey !== key) {
      this.spriteImg.dataset.spriteKey = key;
      this.spriteImg.src = src;
    }
    this.spriteImg.style.transform = this.facing === -1 ? 'scaleX(-1)' : '';
  }
  reposition() {
    const size = 168 * this.preferences.scale;
    this.pet.style.width = `${size}px`; this.pet.style.height = `${size}px`;
    const top = this.topClearance();
    this.position = clampPosition(
      this.preferences.x ?? window.innerWidth - size - 24,
      this.preferences.y ?? window.innerHeight - size - 84,
      size, size, window.innerWidth, window.innerHeight, top
    );
    this.pet.style.left = `${this.position.x}px`; this.pet.style.top = `${this.position.y}px`;
    this.positionBubble();
    if (!this.panel.hidden) this.positionPanel();
  }
  positionBubble() {
    if (this.disposed || !this.position || this.preferences.hidden) return;
    const size = 168 * this.preferences.scale;
    const layout = bubbleLayout({
      x: this.position.x, y: this.position.y, size,
      width: this.bubble.offsetWidth || 120, height: this.bubble.offsetHeight || 34,
      viewportWidth: window.innerWidth, viewportHeight: window.innerHeight,
      topClearance: this.topClearance(),
    });
    this.bubble.style.left = `${layout.left - this.position.x}px`;
    this.bubble.style.top = `${layout.top - this.position.y}px`;
    this.bubble.style.setProperty('--tail-x', `${layout.tailX}px`);
    this.bubble.dataset.side = layout.side;
  }
  positionPanel() {
    const size = 168 * this.preferences.scale;
    const width = this.panel.offsetWidth || Math.min(284, window.innerWidth - 24);
    const height = this.panel.offsetHeight || 340;
    const pos = clampPosition(this.position.x + size / 2 - width / 2, this.position.y - height - 12, width, height, window.innerWidth, window.innerHeight);
    this.panel.style.left = `${pos.x}px`; this.panel.style.top = `${pos.y}px`;
  }
  openPanel() { this.panel.hidden = false; this.positionPanel(); this.root.querySelector('.close').focus(); }
  closePanel(focus = true) { this.panel.hidden = true; if (focus) this.button.focus(); }
  pointerDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    this.suppressClick = false;
    this.walkTarget = null;
    this.headRub = 0;
    this.headRubLast = null;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, originX: this.position.x, originY: this.position.y, moved: false };
    this.button.setPointerCapture(e.pointerId);
  }
  pointerMove(e) {
    if (!this.drag || this.drag.id !== e.pointerId) {
      if (this.drag || e.pointerType === 'touch') return;
      const rect = this.button.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
      const now = this.now();
      if (relY > 0.56 || relX < 0.15 || relX > 0.85 || now - this.headRubAt > 400) {
        this.headRub = 0;
      }
      if (relY <= 0.56 && relX >= 0.15 && relX <= 0.85) {
        if (this.headRubLast) this.headRub += Math.hypot(e.clientX - this.headRubLast.x, e.clientY - this.headRubLast.y);
        this.headRubLast = { x: e.clientX, y: e.clientY };
        this.headRubAt = now;
        if (this.headRub >= 26 && now - this.lastPetAt >= 350) {
          this.headRub = 0;
          this.lastPetAt = now;
          this.walkTarget = null;
          this.machine.pet(now);
          this.paint();
        }
      } else {
        this.headRubLast = null;
      }
      return;
    }
    const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
    if (Math.hypot(dx, dy) > 4) this.drag.moved = true;
    if (!this.drag.moved) return;
    this.pet.dataset.dragging = 'true';
    this.preferences.x = this.drag.originX + dx; this.preferences.y = this.drag.originY + dy;
    this.reposition();
  }
  pointerEnd(e, cancelled = false) {
    if (!this.drag || this.drag.id !== e.pointerId) return;
    this.suppressClick = this.drag.moved || cancelled;
    if (this.drag.moved) { this.preferences.x = this.position.x; this.preferences.y = this.position.y; this.save(); }
    this.drag = null; delete this.pet.dataset.dragging;
    if (this.button.hasPointerCapture(e.pointerId)) this.button.releasePointerCapture(e.pointerId);
  }
  pickWalkTarget() {
    const size = 168 * this.preferences.scale;
    const top = this.topClearance();
    const minX = 16;
    const maxX = Math.max(minX, window.innerWidth - size - 16);
    const span = maxX - minX;
    if (span < 40) return null;
    const dir = (this.position.x - minX < 80) ? 1 : (maxX - this.position.x < 80) ? -1 : (Math.random() < 0.5 ? -1 : 1);
    const dist = 90 + Math.random() * Math.min(250, span);
    const targetX = Math.max(minX, Math.min(maxX, this.position.x + dir * dist));
    const targetY = this.position.y + (Math.random() - 0.5) * 90;
    return clampPosition(targetX, targetY, size, size, window.innerWidth, window.innerHeight, top);
  }
  stepWalk(dt) {
    if (!this.position || this.drag || !this.preferences.motion || !this.preferences.autonomy || this.currentView.state !== 'walking') {
      this.walkTarget = null;
      return;
    }
    if (!this.walkTarget) {
      this.walkTarget = this.pickWalkTarget();
      if (!this.walkTarget) { this.machine.finishWalk(this.now()); this.paint(); return; }
    }
    const dx = this.walkTarget.x - this.position.x;
    const dy = this.walkTarget.y - this.position.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      this.walkTarget = null;
      this.machine.finishWalk(this.now());
      this.paint();
      return;
    }
    const speed = 52 * this.preferences.scale;
    const move = Math.min(dist, speed * dt);
    if (Math.abs(dx) > 0.5) this.facing = dx < 0 ? -1 : 1;
    this.walkPhase += dt * 7.6;
    this.position.x += (dx / dist) * move;
    this.position.y += (dy / dist) * move;
    this.pet.style.left = `${this.position.x}px`;
    this.pet.style.top = `${this.position.y}px`;
    this.positionBubble();
    if (!this.panel.hidden) this.positionPanel();
  }
  gaze() {
    if (!this.pointer || !this.position) return { gazeX: 0, gazeY: 0 };
    const size = 168 * this.preferences.scale;
    const cx = this.position.x + size * 0.5;
    const cy = this.position.y + size * 0.4;
    return {
      gazeX: Math.max(-1, Math.min(1, (this.pointer.x - cx) / 260)),
      gazeY: Math.max(-1, Math.min(1, (this.pointer.y - cy) / 220)),
    };
  }
  syncLoop() {
    if (this.disposed || document.hidden || this.preferences.hidden || !this.preferences.motion || this.reducedMotion) {
      this.stopLoop();
      this.rig?.snap(this.currentView.state, { dragging: Boolean(this.drag), facing: this.facing, walkPhase: this.walkPhase, ...this.gaze() });
      return;
    }
    if (this.rafId) return;
    this.lastFrameAt = performance.now();
    const tick = ts => {
      if (this.disposed || document.hidden || this.preferences.hidden || !this.preferences.motion) { this.rafId = 0; return; }
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameAt) / 1000));
      this.lastFrameAt = ts;
      this.stepWalk(dt);
      if (this.position) {
        if (this.prevPos) {
          const rawVx = (this.position.x - this.prevPos.x) / dt;
          const rawVy = (this.position.y - this.prevPos.y) / dt;
          const blend = 1 - Math.exp(-14 * dt);
          this.velX += (rawVx - this.velX) * blend;
          this.velY += (rawVy - this.velY) * blend;
        }
        this.prevPos = { x: this.position.x, y: this.position.y };
      }
      const { gazeX, gazeY } = this.gaze();
      if (this.isWebpSkin()) {
        this.paintSprite(this.currentView.state);
      } else {
        this.rig.step(this.currentView.state, dt, {
          dragging: Boolean(this.drag), facing: this.facing, walkPhase: this.walkPhase,
          gazeX, gazeY, vx: this.velX, vy: this.velY,
        });
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
  stopLoop() {
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; }
  }
  update(snapshot) { if (!this.disposed) { this.machine.update(snapshot, this.now()); this.paint(); } }
  paint() {
    if (this.disposed) return;
    const view = this.machine.view(this.now());
    this.currentView = view;
    if (this.pet.dataset.state !== view.state) {
      this.pet.dataset.state = view.state;
      if (view.state !== 'walking') this.walkTarget = null;
    }
    this.pet.dataset.notice = String(Boolean(view.noticeKey || ['waiting', 'celebrate', 'error', 'freezing', 'waving', 'petting'].includes(view.state) || view.greeting));
    const count = view.workingCount > 0 ? view.workingCount : 0;
    this.badge.hidden = count === 0;
    this.badge.textContent = count > 99 ? '99+' : String(count);
    const message = translate(this.language, view.messageKey);
    this.bubbleText.textContent = message;
    this.positionBubble();
    const status = count > 0 ? `${message} ${translate(this.language, count === 1 ? 'pet.workingCountOne' : 'pet.workingCount', { count })}` : message;
    this.button.setAttribute('aria-label', translate(this.language, 'pet.aria', { status }));
    if (this.isWebpSkin()) {
      this.paintSprite(view.state);
    } else if (!this.preferences.motion || this.reducedMotion) {
      this.rig.snap(view.state, { dragging: Boolean(this.drag), facing: this.facing, walkPhase: this.walkPhase, ...this.gaze() });
    }
    this.onView(view);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    for (const cleanup of this.cleanups.splice(0).reverse()) cleanup();
    this.root.replaceChildren();
    delete this.host.dataset.paused; delete this.host.dataset.motion; delete this.host.dataset.skin;
    if (this.originalLang === null) this.host.removeAttribute('lang');
    else this.host.setAttribute('lang', this.originalLang);
  }
}
