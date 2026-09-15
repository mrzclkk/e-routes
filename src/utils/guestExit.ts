import { Alert } from 'react-native';

/**
 * Misafirden giriş ekranına geçiş onayı. `signOut` misafirde geçici anonim
 * hesabı ve ona bağlı engel/şikâyet kayıtlarını siler (Apple: otomatik
 * oluşturulan hesaplar da silinebilmeli). Harita ve Profil aynı metni
 * göstersin diye tek yerde.
 */
export function misafirdenCikOnayi(signOut: () => Promise<boolean>) {
  Alert.alert(
    'Giriş yap veya hesap oluştur',
    'Devam edersen geçici misafir hesabın ve bu oturumdaki engel/şikâyet kayıtların kalıcı olarak silinecek.',
    [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Devam et',
        onPress: () => {
          void signOut().then((ok) => {
            if (!ok) {
              Alert.alert(
                'Geçici hesap silinemedi',
                'İnternet bağlantını kontrol edip tekrar dene.',
              );
            }
          });
        },
      },
    ],
  );
}
