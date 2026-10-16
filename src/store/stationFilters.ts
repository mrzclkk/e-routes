import { create } from 'zustand';
import {
  HPC_THRESHOLD_KW,
  type ChargeTier,
  type ConnectorType,
  type Station,
  type StationCategory,
  type StationConnector,
} from '@/types';

/**
 * İstasyon görünürlük filtreleri — oturum boyunca, harita + listeler +
 * `StationFilters` sayfası arasında ORTAK (V2). v1'de HPC/DC/AC çipleri
 * MapScreen'in, en düşük güç StationsScreen'in yerel state'iydi; tek sayfa
 * tasarımında aynı filtreyi üç yüzey okuyor.
 *
 * `showRestricted`: EPDK'nın "Özel" (`access: 'restricted'`) işaretlediği
 * istasyonlar — varsayılan GİZLİ. Uygulama "halka açık şarj noktası bul"
 * vaadinde; özel otoparklar/şantiye istasyonları listeyi şişiriyordu (bkz.
 * kararlar.md → "EPDK geocode-eşleştirme"). `access` alanı olmayan ya da
 * `unknown` olanlar HER ZAMAN görünür.
 */
export interface StationFilterValues {
  showRestricted: boolean;
  /** Boş küme = tip filtresi yok. */
  tiers: ReadonlySet<ChargeTier>;
  minPowerKw: number | null;
  onlyCompatible: boolean;
}

interface StationFilterState extends StationFilterValues {
  setShowRestricted: (value: boolean) => void;
  toggleTier: (tier: ChargeTier) => void;
  setMinPowerKw: (kw: number | null) => void;
  setOnlyCompatible: (value: boolean) => void;
  /** Yalnız DARALTAN filtreleri kaldırır (`aktifFiltreSayisi`); `showRestricted` tercihine dokunmaz. */
  clearFilters: () => void;
  reset: () => void;
}

export const DEFAULT_STATION_FILTERS: StationFilterValues = {
  showRestricted: false,
  tiers: new Set<ChargeTier>(),
  minPowerKw: null,
  onlyCompatible: false,
};

export const useStationFilters = create<StationFilterState>((set) => ({
  ...DEFAULT_STATION_FILTERS,
  setShowRestricted: (value) => set({ showRestricted: value }),
  toggleTier: (tier) =>
    set((s) => {
      const sonraki = new Set(s.tiers);
      if (sonraki.has(tier)) sonraki.delete(tier);
      else sonraki.add(tier);
      return { tiers: sonraki };
    }),
  setMinPowerKw: (minPowerKw) => set({ minPowerKw }),
  setOnlyCompatible: (onlyCompatible) => set({ onlyCompatible }),
  clearFilters: () =>
    set({ tiers: new Set<ChargeTier>(), minPowerKw: null, onlyCompatible: false }),
  // Yeni Set: varsayılan nesnenin kümesi paylaşılıp dışarıdan değiştirilmesin.
  reset: () => set({ ...DEFAULT_STATION_FILTERS, tiers: new Set<ChargeTier>() }),
}));

/**
 * Listeyi/haritayı DARALTAN filtre sayısı — çipte "Filtrele · 2", harita filtre
 * tuşunun vurgusu. Şarj tipleri (kaç tane seçilirse seçilsin) TEK filtre sayılır:
 * kullanıcı "Şarj tipi, En düşük güç, Uyumlu" diye üç grup görüyor.
 *
 * `showRestricted` sayılmaz: o listeyi GENİŞLETEN bir tercih (varsayılan özel
 * istasyonları gizli tutuyor) ve ayrıca Tercihler'de duruyor; açık olması
 * "az sonuç" nedeni değil.
 */
export function aktifFiltreSayisi(
  values: Pick<StationFilterValues, 'tiers' | 'minPowerKw' | 'onlyCompatible'>,
): number {
  return (
    (values.tiers.size > 0 ? 1 : 0) +
    (values.minPowerKw !== null ? 1 : 0) +
    (values.onlyCompatible ? 1 : 0)
  );
}

/** `access` süzmesi — `restricted` olanları, tercih kapalıysa eler. */
export function passesAccessFilter(station: Station, showRestricted: boolean): boolean {
  return showRestricted || station.access !== 'restricted';
}

const DC_SOKETLER = new Set<string>(['CCS2', 'CHAdeMO', 'Tesla']);

/**
 * Türü bilinen soketler. Sağlayıcıların tanımadığı tipler (`other`, ör. CCS1)
 * ne AC ne DC'ye uydurulur: eskiden "DC değil" diye AC sayılıyor, CCS1'li bir
 * DC istasyon "AC" etiketi alıp DC filtresinde eleniyordu.
 */
