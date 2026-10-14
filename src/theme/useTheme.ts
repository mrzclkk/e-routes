import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useThemeMode } from '@/store/themeMode';
import { colors, createType, darkColors, type Palette } from '@/theme';

type Type = ReturnType<typeof createType>;

/** Bir bileşenin o an kullanacağı temayı oluşturan her şey. */
export interface AppTheme {
  dark: boolean;
  colors: Palette;
  type: Type;
}

const ACIK: AppTheme = { dark: false, colors, type: createType(colors) };
const KOYU: AppTheme = { dark: true, colors: darkColors, type: createType(darkColors) };

/** Seçili temanın paleti + tipografisi. Tema değişince kullanan bileşenler yeniden çizilir. */
export function useTheme(): AppTheme {
  return useThemeMode((s) => s.mode) === 'dark' ? KOYU : ACIK;
}

/** Yalnız palet gerektiğinde (`useTheme().colors` kısayolu). */
export function useColors(): Palette {
  return useTheme().colors;
}

/**
 * Temaya bağlı stil kümesi. Modül düzeyindeki `StyleSheet.create` yerine:
 *
 *   const useStyles = makeStyles((c, t) => ({ kutu: { backgroundColor: c.surface }, baslik: t.title }));
 *   function Bilesen() { const styles = useStyles(); … }
 *
 * `fabrika` yalnız tema değişince yeniden çalışır (`useMemo`); `AppTheme`
 * nesneleri sabit olduğu için bağımlılık kararlı.
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(
  fabrika: (c: Palette, t: Type) => T,
): () => T {
  return function useStyles(): T {
    const tema = useTheme();
    return useMemo(() => StyleSheet.create(fabrika(tema.colors, tema.type)), [tema]);
  };
}
