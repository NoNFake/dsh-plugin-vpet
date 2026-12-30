---
name: sprite-pipeline
description: Conventions for generating, chroma-keying, slicing, and previewing animated WebP character sprites for dsh-plugin-vpet. Use when adding, regenerating, or tuning animation states or the offline preview gallery.
---

# Sprite Pipeline

Minimal offline asset pipeline converting 2x2 `#00FF00` chroma-key sprite sheets into transparent animated WebP loops for the companion widget.

## Invariants

- **Asset format:** 320x320 RGBA animated WebP (`assets/sprites/<state>.webp`), `loop=0`, `quality=90`, ~100–110 KiB per 4-frame state. Do not bundle extra PNG strips or JS animation libraries when native animated WebP inside `<img>` suffices.
- **Chroma-key color:** Always generate source sheets on flat `#00FF00` green (never white — the character wears a white maid headband and apron).
- **Despill formula:** Key on `greenness = g - max(r, b)` (smooth ramp `28..95`) and clamp `g <= max(r, b) + 10` only where `greenness > 10`. This removes green anti-aliasing halos without punching holes in white lace, blue hair, or yellow/gold trim.
- **Baseline alignment:** Compute one union bounding box across all 4 quadrants and bottom-align the resized crop on the shared 320x320 canvas to preserve intentional vertical motion (e.g., `celebrate` jumps).
- **Preview gallery:** `preview/index.html` must work directly over `file://` with zero build step or external network requests.

## Current States (10)

`idle`, `typing`, `thinking`, `freezing`, `coffee`, `waiting`, `celebrate`, `error`, `sleeping`, `waving`.
