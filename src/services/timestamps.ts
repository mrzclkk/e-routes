import { Timestamp } from 'firebase/firestore';

/**
 * Firestore zaman damgası → epoch milisaniye.
 *
 * Belgelere `serverTimestamp()` yazıyoruz: zamanı istemci değil sunucu koyuyor,
 * böylece telefonun saati yanlışsa kayıtlar bozulmuyor. Ama bunun bir yan
 * etkisi var — yazma isteği sunucuya varmadan önce yerel dinleyici belgeyi
 * damgası HENÜZ BOŞ olarak bir kez veriyor. O anda `null` geliyor; ekranda
 * boşluk görünmesin diye şimdiki zamana düşüyoruz. Sunucudan yanıt gelince
 * dinleyici gerçek değerle bir kez daha tetikleniyor.
 */
export function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}
