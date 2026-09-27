import { expect, test } from 'vitest';
import { konumBekleniyorMu } from '@/screens/home/konumDurumu';

const SERDIVAN = { latitude: 40.7594, longitude: 30.3444 };

// N16 araştırması: izin var ama konum henüz gelmemişken "Yakındaki
// İstasyonlar" hiç çizilmiyor, ekranda neyin beklendiği yazmıyordu.
test('izin var, konum yok → bekleniyor', () => {
  expect(konumBekleniyorMu({ status: 'granted', coords: null })).toBe(true);
});

test('konum geldiyse (son bilinen dahil) beklenmiyor', () => {
  expect(konumBekleniyorMu({ status: 'granted', coords: SERDIVAN })).toBe(false);
});

// İzin durumu okunurken (ilk <1 sn) satır yanıp sönmesin; izin yoksa
// "Konum izni gerekli" bölümü zaten açık.
test('izin okunuyorken ya da izin yokken beklenmiyor', () => {
  expect(konumBekleniyorMu({ status: 'checking', coords: null })).toBe(false);
  expect(konumBekleniyorMu({ status: 'denied', coords: null })).toBe(false);
});
