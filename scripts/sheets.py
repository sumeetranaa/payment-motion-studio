"""Assemble contact sheets (max 1600 px wide) from a pass folder.
Usage: python3 scripts/sheets.py <passDir>"""
import sys, os
from PIL import Image, ImageDraw

d = sys.argv[1]
TIMES = ['0.15', '0.4', '0.6', '0.9', '1.4', '2.1', '3']


def grid(rows, out, cell_w=220, label_w=70):
    """rows: list of (label, [paths])"""
    cols = max(len(r[1]) for r in rows)
    first = Image.open(rows[0][1][0])
    cell_h = int(first.height * cell_w / first.width)
    W = label_w + cols * (cell_w + 4)
    H = len(rows) * (cell_h + 4)
    sheet = Image.new('RGB', (W, H), 'white')
    dr = ImageDraw.Draw(sheet)
    for ri, (label, paths) in enumerate(rows):
        y = ri * (cell_h + 4)
        dr.text((6, y + 6), label, fill=(0, 0, 0))
        for ci, p in enumerate(paths):
            im = Image.open(p).convert('RGB').resize((cell_w, cell_h), Image.LANCZOS)
            sheet.paste(im, (label_w + ci * (cell_w + 4), y))
    if sheet.width > 1600:
        sheet = sheet.resize((1600, int(sheet.height * 1600 / sheet.width)), Image.LANCZOS)
    sheet.save(os.path.join(d, out))


for direction in ['up', 'right']:
    grid([(s, [f'{d}/motion-{direction}-{s}-{t}.png' for t in TIMES]) for s in ['dash', 'spin', 'toss', 'bounce', 'custom']], f'sheet-motion-{direction}.png', cell_w=200)
grid([(m, [f'{d}/look-{m}-{f}.png' for f in ['polished', 'brushed', 'matte', 'worn']]) for m in ['gold', 'silver', 'bronze']], 'sheet-looks.png', cell_w=260)
grid([(g, [f'{d}/design-{g}-{i}.png' for i in range(4)]) for g in ['classic', 'minimal', 'guilloche', 'sunburst']], 'sheet-designs.png', cell_w=230)
grid([(r, [f'{d}/ripple-{r}-{t}.png' for t in ['1.75', '1.95', '2.15', '2.4', '2.75']]) for r in ['soft', 'echo', 'pulse', 'halo']], 'sheet-ripples.png', cell_w=230)
print('sheets done')
