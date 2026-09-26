import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Android donanım/jest geri tuşu (fark listesi S1, S2). `dinleyici` `true`
 * dönerse geri burada tüketilir; `false` → React Navigation'ın kendi
 * dinleyicisi (yığında geri) → Android varsayılanı (çıkış).
 *
 * Yalnız ekran ODAKTAYKEN dinlenir: ana ekranın üstünde bir form sayfası
 * (İstasyon detayı, Ayarlar…) açıkken geri o sayfayı kapatmaya devam etsin.
 * Ekran başına TEK dinleyici: `BackHandler` en son ekleneni önce çağırıyor
 * ve çocuk effect'ler ebeveynden önce çalışıyor — paneller ayrı ayrı
 * dinleseydi sıra montaj zamanlamasına kalırdı. Karar saf fonksiyonda
 * (`@/utils/geriTusu`).
 *
 * iOS'ta geri tuşu yok; hiçbir şey dinlenmez.
 */
export function useGeriTusu(dinleyici: () => boolean) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;
      const abonelik = BackHandler.addEventListener('hardwareBackPress', dinleyici);
      return () => abonelik.remove();
    }, [dinleyici]),
  );
}
