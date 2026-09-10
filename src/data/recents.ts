import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlaceResult } from '@/services';
import type { Station } from '@/types';

/**
 * "Son Arananlar" — cihazda yerel, en fazla 8 kayıt, en yeni başta.
 *
 * İki ayrı liste: rota ekranı YER arıyor (`PlaceResult`), harita ekranı
 * İSTASYON (`Station`). Servis değil çünkü ağ/oturum yok; saf yerel kalıcılık,
 * arayüz belleği. Okuma hatası sessizce boş liste döndürür (ilk açılış,
 * temizlenmiş depo) — çağıran her zaman güvenli bir dizi alır.
 */

const EN_FAZLA = 8;
const YER_ANAHTARI = 'recents:places:v1';
const ISTASYON_ANAHTARI = 'recents:stations:v1';

async function yukle<T>(anahtar: string): Promise<T[]> {
  try {
    const ham = await AsyncStorage.getItem(anahtar);
    const veri = ham ? (JSON.parse(ham) as unknown) : null;
    return Array.isArray(veri) ? (veri as T[]) : [];
  } catch {
    return [];
  }
}

async function yaz<T>(anahtar: string, liste: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(anahtar, JSON.stringify(liste.slice(0, EN_FAZLA)));
  } catch {
    // Depo yazılamıyorsa (dolu/kilitli) sessizce vazgeç — "son aranan" kritik değil.
  }
}

export function sonYerleriYukle(): Promise<PlaceResult[]> {
  return yukle<PlaceResult>(YER_ANAHTARI);
}

export async function sonYerEkle(yer: PlaceResult): Promise<PlaceResult[]> {
  const mevcut = await sonYerleriYukle();
  const guncel = [yer, ...mevcut.filter((y) => y.id !== yer.id)].slice(0, EN_FAZLA);
  await yaz(YER_ANAHTARI, guncel);
  return guncel;
}

export function sonIstasyonlariYukle(): Promise<Station[]> {
  return yukle<Station>(ISTASYON_ANAHTARI);
}

export async function sonIstasyonEkle(istasyon: Station): Promise<Station[]> {
  const mevcut = await sonIstasyonlariYukle();
  const guncel = [istasyon, ...mevcut.filter((s) => s.id !== istasyon.id)].slice(0, EN_FAZLA);
  await yaz(ISTASYON_ANAHTARI, guncel);
  return guncel;
}
