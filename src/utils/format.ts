/**
 * Küme balonu sayısı (V2, spec K7): 1000 altı tam sayı, üstü Türkçe binlik
 * kısaltma ("1,2 B"), 10.000 üstü ondalıksız ("15 B").
 */
export function formatClusterCount(n: number): string {
  if (n < 1000) return String(n);
  const bin = n / 1000;
  return `${bin < 10 ? bin.toLocaleString('tr', { maximumFractionDigits: 1 }) : Math.round(bin)} B`;
}
