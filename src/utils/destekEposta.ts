/**
 * Destek e-postası için `mailto:` adresi: `mailto:alici?subject=…`. Konu `encodeURIComponent`
 * ile kodlanır ("İstasyon bildirimi: Şarj Noktası" → Türkçe harfler, boşluk, `:` ve `&`
 * güvenli). Saf: `destekEpostasiAc` Android'de bunu `Linking.openURL`'e verir.
 */
export function destekMailtoAdresi(alici: string, konu: string): string {
  return `mailto:${alici}?subject=${encodeURIComponent(konu)}`;
}
