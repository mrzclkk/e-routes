import { expect, test } from 'vitest';
import {
  aktifFiltreSayisi,
  categoryPredicate,
  DEFAULT_STATION_FILTERS,
  isCompatible,
  passesAccessFilter,
  passesStationFilters,
  stationMatchesTier,
  stationTiers,
  useStationFilters,
} from '@/store/stationFilters';
import type { ChargeTier, Station, StationConnector } from '@/types';

const st = (access?: Station['access']): Station => ({ access }) as Station;

test('varsayılan (showRestricted=false): restricted gizlenir, gerisi görünür', () => {
  expect(passesAccessFilter(st('restricted'), false)).toBe(false);
  expect(passesAccessFilter(st('public'), false)).toBe(true);
  expect(passesAccessFilter(st('unknown'), false)).toBe(true);
  expect(passesAccessFilter(st(undefined), false)).toBe(true);
});

test('showRestricted=true: hepsi görünür', () => {
  expect(passesAccessFilter(st('restricted'), true)).toBe(true);
  expect(passesAccessFilter(st('public'), true)).toBe(true);
  expect(passesAccessFilter(st(undefined), true)).toBe(true);
});

const soket = (type: StationConnector['type'], powerKw: number | null): StationConnector => ({
  type,
  powerKw,
  count: 1,
});
const ist = (
  connectors: StationConnector[],
  maxPowerKw: number | null = null,
  access?: Station['access'],
) => ({ connectors, maxPowerKw, access }) as Station;

test('stationMatchesTier: DC/AC/HPC soketlerden türetilir, soketsiz her filtreye uyar', () => {
  const dc180 = ist([soket('CCS2', 180)]);
  const dc50 = ist([soket('CHAdeMO', 50)]);
  const ac = ist([soket('Type 2', 22)]);
  expect(stationMatchesTier(dc180, 'hpc')).toBe(true);
  expect(stationMatchesTier(dc50, 'hpc')).toBe(false);
  expect(stationMatchesTier(dc50, 'dc')).toBe(true);
  expect(stationMatchesTier(ac, 'dc')).toBe(false);
  expect(stationMatchesTier(ac, 'ac')).toBe(true);
  expect(stationMatchesTier(ist([]), 'hpc')).toBe(true);
});

test('isCompatible: araç soketi yoksa ya da istasyon soketsizse uyumlu sayılır', () => {
  const tesla = ist([soket('Tesla', 150)]);
  expect(isCompatible(tesla, undefined)).toBe(true);
  expect(isCompatible(tesla, ['CCS2'])).toBe(false);
  expect(isCompatible(tesla, ['Tesla'])).toBe(true);
  expect(isCompatible(ist([]), ['CCS2'])).toBe(true);
});

test('passesStationFilters: erişim, tip, en düşük güç (bilinmeyen güç elenir), uyumluluk', () => {
  const f = { ...DEFAULT_STATION_FILTERS, tiers: new Set<ChargeTier>() };
  expect(passesStationFilters(ist([], null, 'restricted'), f)).toBe(false);
  expect(
    passesStationFilters(ist([soket('Type 2', 22)], 22), { ...f, tiers: new Set(['dc']) }),
  ).toBe(false);
  expect(passesStationFilters(ist([soket('CCS2', 60)], 60), { ...f, minPowerKw: 50 })).toBe(true);
  expect(passesStationFilters(ist([soket('CCS2', 40)], 40), { ...f, minPowerKw: 50 })).toBe(false);
  expect(passesStationFilters(ist([], null), { ...f, minPowerKw: 50 })).toBe(false);
  expect(
    passesStationFilters(ist([soket('Tesla', 150)], 150), { ...f, onlyCompatible: true }, ['CCS2']),
  ).toBe(false);
});

test('categoryPredicate: all hepsini, compatible araca göre, diğerleri tipe göre', () => {
  const ac = ist([soket('Type 2', 22)]);
  expect(categoryPredicate('all')(ac)).toBe(true);
  expect(categoryPredicate('dc')(ac)).toBe(false);
  expect(categoryPredicate('compatible', ['CCS2'])(ac)).toBe(false);
});

test('mağaza: toggleTier ekler/çıkarır, reset varsayılana döner', () => {
  const { toggleTier, setMinPowerKw, reset } = useStationFilters.getState();
  toggleTier('dc');
  expect(useStationFilters.getState().tiers.has('dc')).toBe(true);
  toggleTier('dc');
  expect(useStationFilters.getState().tiers.has('dc')).toBe(false);
  setMinPowerKw(100);
  reset();
  expect(useStationFilters.getState().minPowerKw).toBeNull();
  expect(useStationFilters.getState().tiers.size).toBe(0);
});

