#!/usr/bin/env python3
"""Re-grades the served images to the Forest and Terracotta palette, in place (apps/web/public/img).

Usage: python3 tools/images/regrade.py [--cutouts]   (--cutouts re-runs only the poses and closing figure)

- Pillar photos: the old navy duotone becomes a forest duotone (forest to cream).
- Cut-outs (hero poses and closing figure): strong navy and blue tones (suits) shift to deep forest green.
  Skin, white shirts and greys are left as they are.
Every size is rebuilt from the largest file, as AVIF and WebP, like tools/images/process.py.
"""
import colorsys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
IMG = ROOT / 'apps' / 'web' / 'public' / 'img'
FOREST_DARK, FOREST_MID, CREAM = (8, 26, 21), (74, 95, 87), (250, 246, 240)


def forest_tone(im: Image.Image) -> Image.Image:
    grey = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
    return ImageOps.colorize(grey, black=FOREST_DARK, white=CREAM, mid=FOREST_MID)


def blue_to_forest(im: Image.Image) -> Image.Image:
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            deg = h * 360
            if 175 <= deg <= 255 and s > 0.15:
                # Weight the shift by how clearly blue the pixel is, so edges blend.
                w = min(1.0, (s - 0.15) / 0.2) * min(1.0, min(deg - 175, 255 - deg) / 8)
                nh = (deg + (156 - deg) * w) / 360
                nr, ng, nb = colorsys.hls_to_rgb(nh, l * (1 - 0.18 * w), s * (1 - 0.3 * w))
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    return im


def rebuild(stem: Path, widths, fn, alpha: bool):
    widths = sorted(widths)
    src = Image.open(stem.with_name(f'{stem.name}-{widths[-1]}.webp'))
    out = fn(src.convert('RGBA' if alpha else 'RGB'))
    for w in widths:
        r = out.resize((w, round(out.height * w / out.width)), Image.LANCZOS)
        if not alpha:
            r = r.convert('RGB')
        r.save(stem.with_name(f'{stem.name}-{w}.avif'), quality=58 if alpha else 52, speed=4)
        r.save(stem.with_name(f'{stem.name}-{w}.webp'), quality=78 if alpha else 74, method=6)
    print('regraded', stem.relative_to(IMG))


def main(only_cutouts=False):
    for f in [] if only_cutouts else sorted((IMG / 'pillars').glob('*-1200.webp')):
        rebuild(f.with_name(f.name.removesuffix('-1200.webp')), (480, 800, 1200), forest_tone, alpha=False)
    for f in sorted((IMG / 'story').glob('*-1080.webp')) + [IMG / 'closing-1080.webp']:
        rebuild(f.with_name(f.name.removesuffix('-1080.webp')), (360, 540, 720, 1080), blue_to_forest, alpha=True)


if __name__ == '__main__':
    import sys
    main(only_cutouts='--cutouts' in sys.argv)
