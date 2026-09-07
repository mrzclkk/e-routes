/** Sağlayıcının ASCII yer adlarıyla Türkçe yazımı aynı anahtara indirger. */
export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i');
}
