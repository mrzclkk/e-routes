import { expect, test } from 'vitest';
import { onizlemeBolumleri, ROTA_UZERINDE_M } from '@/screens/home/map/onizlemeBolumleri';
import type { Coords, Route } from '@/types';

// 40. enlemde batı→doğu düz rota (~85 km), Avcılar → İzmit gibi tek yön.
const rota: Route = {
  id: 'route-0',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.5 },
    { latitude: 40, longitude: 31.0 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 85000,
  durationSeconds: 3600,
  steps: [],
};

/** Rotanın kuzeyinde `metre` kadar yanda nokta. */
const yanda = (boylam: number, metre: number): Coords => ({
  latitude: 40 + metre / 111_000,
  longitude: boylam,
});

test('konum yok → bölüm yok (tamamı yeşil)', () => {
  expect(onizlemeBolumleri(rota, null, true)).toBeNull();
});

test('konum rotanın başında → geçilen yok denecek kadar, kalan neredeyse tüm rota', () => {
  const b = onizlemeBolumleri(rota, { latitude: 40, longitude: 30.0001 }, true);
  expect(b).not.toBeNull();
  expect(b?.kalan.length).toBeGreaterThanOrEqual(rota.points.length - 1);
});

test('konum rotanın üstünde ve ortada → iki parça: geçilen + kalan', () => {
  const b = onizlemeBolumleri(rota, yanda(30.5, 20), true);
  expect(b).not.toBeNull();
  expect(b!.gecilen.length).toBeGreaterThanOrEqual(2);
  expect(b!.kalan.length).toBeGreaterThanOrEqual(2);
});

test('konum rotadan UZAKTA (başka şehir) → bölüm yok, rota tamamen yeşil kalır', () => {
  // Rotanın sonuna yakın boylamda ama 50 km kuzeyde: eskiden "tamamı geçilmiş" sayılırdı.
  expect(onizlemeBolumleri(rota, yanda(30.99, 50_000), true)).toBeNull();
  expect(onizlemeBolumleri(rota, yanda(30.5, ROTA_UZERINDE_M + 200), true)).toBeNull();
});

test('eşiğin hemen içinde (GPS payı) hâlâ rotanın üstünde sayılır', () => {
  expect(onizlemeBolumleri(rota, yanda(30.5, ROTA_UZERINDE_M - 20), true)).not.toBeNull();
});

test('başlangıç elle seçilmişse (Konumunuz değil) konum rotanın üstünde olsa bile bölüm yok', () => {
  // Konum rotanın SONUNDA: eskiden rotanın tamamı "geçilmiş" (gri) çiziliyordu.
  expect(onizlemeBolumleri(rota, { latitude: 40, longitude: 30.9999 }, false)).toBeNull();
  expect(onizlemeBolumleri(rota, yanda(30.5, 20), false)).toBeNull();
});
