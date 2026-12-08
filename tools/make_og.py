import math, pathlib, sys
from PIL import Image, ImageDraw, ImageFont

# ---- ツールごとに変えるところ ----
OUT = "og.png"
NAME = ["測定システム解析"]
SUBTITLE = ["ゲージR&R・偏り・直線性・安定性を", "ブラウザだけで計算（AIAG MSA第4版）"]
CHIPS = [["ゲージR&R（ANOVA）", "偏り / 直線性"], ["安定性", "Type-1", "計数値κ"]]
FIG_W = 360
EN = "--en" in sys.argv
if EN:
    sys.argv.remove("--en")
    OUT = "og-en.png"
    NAME = ["Measurement", "System Analysis"]
    SUBTITLE = ["Gage R&R, bias, linearity, and stability", "in your browser (AIAG MSA 4th ed.)"]
    CHIPS = [["Gage R&R (ANOVA)", "Bias / Linearity"], ["Stability", "Type-1", "Kappa"]]


def figure(d, font):
    c, R = FIG_W / 2, FIG_W / 2 - 4
    d.ellipse([(c - R) * K, (c - R) * K, (c + R) * K, (c + R) * K], outline=(255, 255, 255), width=7 * K)
    for i in range(-12, 13):
        a = math.radians(i * 11.25)
        major = i % 4 == 0
        r0, r1 = R - (44 if major else 30), R - 22
        if major and i == 0:
            r0 = R - 54
        d.line([((c + r0 * math.sin(a)) * K, (c - r0 * math.cos(a)) * K), ((c + r1 * math.sin(a)) * K, (c - r1 * math.cos(a)) * K)],
               fill=(255, 255, 255, 230 if major else 140), width=(4 if major else 3) * K)
    ra = R - 60
    d.arc([(c - ra) * K, (c - ra) * K, (c + ra) * K, (c + ra) * K], -90 - 11, -90 + 11, fill=(255, 255, 255, 120), width=9 * K)
    a = math.radians(6)
    tip = (c + (R - 66) * math.sin(a), c - (R - 66) * math.cos(a))
    d.line([(c * K, c * K), (tip[0] * K, tip[1] * K)], fill=(255, 255, 255), width=7 * K)
    d.ellipse([(c - 16) * K, (c - 16) * K, (c + 16) * K, (c + 16) * K], fill=(255, 255, 255))
    d.text((c * K, (c + 82) * K), "%GRR", font=font("Regular", 32), fill=SOFT, anchor="mm")


# ---- ここから下は QC Workbench の og 画像で共通（qc-workbench-new-tool の references/images.md） ----
REPO = pathlib.Path(__file__).resolve().parent.parent
FONT_DIRS = [pathlib.Path(sys.argv[1])] if len(sys.argv) > 1 else [pathlib.Path("C:/Windows/Fonts"), pathlib.Path.home() / ".fonts"]
FONT_FILES = {"Regular": ["BIZUDPGothic-Regular.ttf", "BIZ-UDGothicR.ttc"], "Bold": ["BIZUDPGothic-Bold.ttf", "BIZ-UDGothicB.ttc"]}
TOP, BOTTOM = (29, 92, 150), (26, 83, 136)
SOFT = (222, 232, 244)
K = 2
MARGIN, GAP = 72, 48


def font(weight, size):
    for d in FONT_DIRS:
        for name in FONT_FILES[weight]:
            path = d / name
            if not path.exists():
                continue
            for index in range(4):
                try:
                    f = ImageFont.truetype(str(path), size * K, index=index)
                except OSError:
                    break
                if f.getname()[0] == "BIZ UDPGothic":
                    return f
    sys.exit(f"BIZ UDPGothic（{weight}）が見つからない。フォントのフォルダを引数で指定する")


def main():
    W, H = 1200 * K, 630 * K
    im = Image.new("RGB", (W, H))
    g = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        g.line([(0, y), (W, y)], fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)))

    left = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(left)
    d.text((0, 0), "QC Workbench", font=font("Regular", 28), fill=SOFT)
    y = 44
    for line in NAME:
        d.text((-2 * K, y * K), line, font=font("Bold", 66), fill=(255, 255, 255))
        y += 80
    y += 16
    for line in SUBTITLE:
        d.text((0, y * K), line, font=font("Regular", 27), fill=SOFT)
        y += 42
    y += 26
    pf = font("Regular", 22)
    for row in CHIPS:
        x = 0
        for name in row:
            w = d.textlength(name, font=pf) + 40 * K
            d.rounded_rectangle([x, y * K, x + w, (y + 46) * K], radius=23 * K, fill=(255, 255, 255, 28), outline=(255, 255, 255, 110), width=2 * K)
            d.text((x + 20 * K, (y + 9) * K), name, font=pf, fill=(255, 255, 255))
            x += w + 12 * K
        y += 56

    right = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    figure(ImageDraw.Draw(right), font)

    lb, rb = left.getbbox(), right.getbbox()
    M = MARGIN * K
    lx, ly = M - lb[0], (H - (lb[3] - lb[1])) // 2 - lb[1]
    rx, ry = W - M - rb[2], (H - (rb[3] - rb[1])) // 2 - rb[1]
    assert lb[2] + lx + GAP * K <= rb[0] + rx, "左の文字と右の図が近すぎる"
    assert ly + lb[1] >= M // 2, "上下の余白が狭すぎる"
    im.paste(left, (lx, ly), left)
    im.paste(right, (rx, ry), right)
    im.resize((1200, 630), Image.LANCZOS).save(REPO / OUT, optimize=True)
    print(f"{OUT} を書き出した")


if __name__ == "__main__":
    main()
