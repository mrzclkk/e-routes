import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useKlavyeBitti } from '@/components/KlavyeBitti';
import ListRow from '@/components/ListRow';
import { colors, spacing, type as typeScale } from '@/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Doluysa satırın altında kırmızı görünür. */
  error?: string;
  /** `ListSection` verir: ilk satırın üstünde ayraç yok. */
  first?: boolean;
};

/**
 * Apple gruplu listede giriş satırı (V2, A6): solda etiket, sağda sağa
 * yaslı `TextInput` — iOS Ayarlar'daki ad/e-posta satırları. Giriş ve hesap
 * formlarının hepsi bunu kullanıyor; v1'in etiket-üstte `Input`'u harita
 * üstü aramada kalıyor.
 *
 * `ListSection`'ın verdiği `first`'ü `ListRow`'a iletmek için ayrı bileşen.
 */
export default function ListInputRow({ label, error, first, ...input }: Props) {
  // Sayı klavyesinde "bitti" tuşu yok (iOS) — bkz. `KlavyeBitti`.
  const { inputAccessoryViewID, aksesuar } = useKlavyeBitti(input.keyboardType, input.multiline);
  return (
    <View>
      <ListRow
        title={label}
        first={first}
        // Selim'in eşit `flex` düzeltmesi (aşağıdaki `giris` stili) çoğu
        // etiketi tek satırda tutuyor; bu satır ek güvenlik payı — daha da
        // uzun bir etiket gelirse yine de "…" ile kesilmek yerine 2. satıra
        // sarsın (form satırında gezinme oku yok, sarma Apple Ayarlar'daki
        // gibi normal).
        titleLines={2}
        trailing={
          <>
            <TextInput
              accessibilityLabel={label}
              placeholderTextColor={colors.inkMuted}
              inputAccessoryViewID={inputAccessoryViewID}
              {...input}
              style={[styles.giris, error ? styles.hatali : null]}
            />
            {aksesuar}
          </>
        }
      />
      {error ? <Text style={styles.hata}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  giris: {
    // `lineHeight` yok — iOS'ta `TextInput`'e satır yüksekliği verilince yazı
    // kutunun içinde kayıyor (bkz. `Input`, `SearchField`).
    // `flex: 1` — etiketle eşit pay. Daha geniş verilince "En yüksek güç (kW)"
    // gibi etiketler kırpılıyordu; kırpılan etiket okunamaz, dar giriş alanı
    // ise yazarken yatay kayıyor.
    flex: 1,
    fontFamily: typeScale.body.fontFamily,
    fontSize: typeScale.body.fontSize,
    color: colors.ink,
    textAlign: 'right',
    paddingVertical: 0,
  },
  hatali: { color: colors.danger },
  hata: {
    ...typeScale.footnote,
    color: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
});
