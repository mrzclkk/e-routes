import { beforeEach, expect, test, vi } from 'vitest';
import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Station } from '@/types';

// Bellekte çalışan AsyncStorage — gerçek modül native köprü istiyor.
const depo = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (k: string) => depo.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      depo.set(k, v);
    }),
    removeItem: vi.fn(async (k: string) => {
      depo.delete(k);
    }),
  },
}));

const { sonAramaEkle, sonAramalariTemizle, sonAramalariYukle } = await import('@/data/recents');

const ist = (id: string) => ({ id, name: id }) as Station;
const yer = (id: string): PlaceResult => ({
  id,
  name: id,
  address: '',
  coords: { latitude: 40, longitude: 30 },
});

beforeEach(() => depo.clear());

test('istasyon ve yer karışık, en yeni başta; tekrar eklenen başa taşınır', async () => {
  await sonAramaEkle({ kind: 'station', station: ist('a') });
  await sonAramaEkle({ kind: 'place', place: yer('p') });
  const liste = await sonAramaEkle({ kind: 'station', station: ist('a') });
  expect(liste.map((r) => (r.kind === 'station' ? r.station.id : r.place.id))).toEqual(['a', 'p']);
});

test('en fazla 8 kayıt', async () => {
  for (let i = 0; i < 12; i++) await sonAramaEkle({ kind: 'place', place: yer(`p${i}`) });
  const liste = await sonAramalariYukle();
  expect(liste).toHaveLength(8);
  expect(liste[0].kind === 'place' && liste[0].place.id).toBe('p11');
});

test('göç: v1 iki listesi tek listeye birleşir (önce istasyonlar), v2 anahtarına yazılır', async () => {
  depo.set('recents:places:v1', JSON.stringify([yer('p1'), yer('p2')]));
  depo.set('recents:stations:v1', JSON.stringify([ist('s1')]));
  const liste = await sonAramalariYukle();
  expect(liste.map((r) => (r.kind === 'station' ? r.station.id : r.place.id))).toEqual([
    's1',
    'p1',
    'p2',
  ]);
  expect(depo.has('recents:v2')).toBe(true);
});

test('temizle: yeni ve eski anahtarların hepsini siler', async () => {
  depo.set('recents:places:v1', '[]');
  depo.set('recents:stations:v1', '[]');
  await sonAramaEkle({ kind: 'place', place: yer('p') });
  await sonAramalariTemizle();
  expect(depo.size).toBe(0);
  expect(await sonAramalariYukle()).toEqual([]);
});

test('bozuk kayıt sessizce boş liste', async () => {
  depo.set('recents:v2', '{bozuk');
  expect(await sonAramalariYukle()).toEqual([]);
});
