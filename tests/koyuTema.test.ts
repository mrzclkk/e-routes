import { beforeEach, describe, expect, it, vi } from 'vitest';
import { colors, createType, darkColors } from '@/theme';
import { karanlikHaritaStili, karanlikHaritaZemini } from '@/theme/mapStyle';
import { useThemeMode } from '@/store/themeMode';

// react-native kaynağı Vitest'te ayrıştırılamıyor (tests/theme.test.ts ile aynı yol).
vi.mock('react-native', () => ({
  Platform: { OS: 'ios', select: (o: Record<string, unknown>) => ('ios' in o ? o.ios : o.default) },
  StyleSheet: { create: <T>(s: T) => s },
}));

const bellekDepo = vi.hoisted(() => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: vi.fn((k: string) => Promise.resolve(map.get(k) ?? null)),
    setItem: vi.fn((k: string, v: string) => {
      map.set(k, v);
      return Promise.resolve();
    }),
    removeItem: vi.fn((k: string) => {
      map.delete(k);
      return Promise.resolve();
    }),
  };
});
vi.mock('@react-native-async-storage/async-storage', () => ({ default: bellekDepo }));

/** WCAG göreli parlaklık (düz #RRGGBB). */
function parlaklik(hex: string): number {
  const k = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = k.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function kontrast(a: string, b: string): number {
  const [x, y] = [parlaklik(a), parlaklik(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe('koyu palet', () => {
  it('açık palettekiyle AYNI anahtar kümesine sahip', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(colors).sort());
  });

  it('ana metin zemin ve kart üstünde AA (≥ 4.5) okunur', () => {
    expect(kontrast(darkColors.ink, darkColors.paper)).toBeGreaterThanOrEqual(4.5);
    expect(kontrast(darkColors.ink, darkColors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(kontrast(darkColors.inkSoft, darkColors.paper)).toBeGreaterThanOrEqual(4.5);
  });

  it('marka yeşili koyu zeminde okunur; DC/AC anlamları korunur', () => {
    expect(kontrast(darkColors.brand, darkColors.paper)).toBeGreaterThanOrEqual(4.5);
    expect(kontrast(darkColors.dc, darkColors.surface)).toBeGreaterThanOrEqual(3);
    expect(kontrast(darkColors.ac, darkColors.surface)).toBeGreaterThanOrEqual(3);
  });

  it('inkSurface üstündeki onInk metni okunur (manevra bandı)', () => {
    expect(kontrast(darkColors.onInk, darkColors.inkSurface)).toBeGreaterThanOrEqual(7);
    expect(kontrast(colors.onInk, colors.inkSurface)).toBeGreaterThanOrEqual(7);
  });
});

describe('koyu palet — Apple Haritalar düzeni', () => {
  it('satır kartı çekmeceden ayırt edilir (kart çekmeceden açık)', () => {
    // Android'de çekmece ile satır aynı renk olunca kartlar kayboluyordu.
    expect(parlaklik(darkColors.surface)).toBeGreaterThan(parlaklik(darkColors.groupedBackground));
    expect(kontrast(darkColors.surface, darkColors.groupedBackground)).toBeGreaterThanOrEqual(1.2);
  });

  it('ikincil metin kart üstünde de AA okunur', () => {
    expect(kontrast(darkColors.inkSoft, darkColors.surface)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('koyu harita stili', () => {
  const renk = (featureType: string | undefined, elementType: string) =>
    karanlikHaritaStili.find((k) => k.featureType === featureType && k.elementType === elementType)
      ?.stylers[0] as { color?: string } | undefined;

  it('ton merdiveni korunur: su < arazi < yol < ana yol < otoyol', () => {
    const merdiven = [
      renk('water', 'geometry'),
      renk('landscape', 'geometry'),
      renk('road', 'geometry.fill'),
      renk('road.arterial', 'geometry.fill'),
      renk('road.highway', 'geometry.fill'),
    ].map((k) => parlaklik(k?.color ?? ''));
    for (let i = 1; i < merdiven.length; i++) expect(merdiven[i]).toBeGreaterThan(merdiven[i - 1]);
  });

  it('perde harita zemininin rengini boyar (ton sıçraması yok)', () => {
    expect(renk('landscape', 'geometry')?.color).toBe(karanlikHaritaZemini);
    expect(renk(undefined, 'geometry')?.color).toBe(karanlikHaritaZemini);
  });

  it('yol etiketleri koyu zeminde okunur', () => {
    const etiket = renk('road', 'labels.text.fill')?.color ?? '';
    expect(kontrast(etiket, karanlikHaritaZemini)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('createType', () => {
  it('metin rengini verilen paletten alır', () => {
    expect(createType(darkColors).body.color).toBe(darkColors.ink);
    expect(createType(colors).body.color).toBe(colors.ink);
    expect(createType(darkColors).bodySoft.color).toBe(darkColors.inkSoft);
  });
});

describe('themeMode deposu', () => {
  beforeEach(() => {
    bellekDepo.map.clear();
    useThemeMode.setState({ mode: 'light' });
  });

  it('varsayılan AÇIK (sistem temasını izlemez)', () => {
    expect(useThemeMode.getState().mode).toBe('light');
  });

  it('seçim cihazda kalıcı', async () => {
    useThemeMode.getState().setMode('dark');
    await vi.waitFor(() => {
      const ham = bellekDepo.map.get('theme-mode:v1');
      expect(ham && JSON.parse(ham).state.mode).toBe('dark');
    });
  });
});

describe('themeMode hidrasyonu', () => {
  it('kayıtlı koyu tercih okunur ve hidrasyon tamamlandı olarak işaretlenir', async () => {
    bellekDepo.map.set('theme-mode:v1', JSON.stringify({ state: { mode: 'dark' }, version: 0 }));
    await useThemeMode.persist.rehydrate();
    expect(useThemeMode.persist.hasHydrated()).toBe(true);
    expect(useThemeMode.getState().mode).toBe('dark');
  });
});
