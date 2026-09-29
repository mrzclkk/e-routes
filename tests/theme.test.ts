import { afterEach, describe, expect, it, vi } from 'vitest';

// react-native kaynağı Vitest'te ayrıştırılamıyor (tests/externalMaps.test.ts
// ile aynı yol): Platform'u her testte istenen işletim sistemiyle taklit edip
// temayı taze yüklüyoruz.
async function temaYukle(os: 'ios' | 'android') {
  vi.resetModules();
  vi.doMock('react-native', () => ({
    Platform: {
      OS: os,
      select: (secenekler: Record<string, unknown>) =>
        os in secenekler ? secenekler[os] : secenekler.default,
    },
  }));
  return import('@/theme');
}

afterEach(() => {
  vi.doUnmock('react-native');
});

describe('tema — Android tasarım dili (spec 2026-09-25)', () => {
  it("Android'de başlıkların harf aralığı 0", async () => {
    const { type } = await temaYukle('android');
    for (const ad of ['display', 'title', 'subtitle', 'largeTitle', 'title2'] as const) {
      expect(type[ad].letterSpacing, ad).toBe(0);
    }
  });

  it("iOS'ta harf aralıkları aynen korunur", async () => {
    const { type } = await temaYukle('ios');
    expect(type.display.letterSpacing).toBe(-0.4);
    expect(type.title.letterSpacing).toBe(-0.3);
    expect(type.subtitle.letterSpacing).toBe(-0.2);
    expect(type.largeTitle.letterSpacing).toBe(-0.4);
    expect(type.title2.letterSpacing).toBe(-0.26);
  });

  it('ripple rengi tanımlı', async () => {
    const { colors } = await temaYukle('android');
    expect(colors.ripple).toBe('rgba(13, 34, 51, 0.12)');
  });
});

// Android denetimi D8: dokunma alanı Material'da 48dp, iOS'ta 44pt. `HIT_SLOP_MIN`
// yerleşim ölçüsü olarak da kullanılıyor (Button, MapControlStack…), o yüzden
// sabit kalır; yalnız `hitSlop` hesabı platforma göre.
describe('tema — dokunma alanı alt sınırı', () => {
  it("Android'de 48, iOS'ta 44", async () => {
    expect((await temaYukle('android')).DOKUNMA_MIN).toBe(48);
    expect((await temaYukle('ios')).DOKUNMA_MIN).toBe(44);
  });

  it('yerleşim ölçüsü HIT_SLOP_MIN platformdan bağımsız 44 kalır', async () => {
    expect((await temaYukle('android')).HIT_SLOP_MIN).toBe(44);
  });

  it('dokunmaPayi: küçük öğeyi alt sınıra tamamlayan kenar başına pay', async () => {
    const android = await temaYukle('android');
    expect(android.dokunmaPayi(36)).toBe(6); // 36 + 2×6 = 48
    expect(android.dokunmaPayi(35)).toBe(6.5);
    const ios = await temaYukle('ios');
    expect(ios.dokunmaPayi(36)).toBe(4); // 36 + 2×4 = 44
  });

  it('dokunmaPayi: yeterince büyük öğeye pay vermez (negatif değil)', async () => {
    const { dokunmaPayi } = await temaYukle('android');
    expect(dokunmaPayi(48)).toBe(0);
    expect(dokunmaPayi(60)).toBe(0);
  });
});
