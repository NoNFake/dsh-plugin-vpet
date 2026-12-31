#!/usr/bin/env python3
"""Slice 2x2 #00FF00 Live2D cutout sheets into aligned transparent WebP rig parts."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = Path("/home/qurii/.gemini/antigravity/brain/8db66b68-389c-40f2-abff-e33335b1e780")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "rig"
QA_PATH = ART / "scratch" / "qa-assembly.png"

SHEETS = {
    "maid_core": ART / "sheet_maid_core_1798732561703.jpg",
    "maid_limbs": ART / "sheet_maid_limbs_1798733350723.jpg",
    "gothic_core": ART / "sheet_gothic_lolita_v3_1798732642525.jpg",
    "gothic_legs_props": ART / "sheet_gothic_legs_props_v2_1798732648201.jpg",
    "expr_a": ART / "sheet_maid_expressions_1798732615070.jpg",
    "expr_b_props": ART / "sheet_maid_props_freezing_v2_1798732641473.jpg",
}


def chroma_key_rgba(img: Image.Image) -> Image.Image:
    """Remove flat #00FF00 chroma-key background with smooth edge despill."""
    arr = np.array(img.convert("RGBA"), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    max_rb = np.maximum(r, b)
    greenness = g - max_rb
    alpha = np.clip((95.0 - greenness) / (95.0 - 28.0), 0.0, 1.0)
    spill_mask = greenness > 10.0
    g_clean = np.where(spill_mask, np.minimum(g, max_rb + 10.0), g)
    out = np.stack([r, g_clean, b, alpha * 255.0], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), mode="RGBA")


def quad(sheet_img: Image.Image, row: int, col: int) -> Image.Image:
    w, h = sheet_img.size
    qw, qh = w // 2, h // 2
    return chroma_key_rgba(sheet_img.crop((col * qw, row * qh, (col + 1) * qw, (row + 1) * qh)))


def trim_and_resize(img: Image.Image, max_side: int, pad: int = 4) -> tuple[Image.Image, tuple[int, int, int, int]]:
    alpha = img.getchannel("A")
    bbox = alpha.point(lambda a: 255 if a > 24 else 0).getbbox()
    if not bbox:
        raise RuntimeError("Empty quadrant after chroma-key!")
    x0 = max(0, bbox[0] - pad)
    y0 = max(0, bbox[1] - pad)
    x1 = min(img.width, bbox[2] + pad)
    y1 = min(img.height, bbox[3] + pad)
    crop = img.crop((x0, y0, x1, y1))
    scale = min(1.0, max_side / max(crop.width, crop.height))
    nw = max(1, round(crop.width * scale))
    nh = max(1, round(crop.height * scale))
    return crop.resize((nw, nh), Image.Resampling.LANCZOS), (x0, y0, x1, y1)


def save_webp(img: Image.Image, rel: str, quality: int = 86) -> int:
    dest = OUT / f"{rel}.webp"
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, format="WEBP", quality=quality, method=6)
    return dest.stat().st_size


def extract_face_patch(head_quad: Image.Image, maid_head_bbox: tuple[int, int, int, int]) -> Image.Image:
    """Crop the central eyes+mouth region aligned to maid_head_bbox with feathered edges."""
    hx0, hy0, hx1, hy1 = maid_head_bbox
    hw, hh = hx1 - hx0, hy1 - hy0
    # Crop eyes/blush/mouth oval inside the face (avoids bangs top & chin edge/headdress)
    crop = head_quad.crop((hx0, hy0, hx1, hy1)).resize((220, round(220 * hh / hw)), Image.Resampling.LANCZOS)
    cw, ch = crop.size
    mask = Image.new("L", (cw, ch), 0)
    d = ImageDraw.Draw(mask)
    # Face interior oval (centered around eyes+mouth of chibi head)
    d.ellipse((cw * 0.27, ch * 0.57, cw * 0.73, ch * 0.89), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=3.5))
    arr = np.array(crop, dtype=np.float32)
    m = np.array(mask, dtype=np.float32) / 255.0
    arr[..., 3] = arr[..., 3] * m
    # Keep patch inside tight face bbox
    patch = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")
    return patch


