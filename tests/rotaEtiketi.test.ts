import { expect, test } from 'vitest';
import { balonEtiketi, kartEtiketi, BALON_YOL_ADI_EN_FAZLA } from '@/screens/home/map/rotaEtiketi';

test('kart: en hızlı rota yol adıyla, alternatif yalnız yol adıyla', () => {
  expect(kartEtiketi({ via: 'O-4 + O-1' }, true)).toBe('En hızlı · O-4 + O-1 üzerinden');
  expect(kartEtiketi({ via: 'D100' }, false)).toBe('D100 üzerinden');
});

test('kart: yol adı yoksa eski etiketler', () => {
  expect(kartEtiketi({}, true)).toBe('En hızlı');
  expect(kartEtiketi({}, false)).toBe('Alternatif');
});

test('balon: birden çok rotada yol adı, tek rotada eski etiket', () => {
  expect(balonEtiketi({ via: 'O-4 + O-2' }, false, 4)).toBe('O-4 + O-2');
  expect(balonEtiketi({ via: 'O-4' }, true, 1)).toBe('En hızlı');
  expect(balonEtiketi({}, false, 3)).toBe('Alternatif');
});

test('balon: uzun yol adı kısaltılır, sabit ölçülü balonu şişirmez', () => {
  const etiket = balonEtiketi({ via: 'O-4 + Süreyya İlmen Paşa Caddesi' }, false, 2);
  expect(etiket.length).toBeLessThanOrEqual(BALON_YOL_ADI_EN_FAZLA);
  expect(etiket.endsWith('…')).toBe(true);
});

test('kart: ana yol önerisi "Ana yol" diye etiketlenir, en hızlı olan kendi etiketini korur', () => {
  expect(kartEtiketi({ via: 'Çark Caddesi', anaYolOnerisi: true }, false)).toBe(
    'Ana yol · Çark Caddesi üzerinden',
  );
  expect(kartEtiketi({ via: '182. Sokak' }, true)).toBe('En hızlı · 182. Sokak üzerinden');
  expect(kartEtiketi({ anaYolOnerisi: true }, false)).toBe('Ana yol');
});

test('balon: ana yol önerisi yol adı yoksa "Ana yol" der', () => {
  expect(balonEtiketi({ anaYolOnerisi: true }, false, 2)).toBe('Ana yol');
  // Yol adı varsa kartla eşleşsin diye yine yol adı.
  expect(balonEtiketi({ via: 'Çark Caddesi', anaYolOnerisi: true }, false, 2)).toBe('Çark Caddesi');
});
