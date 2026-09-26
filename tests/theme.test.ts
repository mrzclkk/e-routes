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
