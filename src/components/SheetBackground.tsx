import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomSheetBackgroundProps } from '@gorhom/bottom-sheet';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import GlassSurface from '@/components/Glass';
import { colors, sheet, spacing } from '@/theme';

/**
 * Küçük basamakta kapsülün ekranın altından yüksekliği — Apple'da ev çubuğunun
 * hemen üstünde yüzüyor. `SheetContext` kapsül yüksekliğini buna göre kuruyor;
 * iki yer aynı formülü buradan okur.
 */
export function collapsedBottomGap(bottomInset: number): number {
  return Math.max(bottomInset - 6, spacing.md);
}

/**
 * `MapSheet` ve sürüş sayfasının zemini (V2, spec K5): küçük/orta basamakta
 * kenarlardan içeride yüzen cam, büyük basamakta kenardan kenara opak zemin.
 * Geçiş `animatedIndex` ile sürekli — sürükleme anında da.
 *
 * Sayfanın kendisi kenardan kenara; "yüzme" yalnız bu zeminin boşluklarıyla
 * çiziliyor. İçerik sabit iç boşlukta kalıyor — animasyonlu `padding` her
 * karede yerleşim hesaplatırdı, yalnız bu tek mutlak kutu yeniden yerleşiyor.
 *
 * Opak katman camın ÜSTÜNDE soluyor, cam hiçbir zaman gizlenmiyor: `GlassView`
 * opaklığı 0 olursa cam bir daha çizilmiyor (expo-glass-effect bilinen sorunu).
 */
export default function SheetBackground({
  style,
  animatedIndex,
  animatedPosition,
  koyu = false,
}: BottomSheetBackgroundProps & { koyu?: boolean }) {
  const altKucuk = collapsedBottomGap(useSafeAreaInsets().bottom);
  const { height: ekranYuksekligi } = useWindowDimensions();
  const kutu = useAnimatedStyle(() => {
    const i = animatedIndex.get();
    const yan = interpolate(
      i,
      [0, 1, 2],
      [sheet.inset.collapsed, sheet.inset.medium, sheet.inset.large],
      Extrapolation.CLAMP,
    );
    const alt = interpolate(
      i,
      [0, 1, 2],
      [altKucuk, sheet.inset.medium, sheet.inset.large],
      Extrapolation.CLAMP,
    );
    // `bottom` değil `height`: gorhom'un kabı BÜYÜK basamak yüksekliğinde ve
    // aşağı kaydırılmış duruyor — kabın altı ekranın dışında. Görünen yükseklik
    // = ekran − sayfanın üst kenarı; alttaki yüzme payı ondan düşülüyor.
    return {
      left: yan,
      right: yan,
      height: Math.max(0, ekranYuksekligi - animatedPosition.get() - alt),
    };
  });
  const opak = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.get(), [1, 2], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View pointerEvents="none" style={[style, styles.tam]}>
      <Animated.View style={[styles.zemin, kutu]}>
        <GlassSurface koyu={koyu} radius={sheet.radius} style={StyleSheet.absoluteFill} />
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.opak, koyu && styles.opakKoyu, opak]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tam: { backgroundColor: 'transparent' },
  zemin: { position: 'absolute', top: 0 },
  opakKoyu: { backgroundColor: colors.groupedBackgroundDark },
  opak: {
    backgroundColor: colors.groupedBackground,
    borderRadius: sheet.radius,
    borderCurve: 'continuous',
  },
});
