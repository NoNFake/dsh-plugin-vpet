---
name: dsh-plugin
description: DeepSeek Harness (DSH) plugin packaging, Host/Client bridge contract, Typert reflection, and companion state machine invariants for dsh-plugin-vpet. Use when editing package.json, cordis.patch.yml, src/*, lib/*, or tools/build.mjs.
---

# DSH Plugin

In-window DeepSeek Harness plugin mirroring the proven `dsh-plugin-whale-pet` Cordis/Typert architecture, isolated under its own identity (`dsh-plugin-vpet`, entry ID `vpet`, service namespace `vpet`, storage key `dsh-plugin-vpet:v1`).

## Invariants

- **Prebuilt artifacts committed:** `lib/index.js`, `lib/client.js`, `lib/remote.js`, and `lib/typert.host.js` must stay committed in sync with `src/` so `github:NoNFake/dsh-plugin-vpet` installs with zero lifecycle scripts.
- **Flat-scope bundler:** `tools/build.mjs` strips single-line `/^import .*;\n/gm` and `/^export /gm` and concatenates all `src/*.js` into one function scope inside `lib/client.js`. Every `import` in `src/*.js` must stay single-line ending with `;`, and top-level identifiers must be unique across `src/*.js`.
- **Read-only Host bridge:** `src/host-bridge.js` forwards only `turn/start` and `turn/end` boundary metadata (`reason`), never chat transcripts or tool payloads.
- **Embedded cutout WebP rig parts + classic WebP sprites:** `tools/build.mjs` validates RIFF/WEBP headers for all 35 parts in `RIG_ASSET_KEYS` (`assets/rig/**/*.webp`) and all 10 classic animated WebP loops (`assets/sprites/*.webp`), embedding both as `RIG_ASSETS` and `SPRITE_ASSETS` inside `lib/client.js`. Keep `assets/icon.png` (referenced by `package.json`).
- **Dual-mode bundle export:** `lib/client.js` returns preview exports (`VPetWidget`, `PetRig`, `RIG_ASSETS`, `RIG_ASSET_KEYS`, `SPRITE_ASSETS`, `SKINS`, `SKIN_IDS`, `STATES`, `AUTONOMOUS_STATES`, `PetStateMachine`, `MESSAGES`, `translate`, `CSS`) when `require` is falsy so `preview/index.html` loads the real bundle offline via a 1-line `window.__ModuleLoader__` shim.
- **State machine (16 states):**
  - `available !== true` → `freezing`
  - `pending` → `waiting`
  - live `notice` (`completed`/`error`) → `celebrate` / `error`
  - `running` → `typing` (cycles to `thinking` after 8s, brief `freezing` stall after 55s)
  - stroking/hovering across head (`y <= 56%`) or head click → `petting` (happy face + floating hearts, no drawn hand); body click → `waving`; double-click → `triggerActivity()`
  - `idle` + `autonomy: true` → schedules non-repeating `AUTONOMOUS_STATES` (`walking`, `coffee`, `reading`, `music`, `stretching`, `playing`) with `idle` breathers; `finishWalk()` exits `walking` on arrival; `sleeping` after `sleepAfterMs`.
- **Autonomous walk persistence:** Never write `localStorage` during autonomous walking; only user drag, arrow keys, or reset persist `x, y`.
- **Clothing skins & scale:** `skin` preference (`maid` | `gothic` | `webp`) defaults to `'maid'` for backward compatibility with legacy v1 stored prefs; `'webp'` renders the original 10 animated WebP sprites (`SPRITE_ASSETS`) with fallback mapping for the 6 extra autonomous/petting states; `scale` clamps to `[0.5, 2.0]` (`50%–200%`) and syncs between the widget settings panel and `preview/index.html`.
- **Locales:** Supports `en`, `ru`, and `zh` resolved solely from DSH's `locale` service.
