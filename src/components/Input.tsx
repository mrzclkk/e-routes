import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useKlavyeBitti } from '@/components/KlavyeBitti';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Props = TextInputProps & {
  label: string;
  /** Doluysa alan hata durumuna geçer ve bu metin altta kırmızı görünür. */
  error?: string;
  /** Hata yokken altta görünen açıklama (ör. "Örnek: 58 kWh"). */
  hint?: string;
  containerStyle?: ViewStyle;
};

/**
 * Etiket her zaman görünür — placeholder'ı etiket yerine kullanan formlar,
 * kullanıcı yazmaya başlayınca alanın ne olduğunu unutturur.
 */
export default function Input({ label, error, hint, containerStyle, ...inputProps }: Props) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const { inputAccessoryViewID, aksesuar } = useKlavyeBitti(
    inputProps.keyboardType,
    inputProps.multiline,
  );

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkMuted}
        inputAccessoryViewID={inputAccessoryViewID}
        {...inputProps}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && styles.inputFocused,
          hasError && styles.inputError,
          inputProps.style,
        ]}
      />
      {aksesuar}
      {hasError ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  input: {
    // `lineHeight` yok — bkz. `SearchField`: iOS'ta `TextInput`'e satır
    // yüksekliği verilince yazı kutunun içinde kayıyor.
    fontFamily: typeScale.body.fontFamily,
    fontSize: typeScale.body.fontSize,
    color: typeScale.body.color,
    minHeight: HIT_SLOP_MIN,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  // Odak, kenarlığın rengiyle ve kalınlığıyla belli oluyor -- klavyeyle
  // gezinen kullanıcı nerede olduğunu görebilmeli.
  inputFocused: { borderColor: colors.brand, borderWidth: 2 },
  inputError: { borderColor: colors.danger, borderWidth: 2 },
  error: { ...typeScale.caption, color: colors.danger },
  hint: { ...typeScale.caption },
});
