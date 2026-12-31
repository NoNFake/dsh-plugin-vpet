#!/usr/bin/env python3
"""Slice 2x2 #00FF00 Live2D cutout sheets into aligned full-head transparent WebP rig parts.

Uses full-dark monochrome gothic master sheet (zero red, jet-black hair, winged eyeliner,
black lips, sleeveless corset torso) and full expression heads (zero seam/temple shadow).
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = Path("/home/qurii/.gemini/antigravity/brain/8db66b68-389c-40f2-abff-e33335b1e780")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "rig"

SHEETS = {
    "maid_core": ART / "sheet_maid_core_1798732561703.jpg",
    "maid_limbs": ART / "sheet_maid_limbs_1798733350723.jpg",
    "gothic_dark": ART / "sheet_gothic_core_1798734104314.jpg",
    "gothic_expr": ART / "sheet_gothic_expressions_1798734174412.jpg",
    "gothic_old": ART / "sheet_gothic_lolita_v3_1798732642525.jpg",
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


def fit_to_canvas(img: Image.Image, cw: int, ch: int, align_bottom: bool = False) -> Image.Image:
    """Fit trimmed RGBA image into exact (cw, ch) canvas so frame swaps have 0px jitter."""
    scale = min(cw / img.width, ch / img.height)
    nw = max(1, round(img.width * scale))
    nh = max(1, round(img.height * scale))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    ox = (cw - nw) // 2
    oy = (ch - nh) if align_bottom else (ch - nh) // 2
    canvas.alpha_composite(resized, (ox, oy))
    return canvas


def to_goth_monochrome(img: Image.Image, keep_skin: bool = True, darken_factor: float = 0.72) -> Image.Image:
    """Convert colored clothing/accessories to cool full-dark monochrome black/charcoal/silver."""
    arr = np.array(img.convert("RGBA"), dtype=np.float32)
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    if keep_skin:
        # Preserve warm pale porcelain skin tones (high lum, r > g > b, modest saturation)
        is_skin = (r > 185) & (g > 145) & (b > 125) & (r > g) & (g >= b - 8) & ((r - b) < 95)
    else:
        is_skin = np.zeros_like(r, dtype=bool)

    # Cool silver-charcoal monochrome mapping
    nr = np.clip(lum * darken_factor * 0.96, 0, 235)
    ng = np.clip(lum * darken_factor * 0.97, 0, 238)
    nb = np.clip(lum * darken_factor * 1.03, 0, 245)

    out_r = np.where(is_skin, r, nr)
    out_g = np.where(is_skin, g, ng)
    out_b = np.where(is_skin, b, nb)
    out = np.stack([out_r, out_g, out_b, a], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), mode="RGBA")


def build_gothic_expr_head(goth_base: Image.Image, maid_expr_full: Image.Image, expr_name: str) -> Image.Image:
    """Compose a full gothic expression head with zero seam, monochrome irises, and dark lips."""
    w, h = goth_base.size
    m_resized = maid_expr_full.resize((w, h), Image.Resampling.LANCZOS)

    # Extract only the inner eye/mouth expression band from maid_expr, avoiding hair/headdress
    m_arr = np.array(m_resized, dtype=np.float32)
    r, g, b, a = m_arr[..., 0], m_arr[..., 1], m_arr[..., 2], m_arr[..., 3]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    # Keep pale skin pixels unchanged; convert colored eyes/stars/mouth into cool goth monochrome
    is_skin = (r > 205) & (g > 175) & (b > 160) & (r > b + 5)
    # Darken open mouth / lip area slightly for gothic look
    is_mouth_pink = (r > 165) & (r - g > 30) & (r - b > 20)

    if expr_name == "star":
        # Sparkling cool silver-white stars with dark charcoal iris
        nr = np.clip(lum * 1.08, 0, 250)
        ng = np.clip(lum * 1.09, 0, 252)
        nb = np.clip(lum * 1.14, 0, 255)
    else:
        nr = np.clip(lum * 0.85, 0, 240)
        ng = np.clip(lum * 0.86, 0, 242)
        nb = np.clip(lum * 0.92, 0, 248)

    out_r = np.where(is_skin, r, np.where(is_mouth_pink, lum * 0.28, nr))
    out_g = np.where(is_skin, g, np.where(is_mouth_pink, lum * 0.27, ng))
    out_b = np.where(is_skin, b, np.where(is_mouth_pink, lum * 0.31, nb))
    m_goth = Image.fromarray(np.clip(np.stack([out_r, out_g, out_b, a], axis=-1), 0, 255).astype(np.uint8), mode="RGBA")

    # Tight soft mask strictly inside the face area (eyes + mouth) — zero overlap with black bangs/headdress
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((w * 0.29, h * 0.56, w * 0.71, h * 0.89), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=3.5))

    result = goth_base.copy()
    result.paste(m_goth, (0, 0), mask)
    return result


def remove_maid_outer_sleeves(torso: Image.Image) -> Image.Image:
    """Trim the protruding puffy dark-navy side sleeves off maid/torso so separate arms never double up."""
    arr = np.array(torso, dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    yy, xx = np.mgrid[0:h, 0:w]
    # Only target the upper-side sleeve shoulder pockets (outside the white shoulder frills)
    is_dark_navy = (r < 75) & (g < 85) & (b < 125)
    left_pocket = (xx < w * 0.27) & (yy > h * 0.12) & (yy < h * 0.44) & is_dark_navy
    right_pocket = (xx > w * 0.73) & (yy > h * 0.12) & (yy < h * 0.44) & is_dark_navy
    # Also erase the small sleeve bottom fringe right under the shoulder pockets
    left_edge = (xx < w * 0.23) & (yy > h * 0.14) & (yy < h * 0.47)
    right_edge = (xx > w * 0.77) & (yy > h * 0.14) & (yy < h * 0.47)
    drop = left_pocket | right_pocket | left_edge | right_edge
    arr[drop, 3] = 0
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")


def trim_under_chin_hair(head_img: Image.Image) -> Image.Image:
    """Erase the stray center back-hair tuft below the chin so neck/choker/collar stay visible."""
    arr = np.array(head_img.convert("RGBA"), dtype=np.float32)
    h, w, _ = arr.shape
    cx0, cx1 = int(w * 0.45), int(w * 0.55)
    center = arr[:, cx0:cx1]
    skin_mask = (center[..., 3] > 200) & (center[..., 0] > 200) & (center[..., 1] > 165) & (center[..., 2] > 150)
    ys = np.where(skin_mask.any(axis=1))[0]
    if len(ys) == 0:
        return head_img
    chin_y = int(ys[-1])
    cut_y = chin_y + 3
    if cut_y >= h:
        return head_img

    # Center neck band only — leaves left & right cheek-framing side locks untouched.
    x0, x1 = int(w * 0.34), int(w * 0.66)
    mask = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(mask)
    d.rectangle((x0, cut_y, x1, h), fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=1.0))
    m = np.array(mask, dtype=np.float32) / 255.0
    arr[..., 3] = arr[..., 3] * m
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")


def split_arm_at_elbow(arm_img: Image.Image, side: str) -> tuple[Image.Image, Image.Image]:
    """Split a chibi arm cleanly at the lace cuff onto a shared 100x124 canvas.

    - Equalizes total arm height to 86px with shoulder top at y=14 (both skins match).
    - Erases both peach skin AND its entire dark outline from upper_arm (zero ghost hand).
    - Preserves all 5 fingers with 24px bottom margin and zero double lace cuff.
    """
    CW, CH = 100, 124
    # Normalize trimmed arm height to 86px so maid & gothic have identical scale
    raw_alpha = arm_img.getchannel("A")
    rb = raw_alpha.point(lambda v: 255 if v > 24 else 0).getbbox()
    if not rb:
        raise RuntimeError(f"Empty arm image ({side})")
    cropped = arm_img.crop(rb)
    s = 86.0 / max(1, cropped.height)
    scaled = cropped.resize((max(1, round(cropped.width * s)), 86), Image.Resampling.LANCZOS)

    arr = np.array(scaled.convert("RGBA"), dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    skin_px = (a > 180) & (r > 195) & (g > 155) & (b > 135) & (r > b + 12)
    ys, xs = np.where(skin_px)
    if len(ys) == 0:
        raise RuntimeError(f"Could not detect forearm skin in arm ({side})")
    skin_top = int(ys.min())
    top_xs = xs[ys <= skin_top + 4]
    elbow_x = float(top_xs.mean())

    # Full forearm mask including dark outline around forearm & all 5 fingers, zero lace cuff bleed
    dilated = np.array(
        Image.fromarray((skin_px.astype(np.uint8) * 255), mode="L").filter(ImageFilter.MaxFilter(5)),
        dtype=np.uint8,
    ) > 127
    yy = np.arange(h)[:, None]
    forearm_mask = dilated & (yy >= skin_top)

    # upper_arm: erase peach skin AND its entire dark outline below the lace cuff
    upper_arr = arr.copy()
    upper_arr[forearm_mask & (yy >= skin_top + 5), 3] = 0
    upper_raw = Image.fromarray(np.clip(upper_arr, 0, 255).astype(np.uint8), mode="RGBA")

    # forearm: keep strictly skin forearm + outline + all fingers
    fore_arr = arr.copy()
    fore_arr[..., 3] = np.where(forearm_mask, fore_arr[..., 3], 0)
    # Add rounded 9px skin-colored elbow cap tucked up into the cuff so ±60deg bends never detach
    cap_y0 = max(0, skin_top - 9)
    cap_w = max(8, round(w * 0.16))
    cap_color = np.median(arr[skin_px & (yy <= skin_top + 6)], axis=0)
    cap_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(cap_layer).ellipse(
        (elbow_x - cap_w / 2, cap_y0, elbow_x + cap_w / 2, skin_top + 4),
        fill=(int(cap_color[0]), int(cap_color[1]), int(cap_color[2]), 255),
    )
    fore_img = Image.fromarray(np.clip(fore_arr, 0, 255).astype(np.uint8), mode="RGBA")
    cap_layer.alpha_composite(fore_img)
    fore_raw = cap_layer

    # Place onto spacious 100x124 canvas: shoulder top ALWAYS at y=14, elbow X aligned
    target_ex = 48.0 if side == "l" else 52.0
    ox = round(target_ex - elbow_x)
    oy = 14
    elbow_y = oy + skin_top

    upper_c = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    fore_c = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    upper_c.alpha_composite(upper_raw, (ox, oy))
    fore_c.alpha_composite(fore_raw, (ox, oy))

    # Relax forearm gently inward so neutral 0deg hangs softly near waist with all 5 fingers intact
    relax_deg = 16.0 if side == "l" else -16.0
    fore_c = fore_c.rotate(relax_deg, resample=Image.Resampling.BICUBIC, center=(target_ex, elbow_y))
    return upper_c, fore_c


def save_webp(img: Image.Image, rel: str, quality: int = 83) -> int:
    dest = OUT / f"{rel}.webp"
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, format="WEBP", quality=quality, method=6)
    return dest.stat().st_size


def main() -> None:
    sheets = {k: Image.open(v) for k, v in SHEETS.items()}

    # Head canvas size (identical across all 6 expressions per skin -> 0px jitter)
    HW, HH = 200, 174

    # === MAID SKIN ===
    maid_head_raw, _ = trim_and_resize(quad(sheets["maid_core"], 0, 0), 200)
    maid_heads = {
        "head": fit_to_canvas(maid_head_raw, HW, HH, align_bottom=True),
        "head_happy": fit_to_canvas(trim_and_resize(quad(sheets["expr_a"], 0, 0), 200)[0], HW, HH, align_bottom=True),
        "head_sleep": fit_to_canvas(trim_and_resize(quad(sheets["expr_a"], 0, 1), 200)[0], HW, HH, align_bottom=True),
        "head_star": fit_to_canvas(trim_and_resize(quad(sheets["expr_a"], 1, 0), 200)[0], HW, HH, align_bottom=True),
        "head_panic": fit_to_canvas(trim_and_resize(quad(sheets["expr_a"], 1, 1), 200)[0], HW, HH, align_bottom=True),
        "head_blank": fit_to_canvas(trim_and_resize(quad(sheets["expr_b_props"], 0, 0), 200)[0], HW, HH, align_bottom=True),
    }
    maid_back_hair, _ = trim_and_resize(quad(sheets["maid_core"], 0, 1), 200)
    maid_torso_raw, _ = trim_and_resize(quad(sheets["maid_core"], 1, 0), 172)
    maid_torso = remove_maid_outer_sleeves(maid_torso_raw)
    maid_tail, _ = trim_and_resize(quad(sheets["maid_core"], 1, 1), 124)
    maid_arm_l_raw, _ = trim_and_resize(quad(sheets["maid_limbs"], 0, 0), 96)
    maid_arm_r_raw, _ = trim_and_resize(quad(sheets["maid_limbs"], 0, 1), 96)
    maid_upper_l, maid_fore_l = split_arm_at_elbow(maid_arm_l_raw, "l")
    maid_upper_r, maid_fore_r = split_arm_at_elbow(maid_arm_r_raw, "r")
    maid_leg_l, _ = trim_and_resize(quad(sheets["maid_limbs"], 1, 0), 96)
    maid_leg_r, _ = trim_and_resize(quad(sheets["maid_limbs"], 1, 1), 96)

    # === FULL-DARK GOTHIC SKIN (ZERO RED, JET-BLACK HAIR, WINGED EYELINER, BLACK LIPS) ===
    goth_head_raw, _ = trim_and_resize(quad(sheets["gothic_dark"], 0, 0), 200)
    goth_base = fit_to_canvas(goth_head_raw, HW, HH, align_bottom=True)
    goth_heads = {
        "head": goth_base,
        "head_happy": fit_to_canvas(trim_and_resize(quad(sheets["gothic_expr"], 0, 0), 200)[0], HW, HH, align_bottom=True),
        "head_sleep": fit_to_canvas(trim_and_resize(quad(sheets["gothic_expr"], 0, 1), 200)[0], HW, HH, align_bottom=True),
        "head_star": fit_to_canvas(trim_and_resize(quad(sheets["gothic_expr"], 1, 0), 200)[0], HW, HH, align_bottom=True),
        "head_panic": fit_to_canvas(trim_and_resize(quad(sheets["gothic_expr"], 1, 1), 200)[0], HW, HH, align_bottom=True),
        "head_blank": build_gothic_expr_head(goth_base, maid_heads["head_blank"], "blank"),
    }
    goth_back_hair, _ = trim_and_resize(quad(sheets["gothic_dark"], 0, 1), 200)
    goth_torso, _ = trim_and_resize(quad(sheets["gothic_dark"], 1, 0), 172)
    goth_tail, _ = trim_and_resize(quad(sheets["gothic_dark"], 1, 1), 124)
    goth_arm_l_raw = to_goth_monochrome(trim_and_resize(quad(sheets["gothic_old"], 1, 0), 96)[0], keep_skin=True, darken_factor=0.68)
    goth_arm_r_raw = to_goth_monochrome(trim_and_resize(quad(sheets["gothic_old"], 1, 1), 96)[0], keep_skin=True, darken_factor=0.68)
    goth_upper_l, goth_fore_l = split_arm_at_elbow(goth_arm_l_raw, "l")
    goth_upper_r, goth_fore_r = split_arm_at_elbow(goth_arm_r_raw, "r")
    goth_leg_l = to_goth_monochrome(trim_and_resize(quad(sheets["gothic_legs_props"], 0, 0), 96)[0], keep_skin=True, darken_factor=0.64)
    goth_leg_r = to_goth_monochrome(trim_and_resize(quad(sheets["gothic_legs_props"], 0, 1), 96)[0], keep_skin=True, darken_factor=0.64)

    # === PROPS ===
    keyboard, _ = trim_and_resize(quad(sheets["gothic_legs_props"], 1, 0), 132)
    coffee, _ = trim_and_resize(quad(sheets["gothic_legs_props"], 1, 1), 84)
    book, _ = trim_and_resize(quad(sheets["expr_b_props"], 0, 1), 116)
    orb, _ = trim_and_resize(quad(sheets["expr_b_props"], 1, 1), 88)
    goth_coffee = to_goth_monochrome(coffee, keep_skin=False, darken_factor=0.38)

    to_save: dict[str, Image.Image] = {
        "maid/back_hair": maid_back_hair,
        "maid/torso": maid_torso,
        "maid/tail": maid_tail,
        "maid/upper_arm_l": maid_upper_l,
        "maid/upper_arm_r": maid_upper_r,
        "maid/forearm_l": maid_fore_l,
        "maid/forearm_r": maid_fore_r,
        "maid/leg_l": maid_leg_l,
        "maid/leg_r": maid_leg_r,
        "gothic/back_hair": goth_back_hair,
        "gothic/torso": goth_torso,
        "gothic/tail": goth_tail,
        "gothic/upper_arm_l": goth_upper_l,
        "gothic/upper_arm_r": goth_upper_r,
        "gothic/forearm_l": goth_fore_l,
        "gothic/forearm_r": goth_fore_r,
        "gothic/leg_l": goth_leg_l,
        "gothic/leg_r": goth_leg_r,
        "gothic/coffee": goth_coffee,
        "props/keyboard": keyboard,
        "props/coffee": coffee,
        "props/book": book,
        "props/orb": orb,
    }
    for k, im in maid_heads.items():
        to_save[f"maid/{k}"] = trim_under_chin_hair(im)
    for k, im in goth_heads.items():
        to_save[f"gothic/{k}"] = trim_under_chin_hair(im)

    total = 0
    for rel, im in to_save.items():
        q = 80 if "head_" in rel else 84
        sz = save_webp(im, rel, quality=q)
        total += sz
        print(f"{rel:22s} {im.width:3d}x{im.height:<3d}  {sz / 1024:5.1f} KiB")
    print(f"Total assets/rig/: {total / 1024:.1f} KiB ({len(to_save)} files)")


if __name__ == "__main__":
    main()
