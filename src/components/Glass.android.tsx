import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import type GlassIOS from '@/components/Glass';
import { elevation, radius as radiusOlcegi } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

/**
 * Props iOS `GlassSurface`'ten — `import type` derlemede siliniyor, çalışma
 * anında iOS dosyasına bağımlılık yok; tip denetimi `Glass.tsx`'e göre, iki
 * dosyanın arayüzü ayrışamaz.
 */
type Props = ComponentProps<typeof GlassIOS>;

/**
 * Android yüzeyi (spec 2026-09-25, alt iş A — karar A1 · opak Material).
 *
 * iOS'ta yerel Liquid Glass / BlurView yedeği var; Android'de BlurView gerçek
 * blur yapmıyordu, saydam yıkamanın içinden harita yazıları okunuyordu (fark
 * listesi S12). Burada Google Haritalar Android deseni: opak beyaz zemin,
 * ince kenarlık, Material gölge. Gece sürüşünde (`koyu`) opak koyu zemin —
 * sürüş sayfasının büyük basamaktaki opak zeminiyle aynı renk.
 *
 * `strong` opak yüzeyde fark yaratmıyor, `interactive` Android'de karşılıksız;
 * ikisi de props uyumluluğu için kabul edilip yok sayılıyor.
 */
export default function GlassSurface({
  radius = radiusOlcegi.lg,
  strong,
  interactive,
  koyu: koyuIstek = false,
  style,
  children,
  ...rest
}: Props) {
  const styles = useStyles();
  // iOS `Glass.tsx` ile aynı: koyu tema (Tercihler) ya da gece/uydu (`koyu`) → koyu yüzey.
  // Koyu temada `surface` liste satırlarının rengi; çekmece de aynı renk olunca satır
  // kartları kayboluyordu. Koyu yüzey Apple'ın çekmece tonu, satırlar üstünde kart olur.
  const { dark } = useTheme();
  const koyu = koyuIstek || dark;
  return (
    <View {...rest} style={[styles.yuzey, koyu && styles.koyu, { borderRadius: radius }, style]}>
      {children}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  yuzey: {
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.line,
    overflow: 'hidden',
    ...elevation.floating,
  },
  koyu: { backgroundColor: c.groupedBackgroundDark, borderColor: c.glassDarkBorder },
}));
