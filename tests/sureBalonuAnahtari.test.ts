import { expect, test } from 'vitest';
import { sureBalonuAnahtari } from '@/screens/home/map/sureBalonuAnahtari';

// Harita pini bitmap'i bir kez alınır; balonda görünen girdi anahtarda yoksa pin
// bayat kalır. Rota kimlikleri `route-${i}`: durak eklenince kimlik aynı, süre değişir.
test('aynı kimlikte süre değişince anahtar değişir (durak eklenince balon yenilenir)', () => {
  const once = sureBalonuAnahtari({ id: 'route-0', durationSeconds: 180 }, true, true);
  const sonra = sureBalonuAnahtari({ id: 'route-0', durationSeconds: 1200 }, true, true);
  expect(once).not.toBe(sonra);
});

test('"En hızlı" ile "Alternatif" etiketi değişince anahtar değişir', () => {
  const hizli = sureBalonuAnahtari({ id: 'route-0', durationSeconds: 300 }, false, true);
  const alternatif = sureBalonuAnahtari({ id: 'route-0', durationSeconds: 300 }, false, false);
  expect(hizli).not.toBe(alternatif);
});

test('seçili durumu değişince anahtar değişir', () => {
  const a = sureBalonuAnahtari({ id: 'route-1', durationSeconds: 300 }, false, false);
  const b = sureBalonuAnahtari({ id: 'route-1', durationSeconds: 300 }, true, false);
  expect(a).not.toBe(b);
});

test('hiçbir girdi değişmediyse anahtar sabit kalır (gereksiz yeniden kurulum yok)', () => {
  const a = sureBalonuAnahtari({ id: 'route-0', durationSeconds: 300 }, true, true);
  const b = sureBalonuAnahtari({ id: 'route-0', durationSeconds: 300 }, true, true);
  expect(a).toBe(b);
});
