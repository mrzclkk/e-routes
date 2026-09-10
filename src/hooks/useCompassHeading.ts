import { useEffect, useState } from 'react';
import { watchHeading } from '@/services/location';

/**
 * Bu kadar derece değişmeyen okumayı yok sayıyoruz.
 *
 * `watchHeadingAsync` elde tutulan telefonda saniyede onlarca güncelleme
 * veriyor; her biri `guide.heading`'i değiştirse `NavScreen`'in kamera
 * effect'i sürekli `animateCamera` çağırır (700 ms'lik animasyonlar üst üste
 * binerdi) — harita titrer, pil boşuna gider. 2°, sürüş yakınlığında gözle
 * görülmeyen bir fark; gerçek dönüşler bunun çok üstünde.
 */
const YON_ESIGI_DERECE = 2;

/** İki pusula açısı arasındaki en kısa fark (0/360 sarmasını hesaba katar). */
function aciFarki(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

/**
 * Cihazın PUSULA yönü (derece, 0 = kuzey). Yoksa `null`.
 *
 * Neden `useLocation`'ın içinde değil: magnetometre ayrı bir abonelik ve pil
 * harcıyor, her ekran buna ihtiyaç duymuyor. `useNavGuide` (sürüş rehberi)
 * ve `RouteScreen` (rota önizlemesinde canlı takip açıkken, kullanıcı
 * geri bildirimi: "harita rota yönüne dönsün", 2026-09-10) kullanıyor;
 * haritası hep kuzeye sabit kalan ekranlarda (Map/Stations) çağırma.
 *
 * Cihazda magnetometre yoksa (ve iOS Simulator'da) hiç güncelleme gelmez —
 * dönüş `null` kalır ve çağıran taraf GPS'in gidiş yönüne düşer.
 */
export function useCompassHeading(): number | null {
  const [heading, setHeading] = useState<number | null>(null);

  useEffect(() => {
    let canli = true;
    let durdur: (() => void) | null = null;

    void watchHeading(
      (derece) => {
        if (!canli) return;
        setHeading((onceki) =>
          onceki === null || aciFarki(onceki, derece) >= YON_ESIGI_DERECE ? derece : onceki,
        );
      },
      // Pusula rehberi bloklamaz: hata gelirse yön GPS'ten okunmaya devam
      // eder, kullanıcıya gösterecek bir şey yok.
      () => {},
    ).then(
      (kapat) => {
        // Abonelik kurulurken ekran kapanmış olabilir; kapatmazsak
        // magnetometre arkada çalışmaya devam eder.
        if (canli) durdur = kapat;
        else kapat();
      },
      () => {},
    );

    return () => {
      canli = false;
      durdur?.();
    };
  }, []);

  return heading;
}
