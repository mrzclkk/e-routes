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
    for (const ad of [
      'display',
      'title',
      'subtitle',
      'largeTitle',
      'title2',
      'sheetTitle',
      'sectionTitle',
    ] as const) {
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
    expect(type.sheetTitle.letterSpacing).toBe(-0.4);
    expect(type.sectionTitle.letterSpacing).toBe(-0.2);
  });

  it('panel başlığı 28/34 yarı kalın, bölüm başlığı 20/25 yarı kalın', async () => {
    const { type } = await temaYukle('ios');
    expect(type.sheetTitle).toMatchObject({ fontSize: 28, lineHeight: 34, fontWeight: '600' });
    expect(type.sectionTitle).toMatchObject({ fontSize: 20, lineHeight: 25, fontWeight: '600' });
    expect(type.title2.fontWeight).toBe('600');
  });

  it("Android'de yarı kalın başlıklar 700: 500/600 normal çiziliyor (ölçüldü 2026-10-01)", async () => {
    const { type } = await temaYukle('android');
    for (const ad of ['sheetTitle', 'sectionTitle', 'title2'] as const) {
      expect(type[ad].fontWeight, ad).toBe('700');
    }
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
