import { expect, test } from 'vitest';
import {
  assign,
  candidateRadius,
  haversineMeters,
  matchProvince,
  scorePair,
  tokenOverlap,
  type DbStation,
  type EpdkRow,
} from '../scripts/epdkMatch';

const epdk = (o: Partial<EpdkRow>): EpdkRow => ({
  srjNo: 'ŞRJ/1',
  name: 'İstasyon',
  marka: '',
  hizmet: 'public',
  il: 'Adana',
  ilce: 'Seyhan',
  socketCount: 2,
  maxPowerKw: 180,
  lat: 37.0,
  lng: 35.32,
  locationType: 'ROOFTOP',
  ...o,
});

const dbSt = (o: Partial<DbStation> & { id: string }): DbStation => ({
  name: 'İstasyon',
  operator: null,
  coords: { latitude: 37.0, longitude: 35.32 },
  connectorCount: 2,
  maxPowerKw: 180,
  ...o,
});

test('candidateRadius: marka eşleşince geniş, eşleşmeyince kesinliğe göre dar', () => {
  expect(candidateRadius('ROOFTOP', true)).toBe(1200);
  expect(candidateRadius('APPROXIMATE', true)).toBe(1200);
  expect(candidateRadius('ROOFTOP', false)).toBe(300);
  expect(candidateRadius('RANGE_INTERPOLATED', false)).toBe(300);
  expect(candidateRadius('GEOMETRIC_CENTER', false)).toBe(600);
  expect(candidateRadius('APPROXIMATE', false)).toBe(1000);
});

test('scorePair: marka farklı + uzak → null (dar yarıçap)', () => {
  const e = epdk({ marka: 'zes', locationType: 'ROOFTOP', lat: 37.0, lng: 35.32 }); // r=300
  const d = dbSt({ id: 'a', operator: 'Trugo', coords: { latitude: 37.005, longitude: 35.32 } }); // ~555 m
  expect(scorePair(e, d)).toBeNull();
});

test('scorePair: aynı marka 800 m → eşleşir (geniş yarıçap)', () => {
  const e = epdk({ marka: 'Trugo', locationType: 'GEOMETRIC_CENTER', lat: 37.0, lng: 35.32 });
  const d = dbSt({ id: 'a', operator: 'Trugo', coords: { latitude: 37.0072, longitude: 35.32 } }); // ~800 m
  const s = scorePair(e, d);
  expect(s).not.toBeNull();
  expect(s!).toBeGreaterThan(0.8); // ~0.33 yakınlık + 0.8 marka
});

test('scorePair: yakın + marka + güç aynı → yüksek skor', () => {
  const e = epdk({ marka: 'zes', maxPowerKw: 180, lat: 37.0, lng: 35.32 });
  const d = dbSt({
    id: 'a',
    operator: 'ZES',
    maxPowerKw: 180,
    coords: { latitude: 37.0001, longitude: 35.32 },
  });
  const s = scorePair(e, d)!;
  expect(s).toBeGreaterThan(1.4); // ~yakınlık 1 + marka 0.6 + güç 0.15
});

test('scorePair: aynı konum ama farklı marka → düşük ama sıfır değil', () => {
  const e = epdk({ marka: 'zes', name: 'ZES Şarj' });
  const d = dbSt({ id: 'a', operator: 'Trugo', name: 'Trugo' });
  const s = scorePair(e, d)!;
  expect(s).toBeGreaterThan(0);
  expect(s).toBeLessThan(1.2);
});

test('tokenOverlap: ortak anlamlı kelime', () => {
  expect(tokenOverlap('Aytemiz Serhat Petrol', 'Aytemiz')).toBeGreaterThan(0);
  expect(tokenOverlap('Ceyhan Devlet Hastanesi', 'Trugo')).toBe(0);
});

test('assign: açgözlü, her iki taraf bir kez', () => {
  const pairs = [
    { e: 0, d: 0, score: 1.8 },
    { e: 0, d: 1, score: 1.2 },
    { e: 1, d: 0, score: 1.5 }, // d=0 zaten alındı
    { e: 1, d: 1, score: 0.9 },
  ];
  const m = assign(pairs);
  expect(m.get(0)).toBe(0);
  expect(m.get(1)).toBe(1);
  expect(m.size).toBe(2);
});

test('assign: minScore altındakiler atanmaz', () => {
  const m = assign([{ e: 0, d: 0, score: 0.1 }], 0.15);
  expect(m.size).toBe(0);
});

test('matchProvince: public/restricted/unmatched sayımı', () => {
  const e = [
    epdk({ srjNo: 'A', marka: 'zes', hizmet: 'public', lat: 37.0, lng: 35.32 }),
    epdk({ srjNo: 'B', marka: 'trugo', hizmet: 'restricted', lat: 37.05, lng: 35.4 }),
    epdk({ srjNo: 'C', marka: 'wat', hizmet: 'public', lat: 38.0, lng: 36.0 }), // DB'de karşılığı yok
  ];
  const d = [
    dbSt({ id: 's1', operator: 'ZES', coords: { latitude: 37.0001, longitude: 35.32 } }),
    dbSt({ id: 's2', operator: 'Trugo', coords: { latitude: 37.0501, longitude: 35.4 } }),
    dbSt({ id: 's3', operator: 'EcoBox', coords: { latitude: 39.0, longitude: 37.0 } }), // EPDK'de yok
  ];
  const r = matchProvince(e, d);
  expect(r.matchedPublic).toBe(1); // s1 ↔ A
  expect(r.matchedRestricted).toBe(1); // s2 ↔ B
  expect(r.dbAccess.get('s1')).toBe('public');
  expect(r.dbAccess.get('s2')).toBe('restricted');
  expect(r.unmatchedDb).toBe(1); // s3
  expect(r.unmatchedEpdk).toBe(1); // C
  expect(r.unmatchedEpdkPublic).toBe(1);
});

test('haversineMeters ~111 m / 0.001°', () => {
  const m = haversineMeters({ lat: 40, lng: 29 }, { lat: 40.001, lng: 29 });
  expect(m).toBeGreaterThan(105);
  expect(m).toBeLessThan(118);
});
