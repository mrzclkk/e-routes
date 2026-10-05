import { expect, test } from 'vitest';
import { ayniBolge, sinirlardanBolge } from '@/screens/home/haritaBolgesi';

const SINIRLAR = {
  northEast: { latitude: 41.09, longitude: 29.02 },
  southWest: { latitude: 41.07, longitude: 29.0 },
};

test('sinirlardanBolge: merkez sınırların ortası, açıklık aralarındaki fark', () => {
  const bolge = sinirlardanBolge(SINIRLAR);
  expect(bolge.latitude).toBeCloseTo(41.08, 6);
  expect(bolge.longitude).toBeCloseTo(29.01, 6);
  expect(bolge.latitudeDelta).toBeCloseTo(0.02, 6);
  expect(bolge.longitudeDelta).toBeCloseTo(0.02, 6);
});

test('ayniBolge: bölge yokken ya da çerçeve farklıyken false', () => {
  const sokak = sinirlardanBolge(SINIRLAR);
  // Açılış çerçevesi (Türkiye geneli) ile sokak seviyesi: eşitleme gerekir.
  const turkiye = { latitude: 39, longitude: 35, latitudeDelta: 12, longitudeDelta: 12 };
  expect(ayniBolge(null, sokak)).toBe(false);
  expect(ayniBolge(turkiye, sokak)).toBe(false);
});

test('ayniBolge: kayan nokta farkı kadar oynayan aynı çerçeve true (yeniden yazılmaz)', () => {
  const sokak = sinirlardanBolge(SINIRLAR);
  expect(ayniBolge({ ...sokak, latitude: sokak.latitude + 1e-7 }, sokak)).toBe(true);
});
