import { create } from 'zustand';
import { loadProvince } from '@/services/stationRepository';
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
}

export const useStationStore = create<StationState>(() => ({ provinces: {} }));

/** Aynı ili aynı anda iki ekran isterse tek istek atılsın diye. */
const inFlight = new Map<string, Promise<void>>();

export async function ensureProvince(name: string): Promise<void> {
  const mevcut = useStationStore.getState().provinces[name];
  if (mevcut && mevcut.status !== 'error') return;

  const zatenVar = inFlight.get(name);
  if (zatenVar) return zatenVar;

  useStationStore.setState((s) => ({
    provinces: { ...s.provinces, [name]: { status: 'loading' } },
  }));

  const istek = loadProvince(name)
    .then(({ stations, source }) => {
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          [name]: { status: 'ready', stations, source, loadedAt: Date.now() },
        },
      }));
    })
    .catch((hata: unknown) => {
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          [name]: {
            status: 'error',
            message: hata instanceof Error ? hata.message : 'bilinmeyen hata',
          },
        },
      }));
    })
    .finally(() => inFlight.delete(name));

  inFlight.set(name, istek);
  return istek;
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
  useStationStore.setState((s) => {
    const kopya = { ...s.provinces };
    delete kopya[name];
    return { provinces: kopya };
  });
}
