import { uyariGoster } from '@/utils/uyari';
import * as MailComposer from 'expo-mail-composer';
import Button from '@/components/Button';

export const SUPPORT_EMAIL = 'eroute.dev@gmail.com';

type Props = {
  block?: boolean;
  disabled?: boolean;
};

/**
 * iOS'un native e-posta oluşturma ekranını açar. V2'de liste satırları da
 * (Hesap sayfası "Destek", istasyon kartı "Sorun bildir") bunu çağırıyor.
 */
export async function destekEpostasiAc(konu = 'E-Route destek'): Promise<void> {
  try {
    if (!(await MailComposer.isAvailableAsync())) {
      uyariGoster(
        'E-posta hesabı gerekli',
        `Bu cihazda e-posta gönderimi ayarlı değil. Bize ${SUPPORT_EMAIL} adresinden ulaşabilirsin.`,
      );
      return;
    }

    await MailComposer.composeAsync({ recipients: [SUPPORT_EMAIL], subject: konu });
  } catch {
    uyariGoster('Destek', `Bize ${SUPPORT_EMAIL} adresinden ulaşabilirsin.`);
  }
}

/** iOS'un native e-posta oluşturma ekranını açan ortak destek eylemi. */
export default function SupportEmailButton({ block = false, disabled = false }: Props) {
  const open = () => destekEpostasiAc();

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
