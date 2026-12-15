#!/usr/bin/env python3
"""Turns the full-size AI images into the files the website serves (apps/web/public/img).

Usage: python3 tools/images/process.py <folder with the full-size exports>

Expected names in that folder (see docs/design/SHOT-LIST.md):
  hero.png, pose1.png ... pose5.png, closing.png   transparent cut-outs, 1320 x 1760
  pillar-<slug>.jpg                                 photos, 1600 x 1200

Cut-outs keep their full canvas, so every pose lines up when they are stacked and cross-faded. Pillar photos are
toned navy (a duotone from near-black navy to warm white), like the supporting photos in the design. Every image is
written as AVIF and WebP at several widths, so phones on a data bundle download only the size they show.
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'apps' / 'web' / 'public' / 'img'

CUTOUT_WIDTHS = (360, 540, 720, 1080)
PHOTO_WIDTHS = (480, 800, 1200)
NAVY_DARK = (11, 17, 31)
WARM_LIGHT = (243, 239, 230)


def save_all(im: Image.Image, dest: Path, widths, alpha: bool):
    dest.parent.mkdir(parents=True, exist_ok=True)
    for w in widths:
        h = round(im.height * w / im.width)
        r = im.resize((w, h), Image.LANCZOS)
        if not alpha:
            r = r.convert('RGB')
        r.save(dest.with_name(f'{dest.name}-{w}.avif'), quality=58 if alpha else 52, speed=4)
        r.save(dest.with_name(f'{dest.name}-{w}.webp'), quality=78 if alpha else 74, method=6)


def navy_tone(im: Image.Image) -> Image.Image:
    grey = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
    return ImageOps.colorize(grey, black=NAVY_DARK, white=WARM_LIGHT, mid=(96, 104, 128))


def main(src: Path):
    for name, out in [('hero', 'story/pose-0'), *[(f'pose{i}', f'story/pose-{i}') for i in range(1, 6)], ('closing', 'closing')]:
        f = src / f'{name}.png'
        if f.exists():
            save_all(Image.open(f).convert('RGBA'), OUT / out, CUTOUT_WIDTHS, alpha=True)
            print('cut-out', out)
    for f in sorted(src.glob('pillar-*.jpg')):
        slug = f.stem.removeprefix('pillar-')
        save_all(navy_tone(Image.open(f)), OUT / 'pillars' / slug, PHOTO_WIDTHS, alpha=False)
        print('pillar', slug)


if __name__ == '__main__':
    main(Path(sys.argv[1]))
