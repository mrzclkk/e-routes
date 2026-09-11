import { Alert } from 'react-native';
import * as MailComposer from 'expo-mail-composer';
import Button from '@/components/Button';

export const SUPPORT_EMAIL = 'eroute.dev@gmail.com';

type Props = {
  block?: boolean;
  disabled?: boolean;
};

/** iOS'un native e-posta oluşturma ekranını açan ortak destek eylemi. */
export default function SupportEmailButton({ block = false, disabled = false }: Props) {
  const open = async () => {
    try {
      if (!(await MailComposer.isAvailableAsync())) {
        Alert.alert(
          'E-posta hesabı gerekli',
          `Bu cihazda e-posta gönderimi ayarlı değil. Bize ${SUPPORT_EMAIL} adresinden ulaşabilirsin.`,
        );
        return;
      }

      await MailComposer.composeAsync({
        recipients: [SUPPORT_EMAIL],
        subject: 'E-Route destek',
      });
    } catch {
      Alert.alert('Destek', `Bize ${SUPPORT_EMAIL} adresinden ulaşabilirsin.`);
    }
  };

  return (
    <Button
      label="Destekle iletişime geç"
      variant="secondary"
      block={block}
      disabled={disabled}
      onPress={() => void open()}
    />
  );
}
