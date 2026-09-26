import { topEntry, type SheetState } from '@/utils/sheetPanels';

/**
 * Android geri tuşunun kararları — saf, ekranlar `useGeriTusu` ile bağlar
 * (fark listesi S1, S2). Kural: en üstteki geçici durum kapanır; kapatacak
 * bir şey kalmayınca `null` → Android/React Navigation varsayılanı.
 *
 * Varsayılan çıkış Activity'yi BİTİRİYOR (emülatörde debug ve release,
 * 2026-09-26): uygulama yeniden açılınca panel, rota, her şey sıfırdan. O
 * yüzden kapatılacak bir şey varken geri asla varsayılana düşmemeli.
 */
export type AnaEkranGeriEylemi = 'paneliKapat' | 'sayfayiIndir' | null;

/**
 * Ana ekran: panel yığını → alt sayfa basamağı → çıkış. Uygulama orta
 * basamakta açılıyor; ilk geri sayfayı kapsüle indirir, ikincisi çıkar
 * (Google Haritalar deseni — yanlışlıkla çıkıp durumu kaybetmeyi azaltır).
 *
 * Klavye burada YOK: geri JESTİNDE sistem klavyeyi kendisi kapatıyor,
 * dinleyici hiç çağrılmıyor. Doğrudan KEYCODE_BACK (adb) klavyeyi atlayıp
 * buraya geliyor; `Keyboard.isVisible()` ile ayırmak denendi ama güvenilmez
 * (kararlar.md → "Android geri tuşu").
 */
export function anaEkranGeriEylemi(state: SheetState): AnaEkranGeriEylemi {
  if (state.stack.length > 1) return 'paneliKapat';
  return topEntry(state).detent === 'collapsed' ? null : 'sayfayiIndir';
}

export interface SurusGeriDurumu {
  /** "Konum gerekli" kartı çiziliyor — rehber yok, çıkmak kayıpsız. */
  durumKarti: boolean;
  /** "Navigasyonu bitir?" kutusu açık. */
  onayAcik: boolean;
  /** İstasyon çekmecesi büyük basamakta. */
  cekmeceAcik: boolean;
  varildi: boolean;
}

export type SurusGeriEylemi = 'onayiKapat' | 'cekmeceyiIndir' | 'bitir' | 'onaySor' | null;

/**
 * Sürüş: yanlışlıkla geri basmak navigasyonu onaysız bitirmesin. Varışta
 * onay yok — "Vardınız" kartındaki Bitir de sormuyor.
 */
export function surusGeriEylemi(d: SurusGeriDurumu): SurusGeriEylemi {
  if (d.durumKarti) return null;
  if (d.onayAcik) return 'onayiKapat';
  if (d.cekmeceAcik) return 'cekmeceyiIndir';
  if (d.varildi) return 'bitir';
  return 'onaySor';
}