def composite_part(canvas: Image.Image, part: Image.Image, cx: float, cy: float, w: float, h: float,
                   angle_deg: float = 0, pivot: tuple[float, float] | None = None) -> None:
    """Paste a resized cutout onto canvas with optional rotation around a canvas pivot."""
    rw, rh = max(1, round(w)), max(1, round(h))
    resized = part.resize((rw, rh), Image.Resampling.LANCZOS)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    layer.alpha_composite(resized, (round(cx), round(cy)))
    if angle_deg != 0:
        px, py = pivot if pivot else (cx + w / 2, cy + h / 2)
        layer = layer.rotate(-angle_deg, resample=Image.Resampling.BICUBIC, center=(px, py))
    canvas.alpha_composite(layer)


def main() -> None:
    sheets = {k: Image.open(v) for k, v in SHEETS.items()}
    total_bytes = 0
    parts: dict[str, Image.Image] = {}

    # Core maid parts
    maid_head_q = quad(sheets["maid_core"], 0, 0)
    maid_head, maid_head_bbox = trim_and_resize(maid_head_q, 220)
    back_hair, _ = trim_and_resize(quad(sheets["maid_core"], 0, 1), 220)
    maid_torso, _ = trim_and_resize(quad(sheets["maid_core"], 1, 0), 176)
    tail, _ = trim_and_resize(quad(sheets["maid_core"], 1, 1), 130)

    # Maid limbs
    maid_arm_l, _ = trim_and_resize(quad(sheets["maid_limbs"], 0, 0), 104)
    maid_arm_r, _ = trim_and_resize(quad(sheets["maid_limbs"], 0, 1), 104)
    maid_leg_l, _ = trim_and_resize(quad(sheets["maid_limbs"], 1, 0), 104)
    maid_leg_r, _ = trim_and_resize(quad(sheets["maid_limbs"], 1, 1), 104)

    # Gothic parts
    gothic_head, _ = trim_and_resize(quad(sheets["gothic_core"], 0, 0), 220)
    gothic_torso, _ = trim_and_resize(quad(sheets["gothic_core"], 0, 1), 176)
    gothic_arm_l, _ = trim_and_resize(quad(sheets["gothic_core"], 1, 0), 104)
    gothic_arm_r, _ = trim_and_resize(quad(sheets["gothic_core"], 1, 1), 104)
    gothic_leg_l, _ = trim_and_resize(quad(sheets["gothic_legs_props"], 0, 0), 104)
    gothic_leg_r, _ = trim_and_resize(quad(sheets["gothic_legs_props"], 0, 1), 104)

    # Props
    keyboard, _ = trim_and_resize(quad(sheets["gothic_legs_props"], 1, 0), 136)
    coffee, _ = trim_and_resize(quad(sheets["gothic_legs_props"], 1, 1), 92)
    book, _ = trim_and_resize(quad(sheets["expr_b_props"], 0, 1), 120)
    headphones, _ = trim_and_resize(quad(sheets["expr_b_props"], 1, 0), 156)
    orb, _ = trim_and_resize(quad(sheets["expr_b_props"], 1, 1), 92)

    # Expressions (lower-face patches aligned to maid_head_bbox so they work on BOTH skins)
    expr_sources = {
        "happy": quad(sheets["expr_a"], 0, 0),
        "sleep": quad(sheets["expr_a"], 0, 1),
        "star": quad(sheets["expr_a"], 1, 0),
        "panic": quad(sheets["expr_a"], 1, 1),
        "blank": quad(sheets["expr_b_props"], 0, 0),
    }

    to_save = {
        "shared/back_hair": back_hair,
        "shared/tail": tail,
        "maid/head": maid_head,
        "maid/torso": maid_torso,
        "maid/arm_l": maid_arm_l,
        "maid/arm_r": maid_arm_r,
        "maid/leg_l": maid_leg_l,
        "maid/leg_r": maid_leg_r,
        "gothic/head": gothic_head,
        "gothic/torso": gothic_torso,
        "gothic/arm_l": gothic_arm_l,
        "gothic/arm_r": gothic_arm_r,
        "gothic/leg_l": gothic_leg_l,
        "gothic/leg_r": gothic_leg_r,
        "props/keyboard": keyboard,
        "props/coffee": coffee,
        "props/book": book,
        "props/headphones": headphones,
        "props/orb": orb,
    }
    for name, expr_q in expr_sources.items():
        # Match face position using that expression head's own alpha bbox (same framing as maid_head)
        _, e_bbox = trim_and_resize(expr_q, 220)
        to_save[f"expr/{name}"] = extract_face_patch(expr_q, e_bbox)

    for key, img in to_save.items():
        q = 82 if key.startswith("expr/") else 86
        sz = save_webp(img, key, quality=q)
        total_bytes += sz
        parts[key] = img
        print(f"{key:22s} {img.width:3d}x{img.height:<3d}  {sz / 1024:5.1f} KiB")

    print(f"Total assets/rig/: {total_bytes / 1024:.1f} KiB ({len(to_save)} files)")

    # Render 2x5 QA contact sheet verifying joint alignment for both skins
    # Layout in 220x240 viewBox coords (matching src/rig.js!)
    cell_w, cell_h = 220, 240
    qa = Image.new("RGBA", (cell_w * 5, cell_h * 2), (24, 30, 48, 255))
    cases = [
        ("maid", "idle", None, 0, 0, 0, 0, 0),
        ("maid", "walk", None, 18, -18, -14, 14, 12),
        ("maid", "wave", "happy", 0, 0, 8, -125, 16),
        ("maid", "cheer", "star", 10, -10, 120, -120, 20),
        ("maid", "coffee", "happy", 0, 0, -28, 28, 8),
        ("gothic", "idle", None, 0, 0, 0, 0, 0),
        ("gothic", "walk", None, 18, -18, -14, 14, 12),
        ("gothic", "read", None, 0, 0, -22, 22, 6),
        ("gothic", "sleep", "sleep", 42, -42, -10, 10, 4),
        ("gothic", "error", "panic", 0, 0, 38, -38, -10),
    ]
    for idx, (skin, label, expr, lr, rr, al, ar, tr) in enumerate(cases):
        r, c = divmod(idx, 5)
        cell = Image.new("RGBA", (cell_w, cell_h), (24, 30, 48, 255))
        # Shadow
        sd = ImageDraw.Draw(cell)
        sd.ellipse((66, 212, 154, 228), fill=(12, 16, 28, 120))
        # Back hair
        composite_part(cell, parts["shared/back_hair"], 48, 62, 124, 134, 0, (110, 76))
        # Tail
        composite_part(cell, parts["shared/tail"], 124, 136, 72, 54, tr, (128, 174))
        # Legs
        composite_part(cell, parts[f"{skin}/leg_l"], 84, 168, 26, 54, lr, (97, 172))
        composite_part(cell, parts[f"{skin}/leg_r"], 110, 168, 26, 54, rr, (123, 172))
        # Arms at shoulder joints
        composite_part(cell, parts[f"{skin}/arm_l"], 52, 124, 38, 48, al, (86, 128))
        composite_part(cell, parts[f"{skin}/arm_r"], 130, 124, 38, 48, ar, (134, 128))
        # Dress torso
        t_img = parts[f"{skin}/torso"]
        tw = 104
        th = tw * t_img.height / t_img.width
        composite_part(cell, t_img, 110 - tw / 2, 114, tw, th, 0, (110, 160))
        # Head (seated snugly on collar)
        h_img = parts[f"{skin}/head"]
        hw = 136
        hh = hw * h_img.height / h_img.width
        hx, hy = 110 - hw / 2, 17
        composite_part(cell, h_img, hx, hy, hw, hh, 0, (110, 118))
        if expr:
            e_img = parts[f"expr/{expr}"]
            eh = hw * e_img.height / e_img.width
            composite_part(cell, e_img, hx, hy + (hh - eh) * 0.5, hw, eh, 0, (110, 118))
        # Label
        sd.text((8, 222), f"{skin}:{label}", fill=(180, 200, 240, 255))
        qa.alpha_composite(cell, (c * cell_w, r * cell_h))

    QA_PATH.parent.mkdir(parents=True, exist_ok=True)
    qa.convert("RGB").save(QA_PATH)
    print(f"Saved QA assembly: {QA_PATH}")


if __name__ == "__main__":
    main()
