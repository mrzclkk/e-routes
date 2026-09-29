import { AppState } from 'react-native';
import { create } from 'zustand';
import { loadProvince, loadProvinceFromCache } from '@/services/stationRepository';
import {
  loadProvinceStationCounts,
  type ProvinceStationCounts,
} from '@/services/provinceStationCounts';
import { toUserMessage } from '@/services/errors';
import type { Station } from '@/types';

/**
 * İl başına istasyon önbelleği — oturum boyunca bellekte.
 *
 * `vehicleStore`/`authStore`'dan farkı: tek merkezi dinleyici yok. İller
 * GEREKTİKÇE yükleniyor (`ensureProvince`), bir kez yüklenince oturum
 * boyunca duruyor. Amaç: harita bir il içinde kaydırılırken sıfır ağ
 * isteği (bkz. spec — kaydırma gecikmesi).
 */
export type ProvinceEntry =
  | { status: 'loading' }
  | { status: 'ready'; stations: Station[]; source: 'cache' | 'live'; loadedAt: number }
  | { status: 'error'; message: string };

interface StationState {
  provinces: Record<string, ProvinceEntry>;
  /** İl balonu sayıları — çerçeve çok geniş olduğunda (bkz. `useMapStations`). `null` = henüz istenmedi. */
  provinceCounts: ProvinceStationCounts | null;
}

export const useStationStore = create<StationState>(() => ({
  provinces: {},
  provinceCounts: null,
}));

/** Aynı ili aynı anda iki ekran isterse tek istek atılsın diye. */
const inFlight = new Map<string, Promise<'ready' | 'error'>>();
let provinceCountsInFlight: Promise<void> | null = null;

/**
 * Hata sonrası kendiliğinden yeniden deneme (uygulama denetimi 2026-09-28,
 * D1 — N16'nın olası kök nedeni): il `error` durumuna düşünce kimse yeniden
 * denemiyordu, ancak `useMapStations`'ın bağımlı olduğu `iller` değişince
 * (haritayı kaydırınca) `ensureProvince` tekrar çağrılıyordu — "kaydırınca
 * düzeliyor" davranışının nedeni bu.
 *
 * Artan aralıkla (3 → 10 → 30 sn, sonra 30 sn'de sabit) TEK YERDE yeniden
 * deniyoruz ki `useMapStations`/`useLiveLocation` gibi tüketiciler
 * değişmeden otomatik iyileşsin. `provinces` zaten Zustand'da reaktif
 * (`useStationStore((s) => s.provinces)`) olduğu için abone olan her hook
 * başarılı yeniden denemeyi kendiliğinden görür.
 */
const RETRY_DELAYS_MS = [3_000, 10_000, 30_000];
const retryAttempts = new Map<string, number>();
const retryTimers = new Map<string, ReturnType<typeof setTimeout>>();

function clearRetry(name: string): void {
  const timer = retryTimers.get(name);
  if (timer) {
    clearTimeout(timer);
    retryTimers.delete(name);
  }
}

function scheduleRetry(name: string): void {
  clearRetry(name);
  const attempt = retryAttempts.get(name) ?? 0;
  const delay = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
  retryAttempts.set(name, attempt + 1);
  retryTimers.set(
    name,
    setTimeout(() => {
      retryTimers.delete(name);
      void ensureProvince(name);
    }, delay),
  );
}

/**
 * Canlı yedekten Firestore'a yükseltme. `loadProvince`, Firestore okuması
 * PATLADIĞI için canlı 3×3 ızgaraya düştüyse (`degraded`) il `ready` görünür
 * ama veri eksiktir — ve `ready` iller oturum boyunca bir daha yüklenmez.
 * Emülatör testi (2026-09-29): uçak modundan dönerken ağ, canlı arama sürerken
 * geldi; arama bitti, yakındaki üç istasyon listeden eksik kaldı, liste
 * oturum boyunca öyle durdu. Burada aynı geri çekilmeyle YALNIZ Firestore
 * yeniden denenir (canlı arama tekrarlanmaz) ve başarınca il verisi
 * doğrusuyla değiştirilir; abone hook'lar (`provinces`) kendiliğinden görür.
 */