test('stationTiers: istasyonun barındırdığı türler soket soket (AC, DC, HPC sırasıyla)', () => {
  // Yalnız 150 kW+ DC soket → yalnız HPC (ayrıca "DC" yazmak tekrar olurdu).
  expect(stationTiers(ist([soket('CCS2', 180)]))).toEqual(['hpc']);
  // 60 kW DC + 180 kW DC → ikisi de var.
  expect(stationTiers(ist([soket('CCS2', 180), soket('CHAdeMO', 60)]))).toEqual(['dc', 'hpc']);
  // Üçü birden; sıra soketlerin sırasından bağımsız.
  expect(stationTiers(ist([soket('CCS2', 300), soket('Type 2', 22), soket('CCS2', 120)]))).toEqual([
    'ac',
    'dc',
    'hpc',
  ]);
  expect(stationTiers(ist([soket('Type 2', 22)]))).toEqual(['ac']);
  // Gücü bilinmeyen DC soket HPC sayılmaz (filtreyle aynı kural).
  expect(stationTiers(ist([soket('CCS2', null)]))).toEqual(['dc']);
});

test('stationTiers: soket bilgisi yoksa akım tipi ve en yüksek güçten; o da yoksa boş', () => {
  const soketsiz = (currentType: Station['currentType'], maxPowerKw: number | null) =>
    ({ connectors: [], currentType, maxPowerKw }) as unknown as Station;
  expect(stationTiers(soketsiz('dc', 180))).toEqual(['hpc']);
  expect(stationTiers(soketsiz('dc', 60))).toEqual(['dc']);
  expect(stationTiers(soketsiz('dc', null))).toEqual(['dc']);
  expect(stationTiers(soketsiz('ac', 22))).toEqual(['ac']);
  expect(stationTiers(soketsiz('unknown', null))).toEqual([]);
});

test('tanınmayan soket (other, ör. CCS1) ne AC ne DC sayılır; yalnız o varsa istasyon gizlenmez', () => {
  const yalnizTanimsiz = ist([soket('other', 50)]);
  // Eskiden `other` AC'ye düşüyordu: CCS1'li DC istasyon "AC" etiketi alıp DC filtresinde eleniyordu.
  expect(stationTiers(yalnizTanimsiz)).toEqual([]);
  for (const tur of ['ac', 'dc', 'hpc'] as const) {
    expect(stationMatchesTier(yalnizTanimsiz, tur)).toBe(true);
  }
  // Bilinen soket varsa karar yalnız ona göre; tanınmayan soket yön değiştirmez.
  const karisik = ist([soket('Type 2', 22), soket('other', 50)]);
  expect(stationTiers(karisik)).toEqual(['ac']);
  expect(stationMatchesTier(karisik, 'ac')).toBe(true);
  expect(stationMatchesTier(karisik, 'dc')).toBe(false);
  // Soketsizdeki gibi: tanınmayan sokette akım tipi biliniyorsa ondan türer.
  const tanimsizDc = { connectors: [soket('other', 50)], currentType: 'dc', maxPowerKw: 50 };
  expect(stationTiers(tanimsizDc as unknown as Station)).toEqual(['dc']);
});

test('stationTiers: etiketlenen her tür, o türün filtresinden de geçer', () => {
  const ornekler = [
    ist([soket('CCS2', 180)]),
    ist([soket('CCS2', 180), soket('CHAdeMO', 60)]),
    ist([soket('Type 2', 22), soket('CCS2', 50)]),
  ];
  for (const o of ornekler) {
    for (const tur of stationTiers(o)) expect(stationMatchesTier(o, tur)).toBe(true);
  }
});

test('aktifFiltreSayisi: yalnız daraltan gruplar sayılır, şarj tipleri tek filtre', () => {
  const bos = { tiers: new Set<ChargeTier>(), minPowerKw: null, onlyCompatible: false };
  expect(aktifFiltreSayisi(bos)).toBe(0);
  expect(aktifFiltreSayisi({ ...bos, tiers: new Set<ChargeTier>(['hpc']) })).toBe(1);
  // Üç tip seçili olsa da "Şarj tipi" tek grup.
  expect(aktifFiltreSayisi({ ...bos, tiers: new Set<ChargeTier>(['ac', 'dc', 'hpc']) })).toBe(1);
  // Kullanıcının bildirdiği durum: HPC + 150 kW.
  expect(aktifFiltreSayisi({ ...bos, tiers: new Set<ChargeTier>(['hpc']), minPowerKw: 150 })).toBe(
    2,
  );
  expect(
    aktifFiltreSayisi({
      tiers: new Set<ChargeTier>(['dc']),
      minPowerKw: 50,
      onlyCompatible: true,
    }),
  ).toBe(3);
});

test('aktifFiltreSayisi: showRestricted (genişleten tercih) sayılmaz', () => {
  const degerler = { ...DEFAULT_STATION_FILTERS, showRestricted: true };
  expect(aktifFiltreSayisi(degerler)).toBe(0);
});

test('mağaza: clearFilters daraltan filtreleri siler, showRestricted tercihine dokunmaz', () => {
  const { toggleTier, setMinPowerKw, setOnlyCompatible, setShowRestricted, clearFilters, reset } =
    useStationFilters.getState();
  reset();
  toggleTier('hpc');
  setMinPowerKw(150);
  setOnlyCompatible(true);
  setShowRestricted(true);
  expect(aktifFiltreSayisi(useStationFilters.getState())).toBe(3);
  clearFilters();
  const sonra = useStationFilters.getState();
  expect(aktifFiltreSayisi(sonra)).toBe(0);
  expect(sonra.showRestricted).toBe(true);
  reset();
});
