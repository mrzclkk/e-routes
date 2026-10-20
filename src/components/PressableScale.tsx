import {
  Platform,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { rippleKirpmasi } from '@/components/rippleKirpma';
import { motion } from '@/theme';
import { useColors } from '@/theme/useTheme';

export type PressFeedback = 'row' | 'tile' | 'icon' | 'toggle' | 'critical' | 'none';

type Titresim = 'yok' | 'secim' | 'hafif' | 'orta';

/** Spec K8 tablosu — basınca ölçek/opaklık ve dokunuşta titreşim türü. */
const AYAR: Record<PressFeedback, { olcek: number; opaklik: number; titresim: Titresim }> = {
  row: { olcek: 0.98, opaklik: 0.9, titresim: 'yok' },
  tile: { olcek: 0.96, opaklik: 0.9, titresim: 'hafif' },
  icon: { olcek: 0.9, opaklik: 0.85, titresim: 'secim' },
  toggle: { olcek: 0.94, opaklik: 1, titresim: 'secim' },
  critical: { olcek: 0.96, opaklik: 0.9, titresim: 'orta' },
  none: { olcek: 1, opaklik: 1, titresim: 'yok' },
};

function titret(tur: Titresim) {
  // Titreşim motoru olmayan cihaz/simülatörde sessizce hiçbir şey olmuyor;
  // söz reddedilirse (nadiren) dokunuşu bozmasın diye yutuyoruz.
  if (tur === 'secim') Haptics.selectionAsync().catch(() => undefined);
  else if (tur === 'hafif')
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  else if (tur === 'orta')
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
}

/**
 * Android (spec 2026-09-25, alt iş A): Material dokunma dalgası; ölçek ve
 * solma yok. Animasyon hedefleri 1'e sabitleniyor ki çağıranın statik
 * opaklığı (pasif düğmenin %45'i) aşağıdaki çarpanla aynen korunsun.
 * Titreşim tablosu iki platformda ortak.
 */
const ANDROID = Platform.OS === 'android';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  /** Basma tepkisinin türü (spec K8). Varsayılan `'tile'`. */
  feedback?: PressFeedback;
  /** `false`: bu öğede titreşim yok (ör. art arda dokunulan liste satırı). */
  haptic?: boolean;
  /** Statik stil — v1'deki `({ pressed }) => …` stil fonksiyonu YOK, basılı görünüm ölçek/opaklık. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Uygulamada dokunulabilen HER öğenin tabanı (V2, spec K8): basınca yaylı
 * küçülme + solma, dokunuşta dokunsal geri bildirim. "Hareketi azalt" açıksa
 * yalnız solma. B9'dan sonra `react-native`'den `Pressable` import'u ESLint
 * ile yasak — bu dosya tek istisna.
 *
 * Shared value'da `.get()/.set()`: React Compiler lint'i `.value` atamasını
 * hook dönüşünü değiştirmek sayıp işaretliyor (kararlar.md, V2 tuzakları).
 */
export default function PressableScale({
  feedback = 'tile',
  haptic = true,
  style,
  onPressIn,
  onPressOut,
  onPress,
  children,
  ...rest
}: PressableScaleProps) {
  const ayar = AYAR[feedback];
  const palet = useColors();
  const RIPPLE = { color: palet.ripple, foreground: true } as const;
  const olcek = ANDROID ? 1 : ayar.olcek;
  const opaklik = ANDROID ? 1 : ayar.opaklik;
  const { titresim } = ayar;
  const azHareket = useReducedMotion();
  const basili = useSharedValue(0);
  // Çağıranın statik opaklığı (ör. Button'ın pasif hâli 0.45) çarpan olarak
  // korunur: `[style, animasyon]`da sonraki kazandığı için animasyonun
  // `opacity: 1`'i onu eziyor, devre dışı butonlar etkin görünüyordu.
  const duzStil = StyleSheet.flatten(style);
  const statikOpaklik = duzStil?.opacity;
  const tabanOpaklik = typeof statikOpaklik === 'number' ? statikOpaklik : 1;
  // Android ripple'ı düğmenin yuvarlak köşesine kırpılsın (bkz. `rippleKirpma`).
  const kirp = rippleKirpmasi(duzStil, ANDROID);

  const animasyon = useAnimatedStyle(() => {
    const t = basili.get();
    return {
      opacity: tabanOpaklik * (1 - (1 - opaklik) * t),
      transform: [{ scale: azHareket ? 1 : 1 - (1 - olcek) * t }],
    };
  });

  return (
    <AnimatedPressable
      {...rest}
      android_ripple={rest.android_ripple ?? (ANDROID && feedback !== 'none' ? RIPPLE : undefined)}
      style={[style, kirp, animasyon]}
      onPressIn={(e: GestureResponderEvent) => {
        basili.set(withSpring(1, motion.pressSpring));
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        basili.set(withSpring(0, motion.pressSpring));
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (haptic) titret(titresim);
        onPress?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}
