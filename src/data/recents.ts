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

/*
 * V2 — birleşik "Son Arananlar".
 *
 * Tek arama kutusu hem istasyon hem yer aradığı için tek liste: en yeni başta,
 * satırın ikonu türünü söylüyor. v1'in iki ayrı listesi ilk okumada bir kez
 * birleştirilip yeni anahtara yazılıyor (önce istasyonlar — v1'de zaman damgası
 * yoktu, gerçek sıra bilinmiyor). Eski iki anahtar B10'a kadar v1 ekranları
 * için duruyor.
 */

const BIRLESIK_ANAHTAR = 'recents:v2';

export type RecentItem =
  | { kind: 'station'; station: Station; at: number }
  | { kind: 'place'; place: PlaceResult; at: number };

export type RecentInput =
  { kind: 'station'; station: Station } | { kind: 'place'; place: PlaceResult };

function kimlik(oge: RecentInput): string {
  return oge.kind === 'station' ? `station:${oge.station.id}` : `place:${oge.place.id}`;
}

export async function sonAramalariYukle(): Promise<RecentItem[]> {
  let ham: string | null;
  try {
    ham = await AsyncStorage.getItem(BIRLESIK_ANAHTAR);
  } catch {
    return [];
  }
  if (ham !== null) return yukle<RecentItem>(BIRLESIK_ANAHTAR);

  // İlk açılış ya da v1'den geçiş: eski iki listeyi bir kez birleştir.
  const [istasyonlar, yerler] = await Promise.all([sonIstasyonlariYukle(), sonYerleriYukle()]);
  const birlesik: RecentItem[] = [
    ...istasyonlar.map((station): RecentItem => ({ kind: 'station', station, at: 0 })),
    ...yerler.map((place): RecentItem => ({ kind: 'place', place, at: 0 })),
  ].slice(0, EN_FAZLA);
  await yaz(BIRLESIK_ANAHTAR, birlesik);
  return birlesik;
}

export async function sonAramaEkle(oge: RecentInput): Promise<RecentItem[]> {
  const mevcut = await sonAramalariYukle();
  const anahtar = kimlik(oge);
  const yeni: RecentItem =
    oge.kind === 'station'
      ? { kind: 'station', station: oge.station, at: Date.now() }
      : { kind: 'place', place: oge.place, at: Date.now() };
  const guncel = [yeni, ...mevcut.filter((r) => kimlik(r) !== anahtar)].slice(0, EN_FAZLA);
  await yaz(BIRLESIK_ANAHTAR, guncel);
  return guncel;
}

export async function sonAramalariTemizle(): Promise<void> {
  try {
    await Promise.all(
      [BIRLESIK_ANAHTAR, YER_ANAHTARI, ISTASYON_ANAHTARI].map((k) => AsyncStorage.removeItem(k)),
    );
  } catch {
    // Silinemezse sessizce vazgeç — kritik değil.
  }
}
