/**
 * `bas` → `hedef` arasında yumuşak (yavaş başla, yavaş bitir — kübik) ara
 * değer. `oran` 0–1; dışındaysa kırpılır, uçlarda TAM değer döner.
 */
export function yumusakAraDeger(bas: number, hedef: number, oran: number): number {
  const k = Math.max(0, Math.min(1, oran));
  if (k === 0) return bas;
  if (k === 1) return hedef;
  const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  return bas + (hedef - bas) * e;
}
