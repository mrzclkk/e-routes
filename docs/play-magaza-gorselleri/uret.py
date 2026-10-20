"""Google Play mağaza görselleri: 512 ikon + 1024x500 öne çıkan grafik.

Çalıştır: python3 docs/play-magaza-gorselleri/uret.py
Kaynak: assets/icon.png. Renkler iOS tanıtım görselleriyle aynı (app-store-ekran-goruntuleri/magaza/uret.py).
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

KOK = os.path.dirname(os.path.abspath(__file__))
PROJE = os.path.abspath(os.path.join(KOK, '..', '..'))

BG_UST, BG_ALT = (230, 252, 247), (212, 245, 236)
INK = (14, 22, 30)
NAVY = (13, 34, 51)
YESIL_A, YESIL_B = (18, 176, 130), (5, 112, 84)
SS = 3


def font(boyut, ad='Bold'):
    f = ImageFont.truetype('/System/Library/Fonts/SFNS.ttf', boyut)
    f.set_variation_by_name(ad)
    return f


def rrect_mask(boyut, yaricap, ss=3):
    w, h = boyut
    m = Image.new('L', (w * ss, h * ss), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * ss - 1, h * ss - 1), radius=yaricap * ss, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def bez(p0, p1, p2, p3, n=60):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append((
            u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
            u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
        ))
    return pts


def ikon512():
    src = Image.open(os.path.join(PROJE, 'assets', 'icon.png')).convert('RGBA')
    out = src.resize((512, 512), Image.LANCZOS)
    out.save(os.path.join(KOK, 'ikon-512.png'), optimize=True)
    return out


def one_cikan():
    W, H = 1024, 500
    img = Image.new('RGBA', (W, H))
    px = img.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(BG_UST[i] + (BG_ALT[i] - BG_UST[i]) * t) for i in range(3)) + (255,)
        for x in range(W):
            px[x, y] = c

    # sağ altta yeşil şerit + lacivert tepe (iOS görsellerindeki dil)
    boyut = (W * SS, H * SS)
    katman = Image.new('RGBA', boyut, (0, 0, 0, 0))
    kenar = bez((1100, 230), (930, 250), (860, 380), (760, 560))
    olc = lambda pts: [(x * SS, y * SS) for x, y in pts]
    m = Image.new('L', boyut, 0)
    d = ImageDraw.Draw(m)
    for (x, y) in olc(kenar):
        r = 70 * SS
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    grad = Image.new('RGBA', boyut)
    gp = grad.load()
    for y in range(boyut[1]):
        t = min(1, max(0, (y / SS - 200) / 300))
        c = tuple(round(YESIL_A[i] + (YESIL_B[i] - YESIL_A[i]) * t) for i in range(3)) + (255,)
        for x in range(boyut[0]):
            gp[x, y] = c
    katman.paste(grad, (0, 0), m)
    kay = [(x + 18, y + 54) for x, y in kenar]
    poly = [(1100, 600)] + kay + [(760, 600)]
    mn = Image.new('L', boyut, 0)
    ImageDraw.Draw(mn).polygon(olc(poly), fill=255)
    katman.paste(Image.new('RGBA', boyut, NAVY + (255,)), (0, 0), mn)
    img.alpha_composite(katman.resize((W, H), Image.LANCZOS))

    # ikon karosu (gölgeli, yuvarlak köşeli)
    boy = 264
    x0, y0 = 90, (H - boy) // 2
    ikon = Image.open(os.path.join(PROJE, 'assets', 'icon.png')).convert('RGBA').resize((boy, boy), Image.LANCZOS)
    mk = rrect_mask((boy, boy), 60)
    golge = Image.new('L', (W, H), 0)
    ImageDraw.Draw(golge).rounded_rectangle((x0, y0 + 14, x0 + boy, y0 + boy + 14), radius=60, fill=255)
    golge = golge.filter(ImageFilter.GaussianBlur(20)).point(lambda v: int(v * 0.30))
    gk = Image.new('RGBA', (W, H), (6, 30, 30, 0))
    gk.putalpha(golge)
    img.alpha_composite(gk)
    img.paste(ikon, (x0, y0), mk)

    # metin
    dr = ImageDraw.Draw(img)
    tx = x0 + boy + 56
    dr.text((tx, 175), 'E-Route', font=font(96, 'Bold'), fill=INK + (255,), anchor='ls')
    f2 = font(46, 'Semibold')
    dr.text((tx, 245), 'Enerjini bul,', font=f2, fill=NAVY + (255,), anchor='ls')
    dr.text((tx, 302), 'yoluna devam et.', font=f2, fill=NAVY + (255,), anchor='ls')
    dr.text((tx, 360), 'Elektrikli araçlar için', font=font(28, 'Medium'), fill=(74, 98, 112, 255), anchor='ls')

    out = img.convert('RGB')
    out.save(os.path.join(KOK, 'one-cikan-grafik-1024x500.png'), optimize=True)
    return out


if __name__ == '__main__':
    print('ikon-512.png', ikon512().size)
    print('one-cikan-grafik-1024x500.png', one_cikan().size)
