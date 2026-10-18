/**
 * İstasyon kartındaki "Durağa ekle" karosunun durumu — saf, Vitest'te çalışır.
 *
 * - `eklenebilir`: rotada durak değil, varış da değil → karo "Durağa ekle".
 * - `eklendi`: zaten ara durak (planlayıcıdan ya da "Durağa ekle"yle) → karo
 *   "Rotada", pasif; tekrar eklemek rotayı boşuna yeniden hesaplatırdı.
 * - `varis`: bu istasyon rotanın VARIŞI → karo hiç gösterilmez; varışı durak
 *   yapmak anlamsız (kendisine zaten gidiliyor).
 */
export type DurakDurumu = 'eklenebilir' | 'eklendi' | 'varis';

export function durakDurumu(
  istasyonKimligi: string,
  eklenenKimlikler: Iterable<string>,
  varisKimligi: string | null | undefined,
): DurakDurumu {
  if (varisKimligi != null && istasyonKimligi === varisKimligi) return 'varis';
  for (const kimlik of eklenenKimlikler) {
    if (kimlik === istasyonKimligi) return 'eklendi';
  }
  return 'eklenebilir';
}
