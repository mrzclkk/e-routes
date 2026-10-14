import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomSheetBackgroundProps } from '@gorhom/bottom-sheet';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import GlassSurface from '@/components/Glass';
import { sayfaAltBoslugu } from '@/components/sayfaAltBoslugu';
import { sheet } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

/**
 * Küçük basamakta kapsülün ekranın altından yüksekliği — Apple'da ev çubuğunun
 * hemen üstünde yüzüyor, Android'de gezinme çubuğunun tamamen üstünde (formül
 * ve gerekçe: `sayfaAltBoslugu`). `SheetContext` ve `NavScreen` kapsül
 * yüksekliğini buna göre kuruyor; hepsi aynı formülü buradan okur.
 */
export function collapsedBottomGap(bottomInset: number): number {
  return sayfaAltBoslugu(bottomInset, Platform.OS);
}

type SheetHareket = {
  animatedIndex: SharedValue<number>;
  animatedPosition: SharedValue<number>;
};

/**
 * `SheetBackground`'ın çizdiği camın GÖRÜNEN yüksekliği, basamağa göre
 * animasyonlu. İçerik kırpma kutusu (`MapSheet`, `NavScreen`) bunun türevi
 * olmalı — ayrı hesaplanırsa iki sayfa aynı formülü elle kopyalar, biri
 * güncellenmeyi unutursa (`NavScreen`de bir kez oldu: "Sürüş sayfasının
 * kapalı basamağı bozuktu", 2026-09-21) içerik zeminin altına kırpılmadan
 * taşar — Home'da "Son Arananlar" bölümünün taşması (2026-09-23) da aynı
 * kopyalanmış-formül deseninden. Tek kaynak burada; tüketen sayfalar
 * `useSheetIcerikYuksekligi` çağırır.
 */
export function useSheetZeminYuksekligi({
  animatedIndex,
  animatedPosition,
}: SheetHareket): SharedValue<number> {
  const altKucuk = collapsedBottomGap(useSafeAreaInsets().bottom);
  const { height: ekranYuksekligi } = useWindowDimensions();
  return useDerivedValue(() => {
    const i = animatedIndex.get();
    const alt = interpolate(
      i,
      [0, 1, 2],
      [altKucuk, sheet.inset.medium, sheet.inset.large],
      Extrapolation.CLAMP,
    );
    return Math.max(0, ekranYuksekligi - animatedPosition.get() - alt);
  });
}

/** İçerik kırpma kutusunun yüksekliği — zemin eksi tutamaç payı. */
export function useSheetIcerikYuksekligi(hareket: SheetHareket): SharedValue<number> {
  const zemin = useSheetZeminYuksekligi(hareket);
  return useDerivedValue(() => Math.max(0, zemin.get() - sheet.handleHeight));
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
  const styles = useStyles();
  const zeminYuksekligi = useSheetZeminYuksekligi({ animatedIndex, animatedPosition });
  const kutu = useAnimatedStyle(() => {
    const yan = interpolate(
      animatedIndex.get(),
      [0, 1, 2],
      [sheet.inset.collapsed, sheet.inset.medium, sheet.inset.large],
      Extrapolation.CLAMP,
    );
    // `bottom` değil `height`: gorhom'un kabı BÜYÜK basamak yüksekliğinde ve
    // aşağı kaydırılmış duruyor — kabın altı ekranın dışında. Görünen yükseklik
    // = ekran − sayfanın üst kenarı; alttaki yüzme payı ondan düşülüyor.
    return { left: yan, right: yan, height: zeminYuksekligi.get() };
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

const useStyles = makeStyles((c) => ({
  tam: { backgroundColor: 'transparent' },
  zemin: { position: 'absolute', top: 0 },
  opakKoyu: { backgroundColor: c.groupedBackgroundDark },
  opak: {
    backgroundColor: c.groupedBackground,
    borderRadius: sheet.radius,
    borderCurve: 'continuous',
  },
}));
