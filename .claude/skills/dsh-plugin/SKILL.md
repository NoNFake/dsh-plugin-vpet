---
name: dsh-plugin
description: DeepSeek Harness (DSH) plugin packaging, Host/Client bridge contract, Typert reflection, and VTuber state machine invariants for dsh-plugin-vpet. Use when editing package.json, cordis.patch.yml, src/*, lib/*, or tools/build.mjs.
---

# DSH Plugin

In-window DeepSeek Harness plugin mirroring the proven `dsh-plugin-whale-pet` Cordis/Typert architecture, isolated under its own identity (`dsh-plugin-vpet`, entry ID `vpet`, service namespace `vpet`, storage key `dsh-plugin-vpet:v1`).

## Invariants

- **Prebuilt artifacts committed:** `lib/index.js`, `lib/client.js`, `lib/remote.js`, and `lib/typert.host.js` must stay committed in sync with `src/` and `assets/sprites/*.webp` so `github:NoNFake/dsh-plugin-vpet` installs with zero lifecycle scripts.
- **Read-only Host bridge:** `src/host-bridge.js` forwards only `turn/start` and `turn/end` boundary metadata (`reason`), never chat transcripts or tool payloads.
- **Embedded WebP sprites:** `tools/build.mjs` validates RIFF/WEBP headers and embeds all 10 sprites as base64 data URIs inside `lib/client.js`. No runtime CDN or external font downloads (intentionally omits bundled woff2 fonts from the reference repo).
- **State machine sub-states:**
  - `available !== true` → `freezing`
  - `pending` → `waiting`
  - live `notice` (`completed`/`error`) → `celebrate` / `error`
  - `running` → `typing` (cycles to `thinking` after 8s, brief `freezing` stall after 55s)
  - click greeting → `waving`
  - `idle` → periodic `coffee` break (14s+) → `sleeping` after `sleepAfterMs`
- **Locales:** Supports `en`, `ru`, and `zh` resolved solely from DSH's `locale` service.
