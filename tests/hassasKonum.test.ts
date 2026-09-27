import { beforeEach, expect, test, vi } from 'vitest';
import { Alert, Linking } from 'react-native';
import { hassasKonumIste, yaklasikKonumMu } from '@/screens/home/hassasKonum';

const platform = vi.hoisted(() => ({ OS: 'ios' as 'ios' | 'android' }));
vi.mock('react-native', () => ({
  Platform: platform,
  Alert: { alert: vi.fn() },
  Linking: { openSettings: vi.fn() },
}));

beforeEach(() => {
  platform.OS = 'ios';
});

/** Son `Alert.alert` çağrısının düğmesi. */
function dugme(metin: string) {
  const dugmeler = vi.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];
  return dugmeler.find((d) => d.text === metin);
}

test('yaklaşık konum yalnız izin verilmiş ve hassas değilken', () => {
  expect(yaklasikKonumMu({ status: 'granted', precise: false })).toBe(true);
  expect(yaklasikKonumMu({ status: 'granted', precise: true })).toBe(false);
  // İzin yokken "Konum izni gerekli" bölümü zaten açık; ikinci uyarı yok.
  expect(yaklasikKonumMu({ status: 'denied', precise: false })).toBe(false);
  expect(yaklasikKonumMu({ status: 'checking', precise: true })).toBe(false);
});

test('hassasa yükseltilirse uyarı açılmaz, true döner', async () => {
  const requestPrecise = vi.fn().mockResolvedValue(true);

  expect(await hassasKonumIste({ requestPrecise })).toBe(true);
  expect(Alert.alert).not.toHaveBeenCalled();
});

test('hâlâ yaklaşıksa Ayarlar yolunu anlatan uyarı açılır, false döner', async () => {
  const requestPrecise = vi.fn().mockResolvedValue(false);

  expect(await hassasKonumIste({ requestPrecise })).toBe(false);
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(dugme('Vazgeç')?.style).toBe('cancel');

  dugme('Ayarları aç')?.onPress?.();
  expect(Linking.openSettings).toHaveBeenCalledTimes(1);
});

// Anahtar adı sistemin Türkçe metniyle birebir olmalı: kullanıcı ekranda onu arıyor.
test('Ayarlar yolu platforma göre: iOS "Tam Konum"', async () => {
  await hassasKonumIste({ requestPrecise: vi.fn().mockResolvedValue(false) });
  expect(vi.mocked(Alert.alert).mock.calls[0][1]).toContain('Konum → “Tam Konum”');
});

test('Ayarlar yolu platforma göre: Android "Tam konumu kullan"', async () => {
  platform.OS = 'android';
  await hassasKonumIste({ requestPrecise: vi.fn().mockResolvedValue(false) });
  const mesaj = vi.mocked(Alert.alert).mock.calls[0][1];
  expect(mesaj).toContain('İzinler → Konum');
  expect(mesaj).toContain('“Tam konumu kullan”');
});
