import { expect, test } from 'vitest';
import {
  categoryPredicate,
  DEFAULT_STATION_FILTERS,
  isCompatible,
  passesAccessFilter,
  passesStationFilters,
  stationMatchesTier,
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
