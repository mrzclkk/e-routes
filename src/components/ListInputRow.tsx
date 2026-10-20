import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useKlavyeBitti } from '@/components/KlavyeBitti';
import ListRow from '@/components/ListRow';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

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
  const styles = useStyles();
  const colors = useColors();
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
        // Etiket kendi genişliğinde, girdi kalan alanın TAMAMI: eşit paylaşımda
        // satırın yarısına sıkışan e-posta tam görünmüyordu (kullanıcı bildirdi,
        // 2026-10-10).
        titleFit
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

const useStyles = makeStyles((c, t) => ({
  giris: {
    // `lineHeight` yok — iOS'ta `TextInput`'e satır yüksekliği verilince yazı
    // kutunun içinde kayıyor (bkz. `Input`, `SearchField`).
    // `flex: 1` — etiket (`titleFit`) kendi genişliğini alır, girdi geri kalanı.
    // Eskiden eşit paylaşım vardı (etiket kırpılmasın diye); bu da uzun e-postayı
    // satırın yarısına sıkıştırıyordu. Çok uzun etiket %55'te durur ve sarar.
    flex: 1,
    fontFamily: t.body.fontFamily,
    fontSize: t.body.fontSize,
    color: c.ink,
    textAlign: 'right',
    paddingVertical: 0,
  },
  hatali: { color: c.danger },
  hata: {
    ...t.footnote,
    color: c.danger,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
}));
