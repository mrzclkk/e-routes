import type { Route } from '@/types';

/** Süre balonundaki yol adı satırının en çok karakteri (balon sabit ölçülü bitmap). */
export const BALON_YOL_ADI_EN_FAZLA = 22;

function kisalt(metin: string, enFazla: number): string {
  return metin.length > enFazla ? `${metin.slice(0, enFazla - 1).trimEnd()}…` : metin;
}

/**
 * Rota kartındaki etiket satırı: "En hızlı · O-4 + O-1 üzerinden",
 * "D100 üzerinden". Yol adı yoksa eskisi gibi "En hızlı" / "Alternatif".
 * Dört alternatifte hepsi "Alternatif" olduğu için hangisinin hangi yol olduğu
 * anlaşılmıyordu (2026-10-08, İzmit → İstanbul).
 */
export function kartEtiketi(rota: Pick<Route, 'via' | 'anaYolOnerisi'>, enHizli: boolean): string {
  // Ana yol önerisi (en hızlı arayol ağırlıklıyken seçilen alternatif) öne çıkıyor.
  const ad = rota.anaYolOnerisi ? 'Ana yol' : enHizli ? 'En hızlı' : null;
  if (!rota.via) return ad ?? 'Alternatif';
  return ad ? `${ad} · ${rota.via} üzerinden` : `${rota.via} üzerinden`;
}

/**
 * Haritadaki süre balonunun alt satırı. Birden çok rota varken yol adı (kartla
 * eşleşsin); tek rota ya da adsız rotada eski "En hızlı" / "Alternatif".
 */
export function balonEtiketi(
  rota: Pick<Route, 'via' | 'anaYolOnerisi'>,
  enHizli: boolean,
  rotaSayisi: number,
): string {
  if (rotaSayisi > 1 && rota.via) return kisalt(rota.via, BALON_YOL_ADI_EN_FAZLA);
  if (rota.anaYolOnerisi) return 'Ana yol';
  return enHizli ? 'En hızlı' : 'Alternatif';
}
