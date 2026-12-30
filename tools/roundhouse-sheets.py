#!/usr/bin/env python3
"""Anonymised drawing crops for the house-process stations. Reads the final drawing SVGs (read-only),
drops every text outside the crop and every text that names a person, place, brand or amount, then renders a JPEG.
Usage: python3 tools/roundhouse-sheets.py <dir with v9_clean_svg_en and v9_clean_svg_pt> [dump.txt]"""
import sys, re, glob, io, os
import xml.etree.ElementTree as ET
import cairosvg
from PIL import Image
NS = 'http://www.w3.org/2000/svg'; ET.register_namespace('', NS)
src = sys.argv[1]; dump = open(sys.argv[2], 'w') if len(sys.argv) > 2 else None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'chain'); os.makedirs(out, exist_ok=True)
# name: (sheet, x, y, w, h in mm, width px)
CROPS = {'sections': ('05', 12, 40, 390, 218, 2000), 'plan': ('06', 18, 40, 246, 196, 1600), 'posts': ('01', 16, 38, 232, 202, 1500),
         'joints': ('03', 8, 22, 404, 235, 2000)}
# RH_BAN: path to a private file (kept outside this repo) with one regex alternation of names and places to strip
names = open(os.environ['RH_BAN']).read().strip(); assert names
BAN = re.compile(r"\b(" + names + r"|ceo|eur|euros?|prices?|costs?|pre[cç]os?|custos?|iva|simpson|intello|rothoblaas|rev|feedback|patch|owner|client|cliente|dono|propriet\w+|plumber|canalizador|engineer|engenheiro|option|op[cç][aã]o|historical|hist[oó]ric\w+)\b|€|2026|v[0-9]", re.I)
for lang in ('en', 'pt'):
    for name, (n, x, y, w, h, px) in CROPS.items():
        root = ET.parse(glob.glob(f'{src}/v9_clean_svg_{lang}/B-{n}_*.svg')[0]).getroot()
        for parent in list(root.iter()):
            for e in list(parent):
                tag = e.tag.split('}')[-1]
                if tag in ('title', 'desc', 'metadata'): parent.remove(e); continue
                if tag != 'text': continue
                t = ''.join(e.itertext()); tx, ty = float(e.get('x', -1)), float(e.get('y', -1))
                if not (x <= tx <= x + w and y <= ty <= y + h) or BAN.search(t): parent.remove(e); continue
                if dump: dump.write(f'{lang} {name}: {t}\n')
        root.set('viewBox', f'{x} {y} {w} {h}'); root.set('width', str(px)); root.set('height', str(round(px * h / w)))
        png = cairosvg.svg2png(bytestring=ET.tostring(root), background_color='white')
        Image.open(io.BytesIO(png)).convert('RGB').save(f'{out}/{name}-{lang}.jpg', quality=82, optimize=True, progressive=True)
        print(name, lang, os.path.getsize(f'{out}/{name}-{lang}.jpg') // 1024, 'KB')
