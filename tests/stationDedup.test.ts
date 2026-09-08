import { expect, test } from 'vitest';
import {
  haversineMeters,
  mergeNearDuplicates,
  normalizeOperator,
  type DedupStation,
} from '../scripts/stationDedup';

const st = (o: Partial<DedupStation> & { id: string }): DedupStation => ({
  name: o.id,
  operator: null,
  coords: { latitude: 41, longitude: 29 },
  connectorCount: 1,
  maxPowerKw: 50,
  ...o,
});

test('normalizeOperator: büyük/küçük, boşluk, nokta, çizgi farkını siler', () => {
  expect(normalizeOperator('ZES A.Ş.')).toBe(normalizeOperator('zes aş'));
  expect(normalizeOperator('WAT Mobilite')).toBe('watmobilite');
  expect(normalizeOperator(null)).toBe('');
});

test('aynı işletmecinin 50 m içindeki iki kaydı tek kayda iner', () => {
  const a = st({ id: 'a', operator: 'Trugo', coords: { latitude: 41.0, longitude: 29.0 } });
  const b = st({
    id: 'b',
    operator: 'trugo',
    coords: { latitude: 41.0003, longitude: 29.0 }, // ~33 m
  });
  const { kept, removed } = mergeNearDuplicates([a, b]);
  expect(removed).toBe(1);
  expect(kept.map((s) => s.id)).toEqual(['a']); // ilk görülen id korunur (puanlar ona bağlı)
});

test('farklı işletmeci aynı noktada birleşmez', () => {
  const a = st({ id: 'a', operator: 'ZES', coords: { latitude: 41, longitude: 29 } });
  const b = st({ id: 'b', operator: 'WAT Mobilite', coords: { latitude: 41, longitude: 29 } });
  expect(mergeNearDuplicates([a, b]).removed).toBe(0);
});

test('işletmecisi ve adı farklı olan yakın kayıtlar birleşmez (forecourt: ZES + Trugo yan yana)', () => {
  const a = st({ id: 'a', operator: 'ZES', name: 'ZES', coords: { latitude: 41, longitude: 29 } });
  const b = st({
    id: 'b',
    operator: 'Trugo',
    name: 'Trugo',
    coords: { latitude: 41.0001, longitude: 29 },
  });
  expect(mergeNearDuplicates([a, b]).removed).toBe(0);
});

test('işletmeci null ama aynı isim → birleşir (TomTom markasız kopyası)', () => {
  const a = st({
    id: 'a',
    operator: null,
    name: 'Astor Şarj',
    coords: { latitude: 41, longitude: 29 },
  });
  const b = st({
    id: 'b',
    operator: null,
    name: 'astor şarj',
    coords: { latitude: 41.0002, longitude: 29 },
  });
  const { kept, removed } = mergeNearDuplicates([a, b]);
  expect(removed).toBe(1);
  expect(kept.map((s) => s.id)).toEqual(['a']);
});

test('jenerik "Şarj istasyonu" adı eşleştirme yapmaz', () => {
  const a = st({
    id: 'a',
    operator: null,
    name: 'Şarj istasyonu',
    coords: { latitude: 41, longitude: 29 },
  });
  const b = st({
    id: 'b',
    operator: null,
    name: 'Şarj istasyonu',
    coords: { latitude: 41.0002, longitude: 29 },
  });
  expect(mergeNearDuplicates([a, b]).removed).toBe(0);
});

test('eşik dışındaki aynı işletmeci kaydı korunur', () => {
  const a = st({ id: 'a', operator: 'Trugo', coords: { latitude: 41.0, longitude: 29.0 } });
  const b = st({ id: 'b', operator: 'Trugo', coords: { latitude: 41.01, longitude: 29.0 } }); // ~1.1 km
  expect(mergeNearDuplicates([a, b]).removed).toBe(0);
});

test('tutulan kayda zengin olanın ayrıntıları emiliyor, id sabit kalıyor', () => {
  const zayif = st({
    id: 'zayif',
    operator: 'Trugo',
    connectorCount: 1,
    maxPowerKw: 22,
    address: null,
    coords: { latitude: 41, longitude: 29 },
  });
  const zengin = st({
    id: 'zengin',
    operator: 'Trugo',
    connectorCount: 4,
    maxPowerKw: 180,
    address: 'Cumhuriyet Mah. No:1',
    coords: { latitude: 41.0002, longitude: 29 },
  });
  const { kept } = mergeNearDuplicates([zayif, zengin]);
  expect(kept).toHaveLength(1);
  expect(kept[0].id).toBe('zayif');
  expect(kept[0].maxPowerKw).toBe(180);
  expect(kept[0].connectorCount).toBe(4);
  expect(kept[0].address).toBe('Cumhuriyet Mah. No:1');
});

test('tek noktaya yığılmış üç kopya tek kayda iner', () => {
  // Gerçek TomTom kopyaları çok sıkı (birkaç metre); hepsi tutulan kaydın
  // eşiği içinde kalıyor.
  const a = st({ id: 'a', operator: 'X', coords: { latitude: 41.0, longitude: 29.0 } });
  const b = st({ id: 'b', operator: 'X', coords: { latitude: 41.00005, longitude: 29.0 } });
  const c = st({ id: 'c', operator: 'X', coords: { latitude: 41.0001, longitude: 29.00005 } });
  const { kept, removed } = mergeNearDuplicates([a, b, c]);
  expect(removed).toBe(2);
  expect(kept.map((s) => s.id)).toEqual(['a']);
});

test('eşik ötesindeki zincir tamamen çökmez (a~b, b absorbe, c yalnız a ile ölçülür)', () => {
  const a = st({ id: 'a', operator: 'X', coords: { latitude: 41.0, longitude: 29.0 } });
  const b = st({ id: 'b', operator: 'X', coords: { latitude: 41.0003, longitude: 29.0 } }); // ~33 m
  const c = st({ id: 'c', operator: 'X', coords: { latitude: 41.0006, longitude: 29.0 } }); // a'ya ~66 m
  const { kept, removed } = mergeNearDuplicates([a, b, c]);
  expect(removed).toBe(1);
  expect(kept.map((s) => s.id)).toEqual(['a', 'c']);
});

test('koordinatsız kayıt olduğu gibi geçer', () => {
  const a = st({ id: 'a', operator: 'X', coords: null });
  const b = st({ id: 'b', operator: 'X', coords: undefined });
  const { kept, removed } = mergeNearDuplicates([a, b]);
  expect(removed).toBe(0);
  expect(kept).toHaveLength(2);
});

test('haversineMeters bilinen mesafeyi kabaca veriyor', () => {
  // 0.001° enlem ≈ 111 m
  expect(
    haversineMeters({ latitude: 41, longitude: 29 }, { latitude: 41.001, longitude: 29 }),
  ).toBeGreaterThan(105);
  expect(
    haversineMeters({ latitude: 41, longitude: 29 }, { latitude: 41.001, longitude: 29 }),
  ).toBeLessThan(118);
});
