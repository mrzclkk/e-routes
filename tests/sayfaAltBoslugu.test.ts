import { expect, test, vi } from 'vitest';
import { sayfaAltBoslugu } from '@/components/sayfaAltBoslugu';

// `@/theme` yüklenirken `Platform.select` çağrılıyor; fonksiyonun kendisi
// işletim sistemini parametre olarak alıyor.
vi.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
    select: (secenekler: Record<string, unknown>) => secenekler.ios ?? secenekler.default,
  },
}));

// iOS: kapsül ev çubuğunun hemen üstünde yüzüyor (Apple Haritalar) — değişmedi.
test('iOS: ev çubuğunun 6pt içine iner, en az 12', () => {
  expect(sayfaAltBoslugu(34, 'ios')).toBe(28);
  expect(sayfaAltBoslugu(0, 'ios')).toBe(12);
});

// Android fark listesi S3: 3 tuşlu gezinmede çubuk 48dp ve opak; iOS formülü
// (inset − 6) kartı çubuğun 6dp içine sokuyor, "Bitir" düğmesinin altı ve
// kartın köşeleri kesiliyordu.
test('Android 3 tuşlu gezinme: kart çubuğun üstünde, arada boşluk', () => {
  expect(sayfaAltBoslugu(48, 'android')).toBe(56);
});

test('Android hareketli gezinme: kart jest alanının üstünde', () => {
  expect(sayfaAltBoslugu(24, 'android')).toBe(32);
});

test('Android: inset yoksa (eski sürüm, kenardan kenara değil) en az 12', () => {
  expect(sayfaAltBoslugu(0, 'android')).toBe(12);
});
