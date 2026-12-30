#!/usr/bin/env python3
"""Slice 2x2 #00FF00 chroma-key sprite sheets into transparent animated WebP files."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image


def chroma_key_rgba(img: Image.Image) -> Image.Image:
    """Remove flat #00FF00 chroma-key background with smooth edge despill."""
    arr = np.array(img.convert("RGBA"), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    max_rb = np.maximum(r, b)
    greenness = g - max_rb

    # Smooth alpha ramp: fully opaque below 28, fully transparent above 95.
    alpha = np.clip((95.0 - greenness) / (95.0 - 28.0), 0.0, 1.0)
    # Despill green fringe where green dominates without touching gold/yellow (where r is high).
    spill_mask = greenness > 10.0
    g_clean = np.where(spill_mask, np.minimum(g, max_rb + 10.0), g)

    # Extra clean-up for very dark outlines adjacent to green.
    out = np.stack([r, g_clean, b, alpha * 255.0], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), mode="RGBA")


def slice_sheet(
    src_path: Path,
    out_webp: Path,
    durations_ms: list[int],
    size: int = 384,
    strip_out: Path | None = None,
) -> dict:
    raw = Image.open(src_path)
    w, h = raw.size
    qw, qh = w // 2, h // 2
    coords = [(0, 0, qw, qh), (qw, 0, w, qh), (0, qh, qw, h), (qw, qh, w, h)]
    quads = [chroma_key_rgba(raw.crop(box)) for box in coords]

    # Compute union bbox across all 4 frames to preserve relative motion (e.g. jump height).
    ux0, uy0, ux1, uy1 = qw, qh, 0, 0
    for q in quads:
        bbox = q.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
        if not bbox:
            continue
        x0, y0, x1, y1 = bbox
        ux0 = min(ux0, x0)
        uy0 = min(uy0, y0)
        ux1 = max(ux1, x1)
        uy1 = max(uy1, y1)

    pad = 12
    ux0 = max(0, ux0 - pad)
    uy0 = max(0, uy0 - pad)
    ux1 = min(qw, ux1 + pad)
    uy1 = min(qh, uy1 + pad)
    cw, ch = ux1 - ux0, uy1 - uy0
    side = max(cw, ch)
    scale = (size - 16) / side
    nw = max(1, round(cw * scale))
    nh = max(1, round(ch * scale))
    ox = (size - nw) // 2
    oy = size - 8 - nh  # bottom-aligned baseline

    frames = []
    for q in quads:
        cropped = q.crop((ux0, uy0, ux1, uy1)).resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        canvas.alpha_composite(cropped, (ox, oy))
        frames.append(canvas)

    out_webp.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        out_webp,
        format="WEBP",
        save_all=True,
        append_images=frames[1:],
        duration=durations_ms,
        loop=0,
        lossless=False,
        quality=90,
        method=4,
    )

    if strip_out is not None:
        strip_out.parent.mkdir(parents=True, exist_ok=True)
        strip = Image.new("RGBA", (size * 4, size), (0, 0, 0, 0))
        for i, fr in enumerate(frames):
            strip.alpha_composite(fr, (i * size, 0))
        strip.save(strip_out, format="PNG", optimize=True)

    return {
        "file": str(out_webp),
        "bytes": out_webp.stat().st_size,
        "frames": 4,
        "size": size,
        "durations_ms": durations_ms,
    }


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: slice-sprites.py <manifest.json>")
    manifest = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    out_dir = Path(manifest["outDir"])
    strip_dir = Path(manifest["stripDir"]) if manifest.get("stripDir") else None
    results = {}
    for state, cfg in manifest["states"].items():
        res = slice_sheet(
            Path(cfg["src"]),
            out_dir / f"{state}.webp",
            cfg["durations"],
            size=manifest.get("size", 384),
            strip_out=(strip_dir / f"{state}.png") if strip_dir else None,
        )
        results[state] = res
        print(f"{state:10s} -> {res['file']} ({res['bytes'] / 1024:.1f} KiB)")
    print(f"Done: {len(results)} animated WebP assets.")


if __name__ == "__main__":
    main()
