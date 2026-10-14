import { type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import GlassSurface from '@/components/Glass';
import PressableScale from '@/components/PressableScale';
import { DOKUNMA_MIN, radius } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Props = {
  /** Verilmezse `navigation.goBack()`. Onay isteyen ekranlar (NavScreen) ya da
   *  aramadan çıkış (SearchField) kendi handler'ını geçer. */
  onPress?: () => void;
  style?: ViewStyle;
  /** Gece sürüşü: koyu cam + açık ikon (uygulama denetimi 2026-09-28, D3). */
  koyu?: boolean;
};

/**
 * Alt ekranların (StationDetail, VehicleForm, Register, NavScreen) ve odaklı
 * arama kutusunun geri tuşu. Ana ekranlarda (sekmeler, Login) yok.
 *
 * Görsel dil `MapControls`'un tuşuyla aynı — Liquid Glass pill. Konumlandırma
 * çağıranın işi; bileşen düz akış-içi bir buton, hiçbir şeyin üstüne binmez.
 */
export default function BackButton({ onPress, style, koyu = false }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const geri = onPress ?? (() => navigation.goBack());

  return (
    <GlassSurface radius={radius.pill} strong koyu={koyu} style={[styles.tus, style]}>
      <PressableScale
        feedback="icon"
        accessibilityRole="button"
        accessibilityLabel="Geri"
        onPress={geri}
        style={styles.hit}
      >
        <MaterialCommunityIcons
          name="chevron-left"
          size={24}
          color={koyu ? colors.onInk : colors.ink}
        />
      </PressableScale>
    </GlassSurface>
  );
}

const useStyles = makeStyles(() => ({
  // Kutu = dokunma alanı (Android 48dp, iOS 44pt). `hitSlop` burada işe yaramaz:
  // düğme cam yüzeyin içinde ve dokunma alanı üst öğenin sınırını aşamaz (denetim D8).
  tus: { width: DOKUNMA_MIN, height: DOKUNMA_MIN },
  hit: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
}));
