import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import RootNavigator from '@/navigation/RootNavigator';
import { colors } from '@/theme';

// Açılış ekranını kendimiz kapatıyoruz (aşağıda, yerleşim ilk ölçüldüğünde).
//
// Eskiden burada bir font yükleme kapısı da vardı: Barlow gelene kadar ekran
// gösterilmiyordu, yoksa başlıklar sistem fontuyla çizilip sonra yerinden
// oynuyordu. Liquid Glass uyarlamasıyla tipografi tamamen sistem fontuna
// geçtiği için (bkz. `src/theme/index.ts` → `fonts`) yüklenecek bir şey
// kalmadı; kapı kaldırıldı, açılış hızlandı.
SplashScreen.preventAutoHideAsync();

// Marka logosunun görünür kalması için asgari açılış süresi. Hazırlanacak
// bir şey kalmadığından (font yükleme kapısı kaldırıldı) uygulama aksi hâlde
// göz açıp kapayana kadar açılıyor ve logo hiç görünmüyor.
const MIN_SPLASH_DURATION_MS = 1500;

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), MIN_SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  // Yerleşim ilk kez ölçüldüğünde açılış ekranını kaldır -- böylece boş bir
  // kare görünmüyor.
  const onLayoutRootView = useCallback(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    // V2: `@gorhom/bottom-sheet` ve tüm jestler bu kökü ister. Olmadan hata
    // vermiyor, sayfa sessizce sürüklenmiyor — en dışta olmalı.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: colors.paper }} onLayout={onLayoutRootView}>
          {/* Oturum için sarmalayıcı yok: durum Zustand mağazasında, `useAuth()`
              ilk çağrıldığında Firebase dinleyicisini kendisi başlatıyor. */}
          <RootNavigator />
          <StatusBar style="dark" />
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
