import { View } from 'react-native';
import PressableScale from '@/components/PressableScale';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { HIT_SLOP_MIN, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Props = {
  /** Gösterilecek puan (0–5). Ortalamada ondalıklı olabilir. */
  value: number;
  /** Verilirse yıldızlar dokunulabilir olur ve puan girişi yapılır. */
  onChange?: (score: number) => void;
  size?: number;
  disabled?: boolean;
  /** Ekran okuyucuya okunacak ad — girişte gerekli. */
  accessibilityLabel?: string;
};

const YILDIZLAR = [1, 2, 3, 4, 5];

/**
 * Yıldız gösterimi ve girişi.
 *
 * `onChange` verilmezse salt okunur: ortalama puanı gösterirken yarım
 * yıldız da çiziliyor (4,3 → dört dolu, biri yarım). Giriş modunda yarım
 * yıldız yok; kullanıcı tam sayı veriyor.
 *
 * Renk olarak turuncuyu KULLANMIYORUZ: bu uygulamada turuncu "DC / yüksek
 * gerilim" demek (bkz. kararlar.md, Faz 1). Yıldızlar mürekkep rengi.
 */
export default function StarRating({
  value,
  onChange,
  size = 20,
  disabled = false,
  accessibilityLabel,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const girisModu = Boolean(onChange);

  return (
    <View
      accessibilityRole={girisModu ? 'adjustable' : 'image'}
      accessibilityLabel={accessibilityLabel ?? `${value.toFixed(1)} / 5 puan`}
      accessibilityValue={girisModu ? { min: 1, max: 5, now: Math.round(value) } : undefined}
      style={styles.satir}
    >
      {YILDIZLAR.map((yildiz) => {
        const dolu = value >= yildiz - 0.25;
        const yarim = !dolu && value >= yildiz - 0.75;
        const ikon = dolu ? 'star' : yarim ? 'star-half-full' : 'star-outline';

        if (!girisModu) {
          return (
            <MaterialCommunityIcons
              key={yildiz}
              name={ikon}
              size={size}
              color={dolu || yarim ? colors.brand : colors.inkMuted}
            />
          );
        }

        return (
          <PressableScale
            key={yildiz}
            feedback="icon"
            accessibilityRole="button"
            accessibilityLabel={`${yildiz} yıldız`}
            disabled={disabled}
            onPress={() => onChange?.(yildiz)}
            hitSlop={6}
            style={styles.dokunma}
          >
            <MaterialCommunityIcons
              name={value >= yildiz ? 'star' : 'star-outline'}
              size={size}
              color={value >= yildiz ? colors.brand : colors.inkMuted}
            />
          </PressableScale>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  satir: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dokunma: { minWidth: HIT_SLOP_MIN / 2, alignItems: 'center', justifyContent: 'center' },
}));
