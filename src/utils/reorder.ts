/**
 * Sürükle-bırak sıralamasının saf yardımcıları (`SortableRows` kullanır).
 */

/** `from`'daki öğeyi çıkarıp `to`'ya koyar (yeni dizi; girdi değişmez). Sınır dışıysa `null`. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] | null {
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return null;
  if (from === to) return null;
  const yeni = [...items];
  const [tasinan] = yeni.splice(from, 1);
  yeni.splice(to, 0, tasinan);
  return yeni;
}

/**
 * Aynı anahtar iki kez gelirse (aynı yer hem durak hem varış seçilmiş olabilir)
 * ikincisine `#2` ekler: React anahtarı ve sürükleme sırası çakışmasın.
 * Öğenin sırası değişince anahtarı değişmez — yalnız çakışanlar eklenir alır.
 */
export function uniqueKeys(keys: readonly string[]): string[] {
  const sayac = new Map<string, number>();
  return keys.map((k) => {
    const n = (sayac.get(k) ?? 0) + 1;
    sayac.set(k, n);
    return n === 1 ? k : `${k}#${n}`;
  });
}