function bilinenSoketler(station: Station): StationConnector[] {
  return station.connectors.filter((soket) => soket.type !== 'other');
}

/**
 * Soketlerden tip: HPC = eşik üstü DC. Türü bilinen soket yoksa (hiç soket yok
 * ya da hepsi `other`) her tipe UYAR — bilemediğimiz istasyonu filtreyle
 * gizlemiyoruz (v1 MapScreen kuralı).
 */
export function stationMatchesTier(station: Station, tier: ChargeTier): boolean {
  const soketler = bilinenSoketler(station);
  if (soketler.length === 0) return true;
  return soketler.some((soket) => {
    const dc = DC_SOKETLER.has(soket.type);
    if (tier === 'ac') return !dc;
    if (tier === 'dc') return dc;
    return dc && (soket.powerKw ?? 0) >= HPC_THRESHOLD_KW;
  });
}

const TUR_SIRASI: readonly ChargeTier[] = ['ac', 'dc', 'hpc'];

/**
 * İstasyonun BARINDIRDIĞI türler — satır/kart etiketi için (2026-10-01,
 * kullanıcı istedi: "aynı istasyonda iki tür de varsa ikisini de etiketle").
 *
 * `stationMatchesTier`'dan farkı: o "bu filtreye uyar mı" diye sorar ve
 * 150 kW+ soketi hem DC hem HPC sayar; burada her soket TEK sınıfa düşer —
 * AC, DC (150 kW altı ya da gücü bilinmeyen) ya da HPC (150 kW+). Yalnız
 * 180 kW'lık soketi olan istasyon "HPC"dir, 60 + 180 kW'lık olan "DC" ve
 * "HPC". Etiketlenen her tür o türün filtresinden de geçer (testte).
 *
 * Türü bilinen soket yoksa (hiç soket yok ya da hepsi `other`) akım tipi +
 * en yüksek güçten tek tür; o da bilinmiyorsa boş (uydurmuyoruz). Sıra sabit:
 * AC, DC, HPC.
 */
export function stationTiers(station: Station): ChargeTier[] {
  const bulunan = new Set<ChargeTier>();
  const soketler = bilinenSoketler(station);
  if (soketler.length === 0) {
    if (station.currentType === 'ac') bulunan.add('ac');
    else if (station.currentType === 'dc') {
      bulunan.add((station.maxPowerKw ?? 0) >= HPC_THRESHOLD_KW ? 'hpc' : 'dc');
    }
  }
  for (const soket of soketler) {
    if (!DC_SOKETLER.has(soket.type)) bulunan.add('ac');
    else bulunan.add((soket.powerKw ?? 0) >= HPC_THRESHOLD_KW ? 'hpc' : 'dc');
  }
  return TUR_SIRASI.filter((tur) => bulunan.has(tur));
}

/** Araç soketiyle uyum. Araç ya da soket bilgisi yoksa uyumlu sayılır. */
export function isCompatible(
  station: Station,
  vehicleConnectors?: readonly ConnectorType[],
): boolean {
  if (!vehicleConnectors || vehicleConnectors.length === 0) return true;
  if (station.connectors.length === 0) return true;
  const kume = new Set<string>(vehicleConnectors);
  return station.connectors.some((soket) => kume.has(soket.type));
}

/**
 * Tüm filtreler. En düşük güç seçiliyken gücü BİLİNMEYEN istasyon elenir
 * (v1 StationsScreen kuralı: kullanıcı açıkça eşik istedi, doğrulayamıyoruz).
 */
export function passesStationFilters(
  station: Station,
  values: StationFilterValues,
  vehicleConnectors?: readonly ConnectorType[],
): boolean {
  if (!passesAccessFilter(station, values.showRestricted)) return false;
  if (values.tiers.size > 0) {
    let uyan = false;
    for (const tier of values.tiers) if (stationMatchesTier(station, tier)) uyan = true;
    if (!uyan) return false;
  }
  if (
    values.minPowerKw !== null &&
    (station.maxPowerKw === null || station.maxPowerKw < values.minPowerKw)
  ) {
    return false;
  }
  if (values.onlyCompatible && !isCompatible(station, vehicleConnectors)) return false;
  return true;
}

/** Hızlı Bul / kategori paneli yüklemi. */
export function categoryPredicate(
  category: StationCategory,
  vehicleConnectors?: readonly ConnectorType[],
): (station: Station) => boolean {
  if (category === 'all') return () => true;
  if (category === 'compatible') return (s) => isCompatible(s, vehicleConnectors);
  return (s) => stationMatchesTier(s, category);
}
