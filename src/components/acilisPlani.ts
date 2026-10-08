/**
 * Açılış animasyonunun ölçüleri ve süreleri (saf) — `AcilisAnimasyonu` kullanır,
 * testler de koruyor.
 *
 * Animasyon, native açılış ekranının (`assets/splash-icon.png`, statik) DEVAMI:
 * aynı logo, aynı boyut, aynı yer. Üç katman `splash-icon.png`'den türetildi:
 *
 *  - `acilis-logo.png`: logo, pin SİLİNMİŞ (harita çizgisi + "e-route" + slogan),
 *  - `acilis-pin-kontur.png`: yalnız pin çizgisi + şimşek (yeşil, saydam zemin),
 *  - `acilis-pin-dolu.png`: pinin dolu hâli (yeşil siluet, şimşek zemin renginde).
 *
 * Dolum: dolu katman, yükseklikle büyüyen bir pencerenin içinden alttan yukarı
 * açılır. Üç dosya aynı 1200 px'lik tuvalden kesildi; pin katmanları yalnız pinin
 * sınır kutusu kadar (`PIN_KUTUSU_PX`). Dosyaları yeniden üretirsen bu değerler
 * ve `tests/acilisPlani.test.ts` birlikte güncellenmeli.
 */

/** Kaynak logonun kenarı, px (`splash-icon.png` ve `acilis-logo.png`). */
export const TUVAL_PX = 1200;

/**
 * Logonun ekrandaki kenarı, pt. `app.config.ts` → `expo-splash-screen`
 * `imageWidth` ile AYNI olmak zorunda: farklıysa native açılıştan JS
 * animasyonuna geçişte logo bir an zıplar (`tests/acilisPlani.test.ts` korur).
 */
export const LOGO_PT = 300;

/** Pin katmanlarının tuval içindeki sınır kutusu, px (kenarlarda 6 px pay var). */
export const PIN_KUTUSU_PX = { x: 442, y: 191, w: 342, h: 454 } as const;

export interface PinKutusu {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Pin kutusunun `LOGO_PT` kenarlı logo içindeki konumu ve boyutu, pt. */
export function pinKutusuPt(): PinKutusu {
  const k = LOGO_PT / TUVAL_PX;
  return {
    left: PIN_KUTUSU_PX.x * k,
    top: PIN_KUTUSU_PX.y * k,
    width: PIN_KUTUSU_PX.w * k,
    height: PIN_KUTUSU_PX.h * k,
  };
}

export const ACILIS = {
  /** Android: native açılış ekranı boş (zemin rengi); logo bu sürede yumuşakça belirir. */
  girisMs: 260,
  /** 0 → `ilkHedef` dolumu: gerçek yükleme beklenirken pin bu kadar dolu bekler. */
  ilkAsamaMs: 900,
  ilkHedef: 0.85,
  /** Hazır olunca `ilkHedef` → 1. */
  bitirMs: 320,
  /** Pin dolunca küçük "pop" (büyüyüp yerine oturma). */
  popMs: 200,
  popOlcek: 1.08,
  /** Çıkış: içerik büyüyüp solar, altındaki uygulama açılır. */
  cikisMs: 460,
  cikisOlcek: 1.18,
  /** Pin çıkışta logodan biraz daha fazla büyür ("pinin içinden açılma"). */
  cikisPinOlcek: 1.7,
  /** Azaltılmış hareket: dolum ve büyütme yok; yalnız kısa bir bekleme + solma. */
  azHareketMinMs: 500,
  azHareketCikisMs: 250,
  /**
   * Çıkış, altındaki uygulama SAKİNLEŞTİKTEN sonra başlar: harita/liste kurulurken
   * ana iş parçacığı meşgul ve Reanimated da orada çalıştığı için çıkış
   * animasyonu kareleri atlayıp "zıplıyordu" (simülatör kaydı, 2026-10-05).
   * Sakin = art arda `akiciKareAdedi` karenin her biri `akiciKareMs` içinde geldi.
   */
  akiciKareMs: 30,
  akiciKareAdedi: 8,
  /** Sakinlik gelmese de çıkış bu süreden sonra başlar. */
  sakinlikSiniriMs: 1500,
  /** Hazırlık (ikon fontu, oturum) bu süreden uzun sürerse beklemeyi bırak. */
  zamanAsimiMs: 6000,
  /** Görüntüler yüklenmese bile native açılışı bu süre sonra kapat (takılı kalmasın). */
  yedekGostermeMs: 800,
} as const;

/** `ilerleme` (0..1) için dolu katman penceresinin yukarı kayması, pt (0 → boş, 1 → tam açık). */
export function pencereKaymasi(ilerleme: number, yukseklik: number): number {
  'worklet';
  const p = Math.min(1, Math.max(0, ilerleme));
  return (1 - p) * yukseklik;
}

/**
 * Akıcı kare sayacı: önceki kareden bu yana `farkMs` geçti. Kare zamanında
 * geldiyse sayaç artar, geç geldiyse (ana iş parçacığı meşguldü) sıfırlanır.
 * Sayaç `ACILIS.akiciKareAdedi`'ne ulaşınca uygulama sakin sayılır.
 */
export function akiciKareSayaci(sayac: number, farkMs: number): number {
  return farkMs <= ACILIS.akiciKareMs ? sayac + 1 : 0;
}
