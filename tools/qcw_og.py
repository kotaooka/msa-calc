import pathlib, sys
from PIL import Image, ImageDraw, ImageFont

REPO = pathlib.Path(__file__).resolve().parent.parent
EN = '--en' in sys.argv
FONT_FILES = {'Regular': ['BIZUDPGothic-Regular.ttf', 'BIZ-UDGothicR.ttc'], 'Bold': ['BIZUDPGothic-Bold.ttf', 'BIZ-UDGothicB.ttc']}
TOP, BOTTOM = (29, 92, 150), (26, 83, 136)
SOFT = (222, 232, 244)
K = 2
MARGIN, GAP = 72, 48


def font_dirs():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    return [pathlib.Path(args[0])] if args else [pathlib.Path('C:/Windows/Fonts'), pathlib.Path.home() / '.fonts']


def font(weight, size):
    for d in font_dirs():
        for name in FONT_FILES[weight]:
            path = d / name
            if not path.exists():
                continue
            for index in range(4):
                try:
                    f = ImageFont.truetype(str(path), size * K, index=index)
                except OSError:
                    break
                if f.getname()[0] == 'BIZ UDPGothic':
                    return f
    sys.exit(f'BIZ UDPGothic（{weight}）が見つからない。フォントのフォルダを引数で指定する')


def render(out, name, subtitle, chips, figure):
    W, H = 1200 * K, 630 * K
    im = Image.new('RGB', (W, H))
    g = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        g.line([(0, y), (W, y)], fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)))

    left = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(left)
    d.text((0, 0), 'QC Workbench', font=font('Regular', 28), fill=SOFT)
    y = 44
    for line in name:
        d.text((-2 * K, y * K), line, font=font('Bold', 66), fill=(255, 255, 255))
        y += 80
    y += 16
    for line in subtitle:
        d.text((0, y * K), line, font=font('Regular', 27), fill=SOFT)
        y += 42
    y += 26
    pf = font('Regular', 22)
    for row in chips:
        x = 0
        for chip in row:
            w = d.textlength(chip, font=pf) + 40 * K
            d.rounded_rectangle([x, y * K, x + w, (y + 46) * K], radius=23 * K, fill=(255, 255, 255, 28), outline=(255, 255, 255, 110), width=2 * K)
            d.text((x + 20 * K, (y + 9) * K), chip, font=pf, fill=(255, 255, 255))
            x += w + 12 * K
        y += 56

    right = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    figure(ImageDraw.Draw(right), font)

    lb, rb = left.getbbox(), right.getbbox()
    M = MARGIN * K
    lx, ly = M - lb[0], (H - (lb[3] - lb[1])) // 2 - lb[1]
    rx, ry = W - M - rb[2], (H - (rb[3] - rb[1])) // 2 - rb[1]
    assert lb[2] + lx + GAP * K <= rb[0] + rx, '左の文字と右の図が近すぎる'
    assert ly + lb[1] >= M // 2, '上下の余白が狭すぎる'
    im.paste(left, (lx, ly), left)
    im.paste(right, (rx, ry), right)
    im.resize((1200, 630), Image.LANCZOS).save(REPO / out, optimize=True)
    print(f'{out} を書き出した')