const canliYedekIller = new Set<string>();
const yukseltmeDenemeleri = new Map<string, number>();
const yukseltmeZamanlayicilari = new Map<string, ReturnType<typeof setTimeout>>();
const yukseltmeDevam = new Set<string>();

function clearUpgrade(name: string): void {
  const timer = yukseltmeZamanlayicilari.get(name);
  if (timer) {
    clearTimeout(timer);
    yukseltmeZamanlayicilari.delete(name);
  }
}

function scheduleUpgrade(name: string): void {
  clearUpgrade(name);
  const deneme = yukseltmeDenemeleri.get(name) ?? 0;
  const gecikme = RETRY_DELAYS_MS[Math.min(deneme, RETRY_DELAYS_MS.length - 1)];
  yukseltmeDenemeleri.set(name, deneme + 1);
  yukseltmeZamanlayicilari.set(
    name,
    setTimeout(() => {
      yukseltmeZamanlayicilari.delete(name);
      void tryUpgrade(name);
    }, gecikme),
  );
}

async function tryUpgrade(name: string): Promise<void> {
  clearUpgrade(name);
  if (yukseltmeDevam.has(name) || !canliYedekIller.has(name)) return;
  yukseltmeDevam.add(name);
  try {
    const stations = await loadProvinceFromCache(name);
    // Beklerken il silindiyse (`invalidateProvince`) ya da sıfırlandıysa dokunma.
    if (!canliYedekIller.has(name)) return;
    if (stations) {
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          [name]: { status: 'ready', stations, source: 'cache', loadedAt: Date.now() },
        },
      }));
    }
    // Belge yoksa (`null`) yükseltilecek bir şey yok — o da bitti.
    canliYedekIller.delete(name);
    yukseltmeDenemeleri.delete(name);
  } catch {
    if (canliYedekIller.has(name)) scheduleUpgrade(name);
  } finally {
    yukseltmeDevam.delete(name);
  }
}

/**
 * Hata durumundaki bütün illeri hemen yeniden dener; canlı yedekle yüklenmiş
 * illerin Firestore yükseltmesini de bekletmeden dener (durum çipi "tekrar
 * dene", uygulama öne gelince).
 */
export function retryErroredProvinces(): void {
  for (const [name, entry] of Object.entries(useStationStore.getState().provinces)) {
    if (entry.status === 'error') void ensureProvince(name);
  }
  for (const name of [...canliYedekIller]) void tryUpgrade(name);
}

/** `entry.status === 'error'` ise kullanıcıya gösterilebilir mesajı verir. */
export function provinceErrorMessage(name: string): string | null {
  const entry = useStationStore.getState().provinces[name];
  return entry?.status === 'error' ? entry.message : null;
}

// Kullanıcı Ayarlar'dan/uçak modundan dönüp uygulamayı öne getirdiğinde hata
// durumundaki iller için bir deneme daha (backoff'u beklemeden). `react-native`
// testlerdeki genel taklit yalnızca `Platform` veriyor (tests/setup.ts) — daha
// zengin taklit kuran dosyalar etkilenmesin diye yalnızca gerçekten fonksiyon
// olduğunda abone oluyoruz.
if (typeof AppState?.addEventListener === 'function') {
  AppState.addEventListener('change', (durum) => {
    if (durum === 'active') retryErroredProvinces();
  });
}

/**
 * Bir ilin istasyonlarını yükler (zaten yüklüyse/yükleniyorsa bekler).
 *
 * `await ensureProvince(x)` çözüldüğünde x MUTLAKA `ready` ya da `error`
 * durumundadır — `loading` iken çözülmez. Bu yüzden dönüş, o ana kadarki
 * son durumu veriyor; `findStationsAlongRoute` gibi çağıranlar "hepsi
 * patladı mı" kararını buna göre veriyor.
 */
