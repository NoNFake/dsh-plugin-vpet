/** Pure VTuber pet state machine driving 10 animated WebP loops. */
export const STATES = Object.freeze([
  'idle', 'typing', 'thinking', 'freezing', 'coffee',
  'waiting', 'celebrate', 'error', 'sleeping', 'waving',
]);
export const ERROR_KEYS = Object.freeze(['state.error', 'error.check', 'error.again']);
export const CELEBRATION_KEYS = Object.freeze(['state.celebrate', 'celebrate.again', 'celebrate.done']);
export const WORKING_KEYS = Object.freeze(['state.typing', 'working.start', 'working.progress']);
export const DEFAULTS = Object.freeze({ scale: 1, hidden: false, motion: true, scope: 'global', sleepAfterMs: 120000, x: null, y: null });
export const STORAGE_KEY = 'dsh-plugin-vpet:v1';

// Timing windows for VTuber sub-states (purely visual, no extra Host events needed).
const THINK_CYCLE_MS = 14000;
const THINK_DURATION_MS = 4500;
const FREEZE_AFTER_WORKING_MS = 55000;
const COFFEE_CYCLE_MS = 28000;
const COFFEE_DURATION_MS = 7000;

function nextVariantIndex(size, previous, random) {
  const count = size - (previous >= 0 ? 1 : 0);
  const pick = Math.min(count - 1, Math.max(0, Math.floor(random() * count) || 0));
  return previous >= 0 && pick >= previous ? pick + 1 : pick;
}

export function cleanPreferences(value) {
  const source = value && typeof value === 'object' ? value : {};
  const finite = (v) => typeof v === 'number' && Number.isFinite(v);
  return {
    scale: finite(source.scale) ? Math.min(1.6, Math.max(0.65, source.scale)) : 1,
    hidden: source.hidden === true,
    motion: source.motion !== false,
    scope: source.scope === 'current' ? 'current' : 'global',
    sleepAfterMs: [30000, 120000, 300000].includes(source.sleepAfterMs) ? source.sleepAfterMs : 120000,
    x: finite(source.x) ? source.x : null,
    y: finite(source.y) ? source.y : null,
  };
}

export function clampPosition(x, y, width, height, viewportWidth, viewportHeight, top = 56) {
  const margin = 12;
  const maxX = Math.max(margin, viewportWidth - width - margin);
  const maxY = Math.max(margin, viewportHeight - height - margin);
  return {
    x: Math.min(maxX, Math.max(margin, x)),
    y: Math.min(maxY, Math.max(Math.min(top, maxY), y)),
  };
}

export class PetStateMachine {
  constructor(now = Date.now(), sleepAfterMs = DEFAULTS.sleepAfterMs, random = Math.random) {
    this.random = random;
    this.celebrationIndex = -1;
    this.workingIndex = -1;
    this.errorIndex = -1;
    this.noticeId = undefined;
    this.liveNotice = undefined;
    this.noticeUntil = 0;
    this.sleepAfterMs = sleepAfterMs;
    this.sessionId = undefined;
    this.idleSince = now;
    this.workingSince = 0;
    this.celebrateUntil = 0;
    this.seenRunning = false;
    this.outcomeId = undefined;
    this.runId = undefined;
    this.snapshot = { available: false, running: false, pending: false };
    this.interactionUntil = 0;
  }

