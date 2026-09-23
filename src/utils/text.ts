/** Sağlayıcının ASCII yer adlarıyla Türkçe yazımı aynı anahtara indirger. */
export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i');
}

/** Operatör adı istasyon adıyla aynıysa `null` — "ZES · 2,4 km · ZES" tekrarı olmasın. */
export function distinctOperator(station: {
  name: string;
  operator: string | null;
}): string | null {
  const operator = station.operator?.trim();
  if (!operator) return null;
  return normalizeSearch(operator) === normalizeSearch(station.name.trim()) ? null : operator;
}
