/**
 * Yol tarifinde durakların sırasını değiştirme (saf mantık).
 *
 * Duraklar ile varış tek bir zincir: `[...duraklar, varış]`, zincirin sonu
 * HER ZAMAN varış. Kullanıcı bir noktayı yukarı/aşağı taşıyınca komşusuyla yer
 * değiştiriyor; en alttaki durak aşağı inerse varış olur (Apple Haritalar'da da
 * son satır varış). Başlangıç zincirin dışında — onu `swap` değiştirir.
 */
export interface RouteChain<T> {
  stops: T[];
  destination: T;
}

/**
 * `index`: zincirdeki sıra (0 = ilk durak, `stops.length` = varış).
 * `direction`: -1 yukarı (rotada daha erken), +1 aşağı (daha geç).
 * Taşınamıyorsa (zincirin başı/sonu ya da geçersiz sıra) `null` döner —
 * çağıran yeniden rota hesaplamasın.
 */
export function moveInRouteChain<T>(
  chain: RouteChain<T>,
  index: number,
  direction: -1 | 1,
): RouteChain<T> | null {
  const zincir = [...chain.stops, chain.destination];
  const hedef = index + direction;
  if (!Number.isInteger(index) || index < 0 || index >= zincir.length) return null;
  if (hedef < 0 || hedef >= zincir.length) return null;
  [zincir[index], zincir[hedef]] = [zincir[hedef], zincir[index]];
  return { stops: zincir.slice(0, -1), destination: zincir[zincir.length - 1] };
}
