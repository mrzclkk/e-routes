import { ActionSheetIOS, Platform } from 'react-native';
import { uyariGoster } from '@/utils/uyari';

export type SecimSecenegi = {
  label: string;
  onPress: () => void;
  /** Kırmızı — geri alınamayan eylemler (engelle, sil). */
  destructive?: boolean;
};

/**
 * Apple'ın alttan açılan eylem menüsü (V2): iOS'ta `ActionSheetIOS`, diğer
 * platformlarda aynı seçeneklerle `Alert`. Son seçenek her zaman "Vazgeç".
 * "…" menüleri ve "Haritalarda aç" seçimi bunu kullanır.
 */
export function secimSor(baslik: string, secenekler: SecimSecenegi[], mesaj?: string): void {
  if (Platform.OS === 'ios') {
    const etiketler = [...secenekler.map((s) => s.label), 'Vazgeç'];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: baslik,
        message: mesaj,
        options: etiketler,
        cancelButtonIndex: etiketler.length - 1,
        destructiveButtonIndex: secenekler
          .map((s, i) => (s.destructive ? i : -1))
          .filter((i) => i >= 0),
      },
      (i) => {
        if (i < secenekler.length) secenekler[i].onPress();
      },
    );
    return;
  }
  uyariGoster(baslik, mesaj, [
    ...secenekler.map((s) => ({
      text: s.label,
      style: s.destructive ? ('destructive' as const) : ('default' as const),
      onPress: s.onPress,
    })),
    { text: 'Vazgeç', style: 'cancel' as const },
  ]);
}
