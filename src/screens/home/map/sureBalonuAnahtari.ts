import type { Route } from '@/types';

/**
 * Süre balonu pininin `key`'i. Pin görünümü bitmap olarak BİR KEZ alınır
 * (`HaritaPini`), bu yüzden balonda görünen HER girdi anahtarda olmalı. Rota
 * kimlikleri `route-${i}` (her hesapta aynı): durak eklenip rota yeniden
 * hesaplanınca süre/"En hızlı" değişse bile kimlik aynı kalıyordu, anahtar
 * değişmeyince balon eski süreyi gösterirdi. Yol adı (`via`) da balonda görünüyor.
 */
export function sureBalonuAnahtari(
  rota: Pick<Route, 'id' | 'durationSeconds' | 'via' | 'anaYolOnerisi'>,
  secili: boolean,
  enHizli: boolean,
): string {
  return `sure:${rota.id}:${secili}:${Math.round(rota.durationSeconds)}:${enHizli}:${rota.anaYolOnerisi === true}:${rota.via ?? ''}`;
}
