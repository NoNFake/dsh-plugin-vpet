import { VPetWidget } from './widget.js';
import { normalizeLanguage } from './i18n.js';
import { SessionAggregate } from './global-state.js';
import { observeGlobalEvents } from './bridge-client.js';

export function readDshLanguage(locale) {
  try { return normalizeLanguage(locale?.getSnapshot?.().active); } catch { return 'en'; }
}
export function observeDshLanguage(locale, onLanguage) {
  let alive = true, previous;
  const publish = () => {
    if (!alive) return;
    const next = readDshLanguage(locale);
    if (next !== previous) { previous = next; onLanguage(next); }
  };
  const unsubscribe = locale?.subscribe?.(publish) || (() => {});
  publish();
  return () => { if (!alive) return; alive = false; unsubscribe(); };
}
export function selectedSessionId(snapshot) {
  return Object.values(snapshot?.byId || {}).find(row => (row?.retainedBy?.mainView ?? 0) > 0)?.id;
}

export function connectVPetState(ctx, widget, getProjection, observeEvents = observeGlobalEvents) {
  const aggregate = new SessionAggregate();
  let alive = true;
  const publish = () => {
    if (!alive) return;
    const projection = getProjection();
    widget.update(aggregate.update({
      ...projection,
      currentSessionId: selectedSessionId(projection.catalog),
      scope: widget.preferences.scope,
      connected: ctx.connection.state.getSnapshot() === 'connected',
    }));
  };
  publish();
  const stopConnection = ctx.connection.state.subscribe(publish);
  let stopEvents = () => {};
  try {
    stopEvents = observeEvents(ctx, {
      onReset(baseline) { if (alive) { aggregate.reset(baseline?.identities); publish(); } },
      onBoundary(event) { if (alive) { publish(); widget.update(aggregate.boundary(event)); } },
    });
  } catch { /* Root running/waiting remain observable without the completion stream. */ }
  return {
    publish,
    dispose() {
      if (!alive) return;
      alive = false;
      try { stopEvents(); } finally { stopConnection(); aggregate.reset(); }
    },
  };
}

export function createPlugin(require, assets, sprites, css) {
  const React = require('react');
  const h = React.createElement;
  return {
    inject: ['slots', 'sessions', 'connection', 'locale', 'remote'],
    apply(ctx) {
      function useVPet(onScopeChange = () => {}) {
        const element = React.useRef(null);
        const widget = React.useRef(null);
        const changeScope = React.useRef(onScopeChange);
        changeScope.current = onScopeChange;
        React.useEffect(() => {
          const instance = new VPetWidget(element.current, {
            assets, sprites, css,
            language: readDshLanguage(ctx.locale),
            onScopeChange: scope => changeScope.current(scope),
          });
          widget.current = instance;
          let stopLanguage = () => {};
          try { stopLanguage = observeDshLanguage(ctx.locale, lang => instance.setLanguage(lang)); }
          catch { instance.setLanguage('en'); }
          return () => { stopLanguage(); instance.dispose(); if (widget.current === instance) widget.current = null; };
        }, []);
        return [element, widget];
      }
      function QuietPet() {
        const [element] = useVPet();
        return h('div', { ref: element, 'data-vpet': 'degraded' });
      }
      function ConnectedPet({ useSessions, useSessionStatus }) {
        const catalog = useSessions(snapshot => snapshot);
        const statuses = useSessionStatus(map => map);
        const latest = React.useRef({ catalog, statuses });
        latest.current = { catalog, statuses };
        const controller = React.useRef(null);
        const push = () => controller.current?.publish();
        const [element, widget] = useVPet(push);
        React.useEffect(() => {
          const connection = connectVPetState(ctx, widget.current, () => latest.current);
          controller.current = connection;
          return () => { connection.dispose(); if (controller.current === connection) controller.current = null; };
        }, []);
        React.useEffect(push, [catalog, statuses]);
        return h('div', { ref: element, 'data-vpet': 'connected' });
      }
      class Boundary extends React.Component {
        constructor(props) { super(props); this.state = { failed: false }; }
        static getDerivedStateFromError() { return { failed: true }; }
        render() { return this.state.failed ? h(QuietPet) : this.props.children; }
      }
      function PetRoot(props) {
        const supported = typeof props.useSessions === 'function' && typeof props.useSessionStatus === 'function';
        return h(Boundary, null, supported ? h(ConnectedPet, props) : h(QuietPet));
      }
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay', id: 'vpet', order: 91,
      }, PetRoot));
    },
  };
}