  update(snapshot, now = Date.now()) {
    const next = snapshot || { available: false };
    const changedSession = next.sessionId !== this.sessionId;
    const reconnected = next.available === true && this.snapshot.available !== true;

    if (next.available === true && next.running === true && (changedSession || reconnected || this.snapshot.running !== true)) {
      this.workingSince = now;
      this.workingIndex = nextVariantIndex(WORKING_KEYS.length, this.workingIndex, this.random);
    }

    if (changedSession || reconnected) {
      this.sessionId = next.sessionId;
      this.idleSince = now;
      this.celebrateUntil = 0;
      this.seenRunning = next.running === true;
      this.outcomeId = next.outcome?.id;
      this.runId = next.runId;
    } else {
      if (next.runId !== undefined && next.runId !== this.runId) {
        this.runId = next.runId;
        this.celebrateUntil = 0;
        this.seenRunning = true;
        this.outcomeId = next.outcome?.id;
      }
      if (next.running === true && this.snapshot.running !== true) this.celebrateUntil = 0;
      if (next.running === true) this.seenRunning = true;
      if (next.outcome?.id !== undefined && next.outcome.id !== this.outcomeId) {
        this.outcomeId = next.outcome.id;
        if (this.seenRunning && next.outcome.reason === 'completed') {
          this.celebrateUntil = now + 4200;
          this.celebrationIndex = nextVariantIndex(CELEBRATION_KEYS.length, this.celebrationIndex, this.random);
        } else this.celebrateUntil = 0;
        this.seenRunning = false;
      }
      if ((this.snapshot.running || this.snapshot.pending) && !next.running && !next.pending) this.idleSince = now;
    }

    if (changedSession || reconnected) {
      this.noticeId = next.notice?.id;
      this.liveNotice = undefined;
      this.noticeUntil = 0;
    } else if (next.notice?.id !== undefined && next.notice.id !== this.noticeId) {
      this.noticeId = next.notice.id;
      if (next.notice.reason === 'completed' || next.notice.reason === 'error') {
        this.liveNotice = next.notice.reason;
        this.noticeUntil = now + 4200;
        if (next.notice.reason === 'error') this.errorIndex = nextVariantIndex(ERROR_KEYS.length, this.errorIndex, this.random);
        else this.celebrationIndex = nextVariantIndex(CELEBRATION_KEYS.length, this.celebrationIndex, this.random);
      }
    } else if (!next.notice && this.liveNotice) {
      this.liveNotice = undefined;
      this.noticeUntil = Math.min(this.noticeUntil, now);
    }

    if (next.available !== true) {
      this.liveNotice = undefined;
      this.noticeUntil = 0;
      this.celebrateUntil = 0;
      this.seenRunning = false;
      this.idleSince = now;
      this.workingSince = 0;
    }

    if (next.running || next.pending) this.idleSince = now;
    else this.workingSince = 0;

    this.snapshot = next;
    return this.view(now);
  }

  touch(now = Date.now()) {
    this.idleSince = now;
    this.interactionUntil = now + 2200;
    return this.view(now);
  }

  view(now = Date.now()) {
    const s = this.snapshot;
    let state = 'idle';
    let messageKey = 'state.idle';
    const noticeKey = now < this.noticeUntil && this.liveNotice
      ? (this.liveNotice === 'error' ? ERROR_KEYS[this.errorIndex] : CELEBRATION_KEYS[this.celebrationIndex])
      : undefined;
    const greeting = now < this.interactionUntil;

    if (s.available !== true) {
      state = 'freezing';
      messageKey = 'state.freezing';
    } else if (s.pending) {
      state = 'waiting';
      messageKey = 'state.waiting';
    } else if (noticeKey) {
      state = this.liveNotice === 'error' ? 'error' : 'celebrate';
      messageKey = noticeKey;
    } else if (s.running) {
      const busyMs = Math.max(0, now - (this.workingSince || now));
      if (busyMs >= FREEZE_AFTER_WORKING_MS && busyMs % 20000 < 5000) {
        state = 'freezing';
        messageKey = 'state.freezing';
      } else if (busyMs >= 8000 && busyMs % THINK_CYCLE_MS >= THINK_CYCLE_MS - THINK_DURATION_MS) {
        state = 'thinking';
        messageKey = 'state.thinking';
      } else {
        state = 'typing';
        messageKey = WORKING_KEYS[this.workingIndex] || 'state.typing';
      }
    } else if (now < this.celebrateUntil) {
      state = 'celebrate';
      messageKey = CELEBRATION_KEYS[this.celebrationIndex] || 'state.celebrate';
    } else if (greeting) {
      state = 'waving';
      messageKey = 'pet.greeting';
    } else {
      const idleMs = Math.max(0, now - Math.max(this.idleSince, this.celebrateUntil, this.noticeUntil));
      if (idleMs >= this.sleepAfterMs) {
        state = 'sleeping';
        messageKey = 'state.sleeping';
      } else if (idleMs >= 14000 && idleMs % COFFEE_CYCLE_MS >= COFFEE_CYCLE_MS - COFFEE_DURATION_MS) {
        state = 'coffee';
        messageKey = 'state.coffee';
      }
    }

    const working = state === 'typing' || state === 'thinking';
    return {
      state,
      noticeKey: s.available === true ? noticeKey : undefined,
      workingCount: working ? Math.max(0, Math.floor(Number(s.workingCount ?? 1) || 0)) : 0,
      messageKey,
      greeting,
      available: s.available === true,
    };
  }
}
