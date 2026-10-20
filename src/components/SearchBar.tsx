import type { Ref } from 'react';
import { TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Icon from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { dokunmaPayi, elevation, HIT_SLOP_MIN, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Props = {
  value: string;
  onChangeText: (next: string) => void;
  placeholder: string;
  /** Ekran okuyucu adı — görünür etiket yok. */
  accessibilityLabel: string;
  onFocus?: () => void;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  /** Büyük basamakta Apple deseni: beyaz zemin + hafif gölge. Değilse tonlu dolgu. */
  elevated?: boolean;
  /** Yalnız dokunma yüzeyi olarak (küçük basamak kapsülü): yazılamaz, `onFocus` dokunuşta. */
  readOnly?: boolean;
  inputRef?: Ref<TextInput>;
  style?: StyleProp<ViewStyle>;
};

/**
 * Apple Haritalar arama kutusu (V2): büyüteç, metin, yazı varsa temizle.
 * v1 `SearchField`'ın yerini alır; cam değil — kapsülün camı `MapSheet`'in
 * zemininden geliyor.
 */
export default function SearchBar({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  onFocus,
  onSubmitEditing,
  autoFocus,
  elevated = false,
  readOnly = false,
  inputRef,
  style,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const kutu = [styles.kutu, elevated ? styles.yukseltilmis : styles.dolgu, style];

  if (readOnly) {
    return (
      <PressableScale
        feedback="row"
        haptic={false}
        accessibilityRole="search"
        accessibilityLabel={accessibilityLabel}
        onPress={onFocus}
        style={kutu}
      >
        <Icon name="search" size={17} color={colors.inkSoft} />
        <View style={styles.sahteGirdi}>
          <TextInput
            editable={false}
            pointerEvents="none"
            value={value}
            placeholder={placeholder}
            placeholderTextColor={colors.inkSoft}
            style={styles.girdi}
          />
        </View>
      </PressableScale>
    );
  }

  return (
    <View style={kutu}>
      <Icon name="search" size={17} color={colors.inkSoft} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={colors.inkSoft}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        returnKeyType="search"
        clearButtonMode="never"
        style={styles.girdi}
      />
      {value.length > 0 ? (
        <PressableScale
          feedback="icon"
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel="Aramayı temizle"
          onPress={() => onChangeText('')}
          hitSlop={dokunmaPayi(17)}
        >
          <Icon name="clear" size={17} color={colors.inkMuted} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  dolgu: { backgroundColor: c.fill },
  yukseltilmis: { backgroundColor: c.surface, ...elevation.resting },
  sahteGirdi: { flex: 1 },
  /**
   * `lineHeight` BİLEREK yok: iOS'ta tek satırlık `TextInput`'e satır yüksekliği
   * verilince yazı aşağı kayıp ikonla hizasız duruyor (v1 kullanıcı geri
   * bildirimi, kararlar.md). Dikey ortalamayı kabın `alignItems` yapıyor.
   */
  girdi: {
    flex: 1,
    fontFamily: t.body.fontFamily,
    fontSize: t.body.fontSize,
    color: t.body.color,
    paddingVertical: spacing.sm,
  },
}));
