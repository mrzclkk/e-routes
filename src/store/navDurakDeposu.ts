import { create } from 'zustand';
import type { Station } from '@/types';

/**
 * Sürüş ekranı ile istasyon kartı (`StationDetail`) arasındaki köprü.
 *
 * Kart ayrı bir native sayfa (formSheet); "Durağa ekle" rotayı yeniden
 * hesaplayan `NavScreen.durakEkle`'yi çağırmalı. Fonksiyonu gezinti
 * parametresiyle taşımak React Navigation'ın "serileştirilemeyen değer"
 * uyarısını verir ve parametre bayatlar (eklenen duraklar değişince kartın
 * "eklendi" durumu eski kalırdı). Bu yüzden `NavScreen` kendi güncel
 * `durakEkle`'sini, eklenmiş durakların kimliklerini ve varış kimliğini
 * buraya YAYINLAR, kapanınca bırakır; kart yalnız okur.
 *
 * Sürüş ekranı yokken (`ekle === null`) kartta karo çıkmaz.
 */
export interface NavDurakDeposuState {
  ekle: ((station: Station) => void) | null;
  /** Rotada zaten ara durak olan istasyon kimlikleri. */
  eklenenKimlikler: ReadonlySet<string>;
  /** Rotanın varışı bir istasyonsa kimliği — onu durak yapmak anlamsız. */
  varisKimligi: string | null;
  baglan: (deger: Pick<NavDurakDeposuState, 'ekle' | 'eklenenKimlikler' | 'varisKimligi'>) => void;
  birak: () => void;
}

const BOS: ReadonlySet<string> = new Set();

export const useNavDurakDeposu = create<NavDurakDeposuState>()((set) => ({
  ekle: null,
  eklenenKimlikler: BOS,
  varisKimligi: null,
  baglan: ({ ekle, eklenenKimlikler, varisKimligi }) =>
    set({ ekle, eklenenKimlikler, varisKimligi }),
  birak: () => set({ ekle: null, eklenenKimlikler: BOS, varisKimligi: null }),
}));
