import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, elevation, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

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
};

/**
 * Arama kutusu.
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
}: Props) {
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
        onFocus={() => setOdakli(true)}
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Aramadan çık"
          onPress={cik}
          hitSlop={10}
        >
          <MaterialCommunityIcons name="close-circle" size={20} color={colors.inkMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    // Tam yuvarlak: HPC/DC/AC çipleri, İstasyonlar bar'ı ve Rota'nın
    // Harita/İstasyonlar sekmesiyle aynı görsel dil. Yüzen gölge bileşenin
    // kendisinde — eskiden çağıran ekranın sarmalındaydı.
    borderRadius: radius.pill,
    ...elevation.floating,
  },
  /**
   * `lineHeight` BİLEREK dışarıda: `typeScale.body` 24 veriyor ve iOS'ta tek
   * satırlık `TextInput`'e satır yüksekliği verilince yazı, satır kutusunun
   * içinde aşağı kayıp placeholder/ikonla aynı hizada durmuyor (kullanıcı
   * geri bildirimi: "metin çubuklarındaki yazılar hizalı değil"). Dikey
   * ortalamayı kabın `alignItems: 'center'`i zaten yapıyor.
   */
  girdi: {
    fontFamily: typeScale.body.fontFamily,
    fontSize: typeScale.body.fontSize,
    color: typeScale.body.color,
    flex: 1,
    paddingVertical: spacing.sm,
  },
});
