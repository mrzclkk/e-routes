import { useSyncExternalStore } from 'react';
import type { SecimSecenegi } from '@/components/actionSheet';

/**
 * Android seçim menüsünün deposu (spec 2026-09-25, alt iş A).
 *
 * `secimSor` bir fonksiyon — ekrana menü basacak bir bileşeni kendisi
 * çağıramaz. Android'de `actionSheet.android.ts` isteği buraya yazar,
 * `RootNavigator`'a bir kez bağlanan `SecimMenusu` buradan okuyup çizer.
 * Zustand gerekmiyor: tek bir değer + React'in `useSyncExternalStore`'u yeter.
 *
 * İki kural:
 * - Seçimde menü ÖNCE kapanır, SONRA `onPress` çağrılır — seçenek başka bir
 *   menü ya da uygulama açarsa (Google Haritalar) üst üste açılma olmaz.
 * - Kapanınca `istek` silinmez: Modal aşağı kayarken içerik boşalmasın.
 *   "Kapalı mı" bilgisi `acik`ta; kapalıyken `secimSec` hiçbir şey yapmaz
 *   (kapanma animasyonunda ikinci dokunuş seçeneği iki kez çalıştırmasın).
 */
export type SecimIstegi = { baslik: string; mesaj?: string; secenekler: SecimSecenegi[] };
export type SecimDurumu = { istek: SecimIstegi | null; acik: boolean };

let durum: SecimDurumu = { istek: null, acik: false };
const dinleyiciler = new Set<() => void>();

function yaz(yeni: SecimDurumu): void {
  durum = yeni;
  dinleyiciler.forEach((dinleyici) => dinleyici());
}

export function secimIste(istek: SecimIstegi): void {
  yaz({ istek, acik: true });
}

export function secimKapat(): void {
  if (durum.acik) yaz({ ...durum, acik: false });
}

export function secimSec(sira: number): void {
  if (!durum.acik) return;
  const secenek = durum.istek?.secenekler[sira];
  yaz({ ...durum, acik: false });
  secenek?.onPress();
}

export function secimDurumu(): SecimDurumu {
  return durum;
}

export function secimAboneOl(dinleyici: () => void): () => void {
  dinleyiciler.add(dinleyici);
  return () => {
    dinleyiciler.delete(dinleyici);
  };
}

export function useSecimMenusu(): SecimDurumu {
  return useSyncExternalStore(secimAboneOl, secimDurumu);
}
