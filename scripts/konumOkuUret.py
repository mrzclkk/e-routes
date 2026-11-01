#!/usr/bin/env python3
"""
Sürüş ekranındaki canlı konum okunun görselini üretir (assets/konum-oku*.png).

Çalıştır (Pillow + numpy gerekir):

    python3 scripts/konumOkuUret.py            # assets/ altına 1x, 2x, 3x yazar
    python3 scripts/konumOkuUret.py --onizleme /tmp/konum-oku-onizleme.png

Neden kod değil resim: harita işaretinin (`KonumOku`) görünümü bir bitmap'e
çevriliyor; gradyan ve yumuşak gölge `View` ile çizilemiyor, projede SVG/gradyan
kütüphanesi de yok. Resim `Marker.image` ile veriliyor (görünüm bitmap'e
alınmıyor, yüklenme yarışı yok). Gölge ve hale YÖNSÜZ (merkezden simetrik):
ok haritayla birlikte döndüğü için yönlü bir gölge de dönerdi.

Renkler burada, ekran kodunda değil — ekranlara hex yazılmaz kuralı bu betik
için geçerli değil, çıktı bir resim. Rengi değiştirmek için aşağıdaki
`SOL_UST`... sabitlerini düzenleyip betiği yeniden çalıştır.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# --- Ölçüler (pt). Tuval 72x72 pt; 1x/2x/3x çıktıları aynı ana resimden iner. ---
TUVAL_PT = 72
ANA = 12  # ana resimde 1 pt = 12 piksel (864 px)

# Okun köşeleri (merkeze göre, pt; y aşağı). Google'ın gezinti okuna yakın oran.
UC = (0.0, -18.0)
SAG = (15.5, 18.0)
CENTIK = (0.0, 9.0)
SOL = (-15.5, 18.0)

# Gövde: sol yüz açık, sağ yüz koyu (katlanmış ok görünümü); her yüz uçtan
# kanatlara doğru biraz koyulaşır. (R, G, B)
SOL_UST = (118, 183, 255)
SOL_ALT = (58, 133, 244)
SAG_UST = (46, 120, 232)
SAG_ALT = (24, 84, 196)

KENAR_PT = 2.6  # beyaz kenarın kalınlığı
GOVDE_YUVARLAMA_PT = 1.2  # köşe yuvarlama
GOLGE_YUMUSAKLIK_PT = 4.2
GOLGE_ALFA = 0.40
GOLGE_RENK = (11, 31, 58)
HALE_YARICAP_PT = 31
HALE_ALFA = 0.15
HALE_RENK = (66, 133, 244)


def piksel(pt: float) -> float:
    return pt * ANA


def maske_ok() -> Image.Image:
    """Okun düz kenarlı çokgen maskesi (L, ana boyutta)."""
    boyut = TUVAL_PT * ANA
    m = Image.new("L", (boyut, boyut), 0)
    merkez = boyut / 2
    noktalar = [
        (merkez + piksel(x), merkez + piksel(y)) for x, y in (UC, SAG, CENTIK, SOL)
    ]
    ImageDraw.Draw(m).polygon(noktalar, fill=255)
    return m


def yuvarla(maske: Image.Image, sigma_pt: float, esik: float = 0.5) -> Image.Image:
    """Bulanıklaştır + eşikle: köşeler yuvarlanır."""
    b = np.asarray(maske.filter(ImageFilter.GaussianBlur(piksel(sigma_pt))), dtype=np.float32)
    return Image.fromarray(((b / 255.0) >= esik).astype(np.uint8) * 255, "L")


def genislet(maske: Image.Image, sigma_pt: float, esik: float = 0.2) -> Image.Image:
    """Düşük eşikle: kenar her yönde eşit, yuvarlak genişler."""
    return yuvarla(maske, sigma_pt, esik)


def yumusak(maske: Image.Image, sigma_pt: float) -> np.ndarray:
    return (
        np.asarray(maske.filter(ImageFilter.GaussianBlur(piksel(sigma_pt))), dtype=np.float32)
        / 255.0
    )


def renkli(rgb: tuple[int, int, int], alfa: np.ndarray) -> np.ndarray:
    h, w = alfa.shape
    out = np.zeros((h, w, 4), dtype=np.float32)
    out[..., 0], out[..., 1], out[..., 2] = rgb
    out[..., 3] = alfa * 255.0
    return out


def uzerine(taban: np.ndarray, ust: np.ndarray) -> np.ndarray:
    """Düz (premultiplied olmayan) RGBA float dizilerini 'over' ile birleştirir."""
    a_u = ust[..., 3:4] / 255.0
    a_t = taban[..., 3:4] / 255.0
    a_s = a_u + a_t * (1 - a_u)
    renk = np.where(
        a_s > 0,
        (ust[..., :3] * a_u + taban[..., :3] * a_t * (1 - a_u)) / np.maximum(a_s, 1e-6),
        0,
    )
    return np.concatenate([renk, a_s * 255.0], axis=-1)


def dikey_gradyan(boyut: int, ust: tuple[int, int, int], alt: tuple[int, int, int]) -> np.ndarray:
    """Okun uçtan kanada yüksekliğine göre iki renk arası ara değer."""
    merkez = boyut / 2
    y0 = merkez + piksel(UC[1])
    y1 = merkez + piksel(SAG[1])
    y = np.arange(boyut, dtype=np.float32)
    t = np.clip((y - y0) / (y1 - y0), 0, 1)[:, None, None]
    ust_a = np.array(ust, dtype=np.float32)[None, None, :]
    alt_a = np.array(alt, dtype=np.float32)[None, None, :]
    return np.broadcast_to(ust_a * (1 - t) + alt_a * t, (boyut, boyut, 3)).copy()


def uret() -> Image.Image:
    boyut = TUVAL_PT * ANA
    merkez = boyut // 2

    cokgen = maske_ok()
    govde = yuvarla(cokgen, GOVDE_YUVARLAMA_PT)
    kenar = genislet(govde, KENAR_PT / 0.84 * 0.5)  # eşik 0.2: kayma ≈ 0.84 sigma

    tuval = np.zeros((boyut, boyut, 4), dtype=np.float32)

    # 1) Hale: merkezden dışa sönen saydam disk.
    yy, xx = np.mgrid[0:boyut, 0:boyut].astype(np.float32)
    r = np.hypot(xx - merkez, yy - merkez) / piksel(HALE_YARICAP_PT)
    t = np.clip(1 - r, 0, 1)
    hale = (t * t * (3 - 2 * t)) * HALE_ALFA  # smoothstep
    tuval = uzerine(tuval, renkli(HALE_RENK, hale))

    # 2) Gölge: geniş yumuşak + dar temas gölgesi (ikisi de yönsüz).
    genis = yumusak(kenar, GOLGE_YUMUSAKLIK_PT) * GOLGE_ALFA
    dar = yumusak(kenar, 1.3) * (GOLGE_ALFA * 0.55)
    tuval = uzerine(tuval, renkli(GOLGE_RENK, np.clip(genis + dar, 0, 1)))

    # 3) Beyaz kenar.
    kenar_alfa = np.asarray(kenar, dtype=np.float32) / 255.0
    # Kenarı hafif yumuşat (kenar yumuşatma).
    kenar_alfa = np.asarray(
        Image.fromarray((kenar_alfa * 255).astype(np.uint8), "L").filter(
            ImageFilter.GaussianBlur(piksel(0.12))
        ),
        dtype=np.float32,
    ) / 255.0
    tuval = uzerine(tuval, renkli((255, 255, 255), kenar_alfa))

    # 4) Gövde: sol yüz açık, sağ yüz koyu.
    govde_alfa = np.asarray(
        govde.filter(ImageFilter.GaussianBlur(piksel(0.1))), dtype=np.float32
    ) / 255.0
    sol_renk = dikey_gradyan(boyut, SOL_UST, SOL_ALT)
    sag_renk = dikey_gradyan(boyut, SAG_UST, SAG_ALT)
    x = np.arange(boyut, dtype=np.float32)[None, :]
    # Yüzler arası ince geçiş (keskin kıvrım hissi, tırtıksız).
    sol_agirlik = np.clip((merkez - x) / piksel(0.25) + 0.5, 0, 1)
    sol_agirlik = np.broadcast_to(sol_agirlik, (boyut, boyut))[..., None]
    govde_renk = sol_renk * sol_agirlik + sag_renk * (1 - sol_agirlik)
    gov = np.concatenate([govde_renk, (govde_alfa * 255.0)[..., None]], axis=-1)
    tuval = uzerine(tuval, gov)

    # 5) Kıvrım çizgisi: uçtan çentiğe ince açık çizgi (parlak kenar hissi).
    cizgi = Image.new("L", (boyut, boyut), 0)
    d = ImageDraw.Draw(cizgi)
    d.line(
        [(merkez, merkez + piksel(UC[1] + 2.0)), (merkez, merkez + piksel(CENTIK[1] - 1.0))],
        fill=255,
        width=int(piksel(0.5)),
    )
    cizgi_alfa = yumusak(cizgi, 0.25) * 0.38 * govde_alfa
    tuval = uzerine(tuval, renkli((255, 255, 255), cizgi_alfa))

    # 6) Uçta küçük parlama (üst kenar ışığı).
    parlama_r = np.hypot(xx - merkez, yy - (merkez + piksel(UC[1] + 7))) / piksel(7)
    parlama = np.clip(1 - parlama_r, 0, 1) ** 2 * 0.22 * govde_alfa
    tuval = uzerine(tuval, renkli((255, 255, 255), parlama))

    return Image.fromarray(np.clip(tuval, 0, 255).astype(np.uint8), "RGBA")


def kaydet(ana: Image.Image, hedef: Path) -> None:
    # Premultiplied alfa ile küçült: şeffaf kenarda koyu halka oluşmaz.
    onceden = ana.convert("RGBa")
    for kat, ek in ((1, ""), (2, "@2x"), (3, "@3x")):
        piksel_boyut = TUVAL_PT * kat
        kucuk = onceden.resize((piksel_boyut, piksel_boyut), Image.LANCZOS).convert("RGBA")
        yol = hedef / f"konum-oku{ek}.png"
        kucuk.save(yol, optimize=True)
        print(f"yazıldı: {yol} ({piksel_boyut}x{piksel_boyut}, {yol.stat().st_size} bayt)")


def onizle(ana: Image.Image, yol: Path) -> None:
    """Açık ve koyu zeminde 2x önizleme."""
    boy = TUVAL_PT * 3
    kucuk = ana.resize((boy, boy), Image.LANCZOS)
    sayfa = Image.new("RGBA", (boy * 2, boy), (0, 0, 0, 0))
    for i, zemin in enumerate(((241, 244, 246, 255), (48, 62, 84, 255))):
        blok = Image.new("RGBA", (boy, boy), zemin)
        blok.alpha_composite(kucuk)
        sayfa.paste(blok, (i * boy, 0))
    sayfa.convert("RGB").save(yol)
    print(f"önizleme: {yol}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--cikti", default=str(Path(__file__).resolve().parent.parent / "assets"))
    ap.add_argument("--onizleme", help="Açık/koyu zeminde önizleme PNG'si yolu")
    ap.add_argument("--yazma", action="store_true", help="assets/ altına yazma, yalnız önizle")
    args = ap.parse_args()
    ana = uret()
    if args.onizleme:
        onizle(ana, Path(args.onizleme))
    if not args.yazma:
        kaydet(ana, Path(args.cikti))


if __name__ == "__main__":
    main()
