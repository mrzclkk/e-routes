import { expect, test } from 'vitest';
import { yolEtiketleri } from '@/services/routeVia';
import fikstur from './fixtures/izmit-istanbul-rotalari.json';

type Adim = { name: string; ref?: string; distanceMeters: number };
const rota = (adimlar: Adim[]) => ({
  distanceMeters: adimlar.reduce((t, a) => t + a.distanceMeters, 0),
  steps: adimlar,
});

test('İzmit → Bakırköy (gerçek OSRM, 4 rota): etiketler benzersiz ve yol numarası taşır', () => {
  const etiketler = yolEtiketleri(fikstur.bakirkoy);
  expect(etiketler).toHaveLength(4);
  expect(new Set(etiketler).size).toBe(4);
  // Her rota için o rotanın gerçekten kullandığı yollar.
  expect(etiketler[0]).toContain('O-1'); // O-4 + O-1
  expect(etiketler[1]).toContain('O-2'); // O-4 + O-2 (Kuzey Marmara tarafı)
  expect(etiketler[2]).toBe('O-4 + D100'); // aynı yol iki rotada "D-100"/"D100" yazılıyor: tek yazılış
  expect(etiketler[3]).toBe('D100'); // D100 ağırlıklı rota
  for (const e of etiketler) expect(e).toBeTruthy();
});

test('İzmit → Taksim (gerçek OSRM, 3 rota): numaralı yollar, hepsi farklı', () => {
  const etiketler = yolEtiketleri(fikstur.taksim);
  expect(new Set(etiketler).size).toBe(3);
  expect(etiketler[0]).toBe('O-4 + O-1');
  expect(etiketler[1]).toContain('D100');
  expect(etiketler[2]).toContain('O-7');
});

test('"D-100" ile "D100" aynı yol sayılır, en çok kullanılan yazılış gösterilir', () => {
  const [etiket] = yolEtiketleri([
    rota([
      { name: '', ref: 'D100', distanceMeters: 40_000 },
      { name: 'D100 Karayolu', ref: 'D-100', distanceMeters: 5_000 },
    ]),
  ]);
  expect(etiket).toBe('D100');
});

test('tek rota: en çok yol alınan yol', () => {
  const [etiket] = yolEtiketleri([
    rota([
      { name: 'Esentepe Caddesi', distanceMeters: 1_200 },
      { name: 'Sivritepe Caddesi', distanceMeters: 800 },
    ]),
  ]);
  expect(etiket).toBe('Esentepe Caddesi');
});

test('numaralı yol, daha uzun ama numarasız sokaktan önce gelir', () => {
  const [etiket] = yolEtiketleri([
    rota([
      { name: 'Bağlıca Sokak', distanceMeters: 9_000 },
      { name: '', ref: 'D650', distanceMeters: 6_000 },
    ]),
  ]);
  expect(etiket).toBe('D650');
});

test('aynı temel yolu paylaşan iki rota, ayıran yolla ayrılır', () => {
  const etiketler = yolEtiketleri([
    rota([
      { name: '', ref: 'O-4', distanceMeters: 60_000 },
      { name: 'Avrasya Tüneli', distanceMeters: 6_000 },
    ]),
    rota([
      { name: '', ref: 'O-4', distanceMeters: 60_000 },
      { name: '', ref: 'D100', distanceMeters: 9_000 },
    ]),
  ]);
  expect(etiketler[0]).not.toBe(etiketler[1]);
  expect(etiketler[0]).toBe('O-4 + Avrasya Tüneli');
  expect(etiketler[1]).toBe('O-4 + D100');
});

test('çok kısa yollar (gürültü) etikete girmez', () => {
  const [etiket] = yolEtiketleri([
    rota([
      { name: '', ref: 'D100', distanceMeters: 50_000 },
      { name: 'Bir Kavşak', distanceMeters: 200 },
    ]),
  ]);
  expect(etiket).toBe('D100');
});

test('hiç yol adı yoksa etiket yok', () => {
  expect(yolEtiketleri([rota([{ name: '', distanceMeters: 5_000 }])])).toEqual([undefined]);
  expect(yolEtiketleri([])).toEqual([]);
});
