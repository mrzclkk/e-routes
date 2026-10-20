"""Google Play telefon ekran görüntüleri: Android ham görüntü -> başlıklı, Android çerçeveli tanıtım görseli.

App Store setinin (docs/app-store-ekran-goruntuleri/magaza/uret.py) Android uyarlaması: aynı sahneler,
aynı başlıklar, aynı arka plan. Fark: iPhone çerçevesi yerine Pixel tarzı çerçeve (ince kenarlık, delik kamera)
ve Play'in oran sınırı (uzun kenar <= 2 x kısa kenar) için 1440x2800.

Çalıştır: python3 -I docs/play-magaza-gorselleri/uret-android.py [sahne-adı ...]
Girdi: docs/play-magaza-gorselleri/ham/<sahne>.png (emülatör, 1080x2424)
Çıktı: docs/play-magaza-gorselleri/telefon/<sahne>.png
"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

KOK = os.path.dirname(os.path.abspath(__file__))
GIRDI = KOK + '/ham'
CIKTI = KOK + '/telefon'
W, H = 1440, 2800
KX, KY = W / 1320, H / 2868  # iOS tuvalinden (1320x2868) ölçek
SS = 2  # çizgisel şekiller için süper örnekleme

BG_UST, BG_ALT = (230, 252, 247), (212, 245, 236)
INK = (14, 22, 30)
NAVY = (13, 34, 51)
YESIL_A, YESIL_B = (18, 176, 130), (5, 112, 84)

SAHNELER = [
    ('01-harita-istasyonlar', 'Yakınındaki şarj\nistasyonları bir bakışta'),
    ('02-filtreli-liste-dc', 'Hızlı şarj istasyonlarını\ntek dokunuşla filtrele'),
    ('03-istasyon-detayi', 'Canlı doluluk ve soket\nbilgisi elinin altında'),
    ('04-yol-tarifi-rota', 'Rotanı planla,\ndurakları sen belirle'),
    ('05-rota-ustu-istasyonlar', 'Şarj molalarını düşünmene\ngerek yok, biz planladık'),
    ('06-surus-ekrani', 'Adım adım yönlendirmeyle\nyoluna devam et'),
    ('07-profil', 'Hesabın, desteğin ve yasal\nbilgiler tek yerde'),
    ('08-tercihler', 'Haritayı kendi tarzına\ngöre ayarla'),
]


def font(boyut, ad='Bold'):
    f = ImageFont.truetype('/System/Library/Fonts/SFNS.ttf', boyut)
    f.set_variation_by_name(ad)
    return f


def rrect_mask(boyut, yaricap, ss=3):
    w, h = boyut
    m = Image.new('L', (w * ss, h * ss), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * ss - 1, h * ss - 1), radius=yaricap * ss, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def arka_plan():
    bg = Image.new('RGB', (W, H))
    px = bg.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(BG_UST[i] + (BG_ALT[i] - BG_UST[i]) * t) for i in range(3))
        for x in range(W):
            px[x, y] = c
    return bg.convert('RGBA')


def bez(p0, p1, p2, p3, n=60):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        x = u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def sus():
    """Sol altta lacivert tepe + onu saran yeşil şerit (cihazın ARKASINDA). iOS ile aynı eğri, tuvale ölçekli."""
    boyut = (W * SS, H * SS)
    katman = Image.new('RGBA', boyut, (0, 0, 0, 0))

    def olcekle(pts):
        return [(x * KX * SS, y * KY * SS) for x, y in pts]

    kenar = bez((-80, 1700), (70, 1630), (195, 1830), (250, 2060)) + bez((250, 2060), (305, 2290), (390, 2540), (580, 2960))
    # 1) geniş, saydam açık yeşil halka (derinlik)
    m0 = Image.new('L', boyut, 0)
    d0 = ImageDraw.Draw(m0)
    r0 = 180 * KX * SS
    for (x, y) in olcekle(kenar):
        d0.ellipse((x - r0, y - r0, x + r0, y + r0), fill=255)
    halka = Image.new('RGBA', boyut, (18, 176, 130, 0))
    halka.putalpha(m0.point(lambda v: int(v * 0.16)))
    katman.alpha_composite(halka)
    # 2) yeşil şerit (gradyan)
    m2 = Image.new('L', boyut, 0)
    d2 = ImageDraw.Draw(m2)
    gen = 215 * KX * SS
    for (x, y) in olcekle(kenar):
        d2.ellipse((x - gen / 2, y - gen / 2, x + gen / 2, y + gen / 2), fill=255)
    grad = Image.new('RGBA', boyut)
    gp = grad.load()
    y0, y1 = 1600 * KY, 2868 * KY
    for y in range(boyut[1]):
        t = min(1, max(0, (y / SS - y0) / (y1 - y0)))
        c = tuple(round(YESIL_A[i] + (YESIL_B[i] - YESIL_A[i]) * t) for i in range(3)) + (255,)
        for x in range(boyut[0]):
            gp[x, y] = c
    katman.paste(grad, (0, 0), m2)
    # 3) lacivert tepe: aynı çizgi, aşağı/içeri kaydırılmış
    kay = [(x - 25, y + 135) for x, y in kenar]
    poly = [(-80, 2960)] + kay + [(580, 2960)]
    m = Image.new('L', boyut, 0)
    ImageDraw.Draw(m).polygon(olcekle(poly), fill=255)
    katman.paste(Image.new('RGBA', boyut, NAVY + (255,)), (0, 0), m)
    return katman.resize((W, H), Image.LANCZOS)


def cihaz(ekran):
    """Ekran görüntüsünü Pixel tarzı (ince kenarlık, delik kamera) bir Android telefona koyar. (RGBA) + ölçüler."""
    sw = 960
    sh = round(sw * ekran.size[1] / ekran.size[0])
    b, rim = 16, 5
    fw, fh = sw + 2 * (b + rim), sh + 2 * (b + rim)
    r_ekran = 100
    r_govde = r_ekran + b
    r_dis = r_govde + rim
    pad = 40
    tuval = Image.new('RGBA', (fw + 2 * pad, fh + 2 * pad), (0, 0, 0, 0))
    ox, oy = pad, pad

    # dış metal kenar (soldan sağa koyu-açık-koyu gradyan)
    rim_g = Image.new('RGBA', (fw, fh))
    rp = rim_g.load()
    for x in range(fw):
        t = x / (fw - 1)
        tt = 0.5 - 0.5 * math.cos(2 * math.pi * t)
        c = round(150 - 85 * tt)
        for y in range(fh):
            rp[x, y] = (c, c + 2, c + 5, 255)
    tuval.paste(rim_g, (ox, oy), rrect_mask((fw, fh), r_dis))
    # siyah gövde
    siyah = Image.new('RGBA', (fw - 2 * rim, fh - 2 * rim), (8, 8, 10, 255))
    tuval.paste(siyah, (ox + rim, oy + rim), rrect_mask((fw - 2 * rim, fh - 2 * rim), r_govde))
    # ekran
    e = ekran.resize((sw, sh), Image.LANCZOS).convert('RGBA')
    tuval.paste(e, (ox + rim + b, oy + rim + b), rrect_mask((sw, sh), r_ekran))
    # delik kamera (emülatör görüntüsünde çizilmiyor)
    cx, cy, r = ox + rim + b + sw // 2, oy + rim + b + round(sw * 0.052), 18
    m = Image.new('L', (4 * 2 * r, 4 * 2 * r), 0)
    ImageDraw.Draw(m).ellipse((0, 0, 4 * 2 * r - 1, 4 * 2 * r - 1), fill=255)
    m = m.resize((2 * r, 2 * r), Image.LANCZOS)
    tuval.paste(Image.new('RGBA', (2 * r, 2 * r), (4, 4, 6, 255)), (cx - r, cy - r), m)
    # yan düğmeler (Pixel: güç + ses sağda)
    d = ImageDraw.Draw(tuval)
    gri = (58, 60, 66, 255)
    kenar = (126, 130, 136, 255)

    def dugme(x, y, w, h):
        d.rounded_rectangle((x, y, x + w, y + h), radius=3, fill=gri, outline=kenar, width=1)

    dugme(ox + fw - 1, oy + 520, 7, 120)   # güç
    dugme(ox + fw - 1, oy + 700, 7, 210)   # ses
    return tuval, (fw, fh, pad)


def gol(sahne_boyut, kutu, sapma=(0, 26), bulaniklik=38, opaklik=0.34):
    w, h = sahne_boyut
    fw, fh, x, y = kutu
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((x + sapma[0], y + sapma[1], x + fw + sapma[0], y + fh + sapma[1]), radius=125, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(bulaniklik))
    a = m.point(lambda v: int(v * opaklik))
    s = Image.new('RGBA', (w, h), (6, 30, 30, 0))
    s.putalpha(a)
    return s


def baslik(img, metin):
    d = ImageDraw.Draw(img)
    f = font(88, 'Bold')
    satirlar = metin.split('\n')
    for s, cy in zip(satirlar, [218, 326]):
        w = d.textlength(s, font=f)
        d.text(((W - w) / 2, cy), s, font=f, fill=INK + (255,), anchor='lm')


def uret(ad, metin):
    kaynak = Image.open(f'{GIRDI}/{ad}.png').convert('RGB')
    img = arka_plan()
    img.alpha_composite(sus())
    tuval, (fw, fh, pad) = cihaz(kaynak)
    x = (W - fw) // 2
    y = 500
    img.alpha_composite(gol((W, H), (fw, fh, x, y)))
    img.alpha_composite(tuval, (x - pad, y - pad))
    baslik(img, metin)
    out = img.convert('RGB')
    os.makedirs(CIKTI, exist_ok=True)
    out.save(f'{CIKTI}/{ad}.png', optimize=True)
    return out


if __name__ == '__main__':
    secili = sys.argv[1:]
    for ad, metin in SAHNELER:
        if secili and ad not in secili:
            continue
        o = uret(ad, metin)
        print(ad, o.size, o.mode)
