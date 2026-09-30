import { moveItem } from '@/utils/reorder';

/**
 * Yol tarifinde durakların sırasını değiştirme (saf mantık).
 *
 * Duraklar ile varış tek bir zincir: `[...duraklar, varış]`, zincirin sonu
 * HER ZAMAN varış. Kullanıcı bir satırı sürükleyip başka bir sıraya bırakınca
 * satır yerine girer, aradakiler birer kayar; en alta bırakılan durak varış
 * olur, varış yukarı çıkarsa üstündeki durak varış olur (Google/Apple
 * Haritalar'da da son satır varış). Başlangıç zincirin dışında — onu `swap`
 * değiştirir.
 */
export interface RouteChain<T> {
  stops: T[];
  destination: T;
}

/**
 * `from` / `to`: zincirdeki sıra (0 = ilk durak, `stops.length` = varış).
 * Taşınamıyorsa (aynı sıra ya da sınır dışı) `null` — çağıran yeniden rota
 * hesaplamasın.
 */
export function reorderRouteChain<T>(
  chain: RouteChain<T>,
  from: number,
  to: number,
): RouteChain<T> | null {
  const yeni = moveItem([...chain.stops, chain.destination], from, to);
  if (!yeni) return null;
  return { stops: yeni.slice(0, -1), destination: yeni[yeni.length - 1] };
}
