import { afterEach, expect, test, vi } from 'vitest';
import { durakDurumu } from '@/utils/durakDurumu';
import { useNavDurakDeposu } from '@/store/navDurakDeposu';
import type { Station } from '@/types';

afterEach(() => useNavDurakDeposu.getState().birak());

test('rotada durak da varış da değilse eklenebilir', () => {
  expect(durakDurumu('a', ['b', 'c'], 'd')).toBe('eklenebilir');
  expect(durakDurumu('a', [], null)).toBe('eklenebilir');
  expect(durakDurumu('a', new Set<string>(), undefined)).toBe('eklenebilir');
});

test('zaten ara durak olan istasyon eklendi sayılır (dizi ve Set ile aynı)', () => {
  expect(durakDurumu('b', ['a', 'b'], 'd')).toBe('eklendi');
  expect(durakDurumu('b', new Set(['b']), null)).toBe('eklendi');
});

test('varış istasyonu durak yapılamaz: varis', () => {
  expect(durakDurumu('d', ['a'], 'd')).toBe('varis');
});

test('varış, eklenmiş listede de geçse varış önce gelir (karo hiç çıkmaz)', () => {
  expect(durakDurumu('d', ['d'], 'd')).toBe('varis');
});

test('depo: sürüş ekranı yokken ekle null, boş küme', () => {
  const { ekle, eklenenKimlikler, varisKimligi } = useNavDurakDeposu.getState();
  expect(ekle).toBeNull();
  expect(eklenenKimlikler.size).toBe(0);
  expect(varisKimligi).toBeNull();
});

test('depo: baglan yayınlar, kart güncel durakEkle ve kimlikleri okur', () => {
  const durakEkle = vi.fn();
  useNavDurakDeposu.getState().baglan({
    ekle: durakEkle,
    eklenenKimlikler: new Set(['x']),
    varisKimligi: 'v',
  });
  const durum = useNavDurakDeposu.getState();
  expect(durakDurumu('x', durum.eklenenKimlikler, durum.varisKimligi)).toBe('eklendi');
  expect(durakDurumu('v', durum.eklenenKimlikler, durum.varisKimligi)).toBe('varis');
  const istasyon = { id: 'y', coords: { latitude: 1, longitude: 2 } } as Station;
  durum.ekle?.(istasyon);
  expect(durakEkle).toHaveBeenCalledWith(istasyon);
});

test('depo: yeniden baglan eskisini ezer (eklenen duraklar değişince kart bayat kalmaz)', () => {
  const { baglan } = useNavDurakDeposu.getState();
  baglan({ ekle: vi.fn(), eklenenKimlikler: new Set(), varisKimligi: null });
  expect(durakDurumu('y', useNavDurakDeposu.getState().eklenenKimlikler, null)).toBe('eklenebilir');
  baglan({ ekle: vi.fn(), eklenenKimlikler: new Set(['y']), varisKimligi: null });
  expect(durakDurumu('y', useNavDurakDeposu.getState().eklenenKimlikler, null)).toBe('eklendi');
});

test('depo: birak (sürüş ekranı kapanınca) hepsini sıfırlar', () => {
  useNavDurakDeposu.getState().baglan({
    ekle: vi.fn(),
    eklenenKimlikler: new Set(['x']),
    varisKimligi: 'v',
  });
  useNavDurakDeposu.getState().birak();
  const durum = useNavDurakDeposu.getState();
  expect(durum.ekle).toBeNull();
  expect(durum.eklenenKimlikler.size).toBe(0);
  expect(durum.varisKimligi).toBeNull();
});
