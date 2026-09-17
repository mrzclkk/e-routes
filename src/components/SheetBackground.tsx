import { StyleSheet, View } from 'react-native';
import type { BottomSheetBackgroundProps } from '@gorhom/bottom-sheet';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import GlassSurface from '@/components/Glass';
import { colors, sheet } from '@/theme';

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
export default function SheetBackground({ style, animatedIndex }: BottomSheetBackgroundProps) {
  const kutu = useAnimatedStyle(() => {
    const i = animatedIndex.get();
    const yan = interpolate(
      i,
      [0, 1, 2],
      [sheet.inset.collapsed, sheet.inset.medium, sheet.inset.large],
      Extrapolation.CLAMP,
    );
    return { left: yan, right: yan, bottom: yan };
  });
  const opak = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.get(), [1, 2], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View pointerEvents="none" style={[style, styles.tam]}>
      <Animated.View style={[styles.zemin, kutu]}>
        <GlassSurface radius={sheet.radius} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.opak, opak]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tam: { backgroundColor: 'transparent' },
  zemin: { position: 'absolute', top: 0 },
  opak: {
    backgroundColor: colors.groupedBackground,
    borderRadius: sheet.radius,
    borderCurve: 'continuous',
  },
});
