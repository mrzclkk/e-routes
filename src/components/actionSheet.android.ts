import { secimIste } from '@/components/secimDeposu';
import type { SecimSecenegi } from '@/components/actionSheet';

export type { SecimSecenegi };

/**
 * Android `secimSor` (spec 2026-09-25, alt iş A). iOS `actionSheet.ts`
 * `ActionSheetIOS` kullanıyor; Android'de `Alert` en fazla 3 düğme gösterdiği
 * için (fark listesi N2 — "Sırala" 7 düğmeden 3'ünü gösteriyordu, Vazgeç
 * yoktu) istek `secimDeposu`na yazılıyor, `SecimMenusu` alttan açılan
 * sayfada bütün seçenekleri + "Vazgeç"i çiziyor. İmza iOS'la aynı.
 *
 * `import type` derlemede siliniyor: Metro bu dosyada `@/components/actionSheet`'i
 * kendisine çözse bile çalışma anında döngü yok; tip denetimi iOS dosyasına
 * göre yapılıyor, iki imza ayrışamaz.
 */
export function secimSor(baslik: string, secenekler: SecimSecenegi[], mesaj?: string): void {
  secimIste({ baslik, secenekler, mesaj });
}
