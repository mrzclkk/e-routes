/**
 * Kullanıcının herkese açık yazdığı alanlar için ortak ilk savunma hattı.
 *
 * Bu istemci filtresi insan moderasyonunun yerini almaz; yorum ve görünen ad
 * gibi alanlarda açıkça sakıncalı ifadelerin Firestore'a yazılmasını azaltır.
 * Noktalama/aksan/leetspeak ile yapılan basit kaçışları da aynı sözcüğe
 * indirger.
 */
const OBJECTIONABLE_TERMS = new Set([
  'amk',
  'aq',
  'fahise',
  'ibne',
  'orospu',
  'pic',
  'siktir',
  'yavsak',
  'bitch',
  'fuck',
  'whore',
]);

function moderationTokens(value: string): string[] {
  const tokens = value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[ıİ]/g, 'i')
    .replace(/[şŞ]/g, 's')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[çÇ]/g, 'c')
    .replace(/[öÖ]/g, 'o')
    .replace(/[üÜ]/g, 'u')
    .replace(
      /[013457]/g,
      (character) => ({ '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' })[character]!,
    )
    .replace(/[^a-z]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.replace(/(.)\1{2,}/g, '$1$1'));

  // "s.i.k.t.i.r" gibi noktalama arasına ayrılmış harfleri yeniden birleştir.
  const result: string[] = [];
  let separatedLetters = '';
  for (const token of tokens) {
    if (token.length === 1) {
      separatedLetters += token;
      continue;
    }
    if (separatedLetters) result.push(separatedLetters);
    separatedLetters = '';
    result.push(token);
  }
  if (separatedLetters) result.push(separatedLetters);
  return result;
}

export function containsObjectionableContent(value: string): boolean {
  return moderationTokens(value).some((token) => OBJECTIONABLE_TERMS.has(token));
}
