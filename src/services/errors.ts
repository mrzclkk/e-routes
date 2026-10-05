import { toAuthError } from '@/services/auth';
import { locationErrorMessage } from '@/services/location';

/**
 * Hataları kullanıcıya gösterilebilir Türkçe cümlelere çeviren tek yer (Faz 10).
 *
 * Bu dosyadan önce her hook kendi çevirmenini seçiyordu ve seçimler yanlıştı:
 * istasyon arama hook'u ağ hatasına `locationErrorMessage` uyguluyordu, yani
 * internet yokken kullanıcıya "Konum alınamadı. Cihazının konum servisi açık
 * mı?" diyordu — yanlış yeri tamir etmeye yönlendiren bir mesaj. Diğer hook'lar
 * `toAuthError` kullanıyordu, o da tanımadığı hatanın ham metnini geçiriyordu;
 * ekranda İngilizce "Network request failed" görünüyordu.
 */

/**
 * Mesajı zaten kullanıcıya gösterilebilir olan hata.
 *
 * Servisler kendi Türkçe açıklamalarını bununla fırlatıyor (`routing.ts`
 * "Routes API açık değil" diyor mesela). Böylece `toUserMessage` metni dile
 * bakarak tahmin etmek zorunda kalmıyor — tip söylüyor.
 */
export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserError';
  }
}

const OFFLINE = 'İnternete ulaşılamıyor. Bağlantını kontrol edip tekrar dene.';
const GENERIC = 'Bir şeyler ters gitti. Tekrar dene.';

/**
 * Ağ hatası mı?
 *
 * Hata kodu yok, elimizde yalnızca metin var — ve metin çalışma ortamına göre
 * değişiyor. **Expo SDK 57'nin `fetch`'i klasik React Native mesajını
 * vermiyor;** kendi native katmanını kullandığı için her ağ arızasını şu
 * biçimde sarıyor (simülatörde ölçüldü):
 *
 *   fetch failed: UnexpectedException: A server with the specified hostname
 *   could not be found. (at ExpoModulesCore/Promise.swift:56)
 *
 * Yani yalnızca `Network request failed` arayan bir kontrol bu projede
 * hiçbir ağ hatasını yakalayamazdı. `fetch failed` öneki Expo'nun tüm ağ
 * arızaları (DNS, bağlantı yok, zaman aşımı) için ortak; asıl dayanağımız o.
 * Klasik metinler de listede duruyor çünkü Firebase SDK'sı kendi XHR
 * katmanını kullanıyor ve oradan eski biçim gelebiliyor.
 */
function isNetworkFailure(raw: string): boolean {
  return /^fetch failed|network request failed|failed to fetch|internet connection appears to be offline|nsurlerrordomain/i.test(
    raw,
  );
}

export function toUserMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;

  const raw = error instanceof Error ? error.message : String(error ?? '');

  // Ağ önce bakılıyor: kod alanı olmadığı için aşağıdaki kod eşlemelerine
  // düşerse "bilinmeyen hata"ya dönüşür ve asıl sebep kaybolur.
  if (isNetworkFailure(raw)) return OFFLINE;

  // `requireEnv`'in mesajı geliştiriciye ne yapacağını birebir söylüyor
  // (hangi anahtar eksik, nereye yazılacak). Genel bir cümleyle değiştirmek
  // bu bilgiyi çöpe atardı — ekip hâlâ kurulum aşamasında.
  if (raw.startsWith('Eksik ortam değişkeni:')) return raw;

  const code = (error as { code?: string })?.code;
  if (error instanceof Error && error.name === 'AbortError') {
    return 'İstek zaman aşımına uğradı. Bağlantını kontrol edip tekrar dene.';
  }
  const locationKodu =
    (typeof code === 'string' && code.startsWith('E_')) || /E_LOCATION|E_NO_PERMISSIONS/.test(raw);
  if (locationKodu) return locationErrorMessage(error);

  // Firestore çevrimdışıyken ağ metni vermiyor; `unavailable` koduyla "Failed
  // to get document because the client is offline." diyor. Yukarıdaki metin
  // deseni bunu yakalamıyor, aşağıdaki eşleme de tanımadığı için "Bir şeyler
  // ters gitti"ye düşüyordu — kullanıcı sorunun bağlantı olduğunu öğrenemiyordu.
  if (code === 'unavailable' || code === 'deadline-exceeded') return OFFLINE;

  // Firebase hataları `code` taşıyor (`auth/wrong-password`, `permission-denied`).
  if (typeof code === 'string') return toAuthError(error).message;

  return GENERIC;
}
