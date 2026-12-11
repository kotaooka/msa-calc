import math
from qcw_og import EN, K, SOFT, render

OUT = "og.png"
NAME = ["測定システム解析"]
SUBTITLE = ["ゲージR&R・偏り・直線性・安定性を", "ブラウザだけで計算（AIAG MSA第4版）"]
CHIPS = [["ゲージR&R（ANOVA）", "偏り / 直線性"], ["安定性", "Type-1", "計数値κ"]]
FIG_W = 360
if EN:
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


render(OUT, NAME, SUBTITLE, CHIPS, figure)
