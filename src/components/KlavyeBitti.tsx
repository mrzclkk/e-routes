import { useId } from 'react';
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import PressableScale from '@/components/PressableScale';
import { HIT_SLOP_MIN, spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

/**
 * iOS'ta `decimal-pad`, `number-pad`, `phone-pad` klavyelerinde "return/bitti"
 * tuşu YOK; çok satırlı alanda da return satır ekler. Kullanıcı klavyeyi
 * kapatamıyordu (araç formundaki batarya/güç alanı, puan yorumu). Çözüm: bu
 * tür alanların klavyesine iOS'un kendi araç çubuğu olan
 * `InputAccessoryView` ile "Bitti" düğmesi eklemek. Android'de gerek yok —
 * sayı klavyesinin onay tuşu ve geri tuşu var.
 */
export function klavyeBittiGerekli(keyboardType?: KeyboardTypeOptions, multiline?: boolean) {
  if (Platform.OS !== 'ios') return false;
  return (
    Boolean(multiline) ||
    keyboardType === 'decimal-pad' ||
    keyboardType === 'number-pad' ||
    keyboardType === 'phone-pad' ||
    keyboardType === 'numeric'
  );
}

/**
 * Bir `TextInput` için "Bitti" çubuğu bağlar. Dönen `inputAccessoryViewID`
 * `TextInput`'e verilir, `aksesuar` aynı yerde (girdinin kardeşi olarak)
 * çizilir; gerek yoksa ikisi de `undefined`/`null`.
 */
export function useKlavyeBitti(keyboardType?: KeyboardTypeOptions, multiline?: boolean) {
  const id = useId();
  const gerekli = klavyeBittiGerekli(keyboardType, multiline);
  return {
    inputAccessoryViewID: gerekli ? id : undefined,
    aksesuar: gerekli ? <KlavyeBitti nativeID={id} /> : null,
  };
}

export default function KlavyeBitti({ nativeID }: { nativeID: string }) {
  const styles = useStyles();
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={nativeID}>
      <View style={styles.cubuk}>
        <PressableScale
          feedback="row"
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel="Klavyeyi kapat"
          hitSlop={spacing.sm}
          onPress={Keyboard.dismiss}
          style={styles.dugme}
        >
          <Text style={styles.yazi}>Bitti</Text>
        </PressableScale>
      </View>
    </InputAccessoryView>
  );
}

const useStyles = makeStyles((c, t) => ({
  cubuk: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: c.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
    paddingHorizontal: spacing.lg,
  },
  dugme: { minHeight: HIT_SLOP_MIN, justifyContent: 'center' },
  yazi: { ...t.body, color: c.brand, fontWeight: '600' },
}));
