import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PressableScale from '@/components/PressableScale';
import { dokunmaPayi, HIT_SLOP_MIN, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Props = {
  value: string;
  onChangeText: (next: string) => void;
  placeholder: string;
  /** Ekran okuyucuya okunacak ad — görünür etiket olmadığı için gerekli. */
  accessibilityLabel: string;
  /**
   * Kutunun içindeki ✕'e basınca çağrılır (klavye kapanır + metin temizlenir +
   * bu). RouteScreen bunu "arama modundan" DestinationBar'a dönmek için
   * kullanıyor; verilmezse yalnız kapat/temizle yeter (MapScreen vb.).
   */
  onCancel?: () => void;
  /** Bileşen mount olunca odağı al (tam ekran editörde klavye hemen açılsın). */
  autoFocus?: boolean;
  /** Odağa gelince mevcut metni seç — tek tuşla üzerine yazılsın. */
  selectTextOnFocus?: boolean;
  /** Kutuya odaklanınca (dokununca) — ekran tam ekran arama moduna geçebilsin. */
  onFocus?: () => void;
};

/**
 * Arama kutusu — sayfa içinde düz gri dolgu (`SearchBar`'ın `dolgu` varyantıyla
 * aynı; il seçicideki gölgeli beyaz kutu diğer arama kutularından ayrışıyordu,
 * denetim D13).
 *
 * `Input` bileşenini kullanmıyoruz çünkü o etiketi HER ZAMAN gösteriyor;
 * form alanında doğru olan bu davranış arama kutusunda bir satır boşa
 * harcıyor. Buradaki karşılığı `accessibilityLabel` — görünmüyor ama ekran
 * okuyucu için etiket yine var.
 *
 * Kutuya dokunulur dokunulmaz sağda bir ✕ beliriyor (yazmaya başlamadan da):
 * kutuya girip vazgeçen kullanıcı tek dokunuşla klavye + sonuç katmanından
 * çıkabilsin diye. ✕ hem metni temizler hem odağı bırakır.
 */
export default function SearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  onCancel,
  autoFocus,
  selectTextOnFocus,
  onFocus,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const inputRef = useRef<TextInput>(null);
  const [odakli, setOdakli] = useState(false);

  const cik = () => {
    inputRef.current?.blur();
    onChangeText('');
    onCancel?.();
  };

  return (
    <View style={styles.kutu}>
      <MaterialCommunityIcons name="magnify" size={20} color={colors.inkMuted} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => {
          setOdakli(true);
          onFocus?.();
        }}
        onBlur={() => setOdakli(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.inkMuted}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        selectTextOnFocus={selectTextOnFocus}
        returnKeyType="search"
        clearButtonMode="never"
        style={styles.girdi}
      />
      {odakli || value.length > 0 ? (
        <PressableScale
          feedback="icon"
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel="Aramadan çık"
          onPress={cik}
          hitSlop={dokunmaPayi(20)}
        >
          <MaterialCommunityIcons name="close-circle" size={20} color={colors.inkMuted} />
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
    paddingHorizontal: spacing.lg,
    backgroundColor: c.fill,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  /**
   * `lineHeight` BİLEREK dışarıda: `t.body` satır yüksekliği veriyor ve
   * iOS'ta tek satırlık `TextInput`'e satır yüksekliği verilince yazı, satır
   * kutusunun içinde aşağı kayıp placeholder/ikonla aynı hizada durmuyor
   * (kullanıcı geri bildirimi: "metin çubuklarındaki yazılar hizalı değil").
   * Dikey ortalamayı kabın `alignItems: 'center'`i zaten yapıyor.
   */
  girdi: {
    fontFamily: t.body.fontFamily,
    fontSize: t.body.fontSize,
    color: t.body.color,
    flex: 1,
    paddingVertical: spacing.sm,
  },
}));
