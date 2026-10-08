import { Linking, Platform } from 'react-native';
import * as MailComposer from 'expo-mail-composer';
import Button from '@/components/Button';
import { destekMailtoAdresi } from '@/utils/destekEposta';
import { uyariGoster } from '@/utils/uyari';

export const SUPPORT_EMAIL = 'eroute.dev@gmail.com';

type Props = {
  block?: boolean;
  disabled?: boolean;
};

/**
 * Destek e-postasını açar: iOS'ta native e-posta oluşturma ekranı, Android'de cihazın
 * e-posta uygulaması. V2'de liste satırları da (Hesap sayfası "Destek", istasyon kartı
 * "Sorun bildir") bunu çağırıyor.
 *
 * ANDROID `Linking.openURL(mailto:…)`, `MailComposer.composeAsync` DEĞİL (Android son
 * kontrol H7, 2026-10-08). `composeAsync` e-posta uygulamasını `startActivityForResult`
 * ile BİZİM görevin içinde açıyor. Gmail hesapsızsa karşılama ekranını açıp kendi görevini
 * "arka plana atıyor": görev bizimle ortak olduğu için uygulamanın tamamı arka plana
 * gidiyor (geri tuşu → Android ana ekranı) ve "Son uygulamalar"dan dönünce kullanıcı
 * Gmail karşılamasını görüyor. RN `openURL` başka pakete giderken `FLAG_ACTIVITY_NEW_TASK`
 * ekliyor → e-posta uygulaması kendi görevinde, E-Route altta kalıyor.
 * Bedel: `composeAsync`'in çoklu istemci seçicisi yok; Android varsayılan e-posta
 * uygulamasının kendi seçimini yapıyor (her uygulamada olan davranış).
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

    if (Platform.OS === 'android') {
      await Linking.openURL(destekMailtoAdresi(SUPPORT_EMAIL, konu));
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