export async function ensureProvince(name: string): Promise<'ready' | 'error'> {
  const mevcut = useStationStore.getState().provinces[name];
  if (mevcut?.status === 'ready') return 'ready';

  // Zaten uçuşta bir istek varsa ONU bekliyoruz — `loading` durumunda erken
  // dönüp çağıranı yarı yüklü veriyle bırakmıyoruz.
  const zatenVar = inFlight.get(name);
  if (zatenVar) return zatenVar;

  // Elle (durum çipi "tekrar dene") ya da `AppState` tetikledi — bekleyen
  // otomatik deneme artık gereksiz.
  clearRetry(name);

  useStationStore.setState((s) => ({
    provinces: { ...s.provinces, [name]: { status: 'loading' } },
  }));

  const istek = loadProvince(name)
    .then(({ stations, source, degraded }): 'ready' => {
      retryAttempts.delete(name);
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          [name]: { status: 'ready', stations, source, loadedAt: Date.now() },
        },
      }));
      if (degraded) {
        canliYedekIller.add(name);
        yukseltmeDenemeleri.delete(name);
        scheduleUpgrade(name);
      } else {
        canliYedekIller.delete(name);
        clearUpgrade(name);
      }
      return 'ready';
    })
    .catch((hata: unknown): 'error' => {
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          // Ekranda gösterilebilir Türkçe mesaj — ham `Error.message` değil.
          [name]: { status: 'error', message: toUserMessage(hata) },
        },
      }));
      scheduleRetry(name);
      return 'error';
    })
    .finally(() => inFlight.delete(name));

  inFlight.set(name, istek);
  return istek;
}

/**
 * `provinceCounts`'u bir kez yükler (zaten yüklüyse/yükleniyorsa bekler).
 * Hata sessizce `{}` — il balonları sayısız görünür, harita çalışmaya devam
 * eder (bkz. plan A2: "hata sessizce {}").
 */
export async function ensureProvinceCounts(): Promise<void> {
  if (useStationStore.getState().provinceCounts !== null) return;
  if (provinceCountsInFlight) return provinceCountsInFlight;

  provinceCountsInFlight = loadProvinceStationCounts()
    .catch((): ProvinceStationCounts => ({}))
    .then((counts) => {
      useStationStore.setState({ provinceCounts: counts });
    })
    .finally(() => {
      provinceCountsInFlight = null;
    });
  return provinceCountsInFlight;
}

export function getStations(names: string[]): Station[] {
  const { provinces } = useStationStore.getState();
  const byId = new Map<string, Station>();
  for (const name of names) {
    const entry = provinces[name];
    if (entry?.status === 'ready') {
      for (const station of entry.stations) byId.set(station.id, station);
    }
  }
  return [...byId.values()];
}

export function invalidateProvince(name: string): void {
  inFlight.delete(name);
  clearRetry(name);
  retryAttempts.delete(name);
  canliYedekIller.delete(name);
  clearUpgrade(name);
  yukseltmeDenemeleri.delete(name);
  useStationStore.setState((s) => {
    const kopya = { ...s.provinces };
    delete kopya[name];
    return { provinces: kopya };
  });
}

/** Yalnızca testler için: hem depoyu hem uçuştaki istek kaydını sıfırlar. */
export function resetStationStore(): void {
  inFlight.clear();
  provinceCountsInFlight = null;
  for (const timer of retryTimers.values()) clearTimeout(timer);
  retryTimers.clear();
  retryAttempts.clear();
  for (const timer of yukseltmeZamanlayicilari.values()) clearTimeout(timer);
  yukseltmeZamanlayicilari.clear();
  yukseltmeDenemeleri.clear();
  canliYedekIller.clear();
  yukseltmeDevam.clear();
  useStationStore.setState({ provinces: {}, provinceCounts: null });
}
