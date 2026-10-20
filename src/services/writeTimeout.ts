/**
 * Çevrimdışıyken Firestore yazması (`setDoc`, `deleteDoc`) SUNUCU ONAYINI
 * bekler ve internet yoksa hiç çözülmez: yazma yerel kuyruğa girer, söz
 * bağlantı gelene kadar askıda kalır. `await` eden ekran (puan gönder düğmesi)
 * sonsuza kadar döner, kullanıcı ne olduğunu öğrenemez.
 *
 * Bu yardımcı beklemeye üst sınır koyar ve süre dolunca Firestore'un kendi
 * `deadline-exceeded` koduyla reddeder; `toUserMessage` bunu zaten "İnternete
 * ulaşılamıyor. Bağlantını kontrol edip tekrar dene." cümlesine çevirir.
 *
 * **Yazmayı İPTAL ETMEZ.** Kuyruktaki yazma bağlantı gelince, uygulama açık
 * kaldıkça yine gönderilir. Puan için bu zararsız: belge kimliği kullanıcının
 * uid'si olduğundan aynı belgeye üst üste yazmak idempotent, son yazılan kalır.
 */
export const WRITE_TIMEOUT_MS = 10_000;

export function withWriteTimeout<T>(
  islem: Promise<T>,
  sureMs: number = WRITE_TIMEOUT_MS,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const zamanlayici = setTimeout(() => {
      reject(
        Object.assign(new Error('Firestore yazması zaman aşımına uğradı.'), {
          code: 'deadline-exceeded',
        }),
      );
    }, sureMs);
    islem.then(
      (deger) => {
        clearTimeout(zamanlayici);
        resolve(deger);
      },
      (hata: unknown) => {
        clearTimeout(zamanlayici);
        reject(hata);
      },
    );
  });
}
