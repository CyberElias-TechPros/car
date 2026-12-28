#!/usr/bin/env python3
"""Generate responsive width variants (480/800/1280w) for stock WebP photos.

Frontend <img> tags reference the originals and add srcset/sizes via the
carSrcSet() helper (web/src/main.jsx), which only emits /cars/ and /parts/
URLs ending in .webp. Re-run after adding new stock photos:
  python3 scripts/gen-image-variants.py
Requires ImageMagick (convert + identify). Committed variants = zero runtime cost.
"""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
WIDTHS = [480, 800, 1280]
QUALITY = '82'
for d in ('public/cars', 'public/parts'):
    folder = ROOT / d
    for f in sorted(folder.glob('*.webp')):
        if re.search(r'-\d+\.webp$', f.name):
            continue
        w = int(subprocess.check_output(['identify', '-format', '%w', str(f)]).decode())
        for tw in WIDTHS:
            out = f.with_name(f'{f.stem}-{tw}.webp')
            if w > tw and not out.exists():
                subprocess.run(['convert', str(f), '-resize', f'{tw}x', '-quality', QUALITY, str(out)], check=True)
                print(f'{out.relative_to(ROOT)}  ({out.stat().st_size//1024}KB, from {w}w)')
print('variants done')
