import { expect, test } from 'vitest';
import { koridorPinleriniSuz } from '@/screens/home/map/koridorPinleri';
import type { Station } from '@/types';

const ist = (id: string, latitude: number, longitude: number): Station =>
  ({ id, coords: { latitude, longitude } }) as Station;

const A = ist('a', 40.0, 30.0);
const B = ist('b', 40.01, 30.0); // ~1,1 km kuzey
const C = ist('c', 40.02, 30.0);

test('varış da durak da yoksa liste olduğu gibi döner', () => {
  expect(koridorPinleriniSuz([A, B, C], null, 80, [])).toEqual([A, B, C]);
});

test('durağın tam üstündeki istasyon pini gizlenir (farklı kimlik, aynı konum dahil)', () => {
  const ikiz = ist('a-kopya', 40.0, 30.0);
  expect(
    koridorPinleriniSuz([A, ikiz, B], null, 80, [{ latitude: 40.0, longitude: 30.0 }]),
  ).toEqual([B]);
});

test('durağa 30 m’den uzak komşu istasyon gizlenmez', () => {
  const komsu = ist('k', 40.0005, 30.0); // ~55 m
  expect(koridorPinleriniSuz([komsu], null, 80, [{ latitude: 40.0, longitude: 30.0 }])).toEqual([
    komsu,
  ]);
});

test('varışa 80 m içindeki istasyon gizlenir, durak eşiğinden bağımsız', () => {
  const yakin = ist('y', 40.0005, 30.0); // ~55 m
  expect(koridorPinleriniSuz([yakin, B], { latitude: 40.0, longitude: 30.0 }, 80, [])).toEqual([B]);
});

test('hem varış hem birden çok durak birlikte süzer', () => {
  const D = ist('d', 40.03, 30.0);
  const sonuc = koridorPinleriniSuz([A, B, C, D], { latitude: 40.03, longitude: 30.0 }, 80, [
    { latitude: 40.0, longitude: 30.0 }, // A'nın üstü
    { latitude: 40.02, longitude: 30.0 }, // C'nin üstü
  ]);
  expect(sonuc).toEqual([B]);
});
