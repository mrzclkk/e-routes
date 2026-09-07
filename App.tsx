import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import {
  BarlowSemiCondensed_600SemiBold,
  BarlowSemiCondensed_700Bold,
  useFonts,
} from '@expo-google-fonts/barlow-semi-condensed';
import RootNavigator from '@/navigation/RootNavigator';
import { colors } from '@/theme';

// Yazı tipleri yüklenmeden ekranı göstermeyelim: aksi hâlde uygulama önce
// sistem fontuyla çizilir, sonra Barlow gelince her başlık yerinden oynar.
// Bu satır açılış ekranını açık tutuyor; aşağıda fontlar hazır olunca
// kendimiz kapatıyoruz.
SplashScreen.preventAutoHideAsync();

// Fontlar önbellekten (özellikle dev client'ta) neredeyse anında yüklendiği
// için açılış logosu göz açıp kapayana kadar kayboluyordu. Marka logosunun
// görünür olması için asgari bir süre koyuyoruz; gerçek yükleme bundan uzun
// sürerse zaten bu süre beklenmeden hazır olduğu an kapanır.
const MIN_SPLASH_DURATION_MS = 1500;

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    BarlowSemiCondensed_600SemiBold,
    BarlowSemiCondensed_700Bold,
  });
  const [minDurationPassed, setMinDurationPassed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinDurationPassed(true), MIN_SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  const ready = (fontsLoaded || fontError) && minDurationPassed;

  // Yerleşim ilk kez ölçüldüğünde açılış ekranını kaldır -- böylece boş bir
  // kare görünmüyor. Font yüklenemezse de devam ediyoruz: sistem yazı tipiyle
  // çalışan bir uygulama, hiç açılmayan bir uygulamadan iyidir.
  const onLayoutRootView = useCallback(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.paper }} onLayout={onLayoutRootView}>
        {/* Oturum için sarmalayıcı yok: durum Zustand mağazasında, `useAuth()`
            ilk çağrıldığında Firebase dinleyicisini kendisi başlatıyor. */}
        <RootNavigator />
        <StatusBar style="dark" />
      </View>
    </SafeAreaProvider>
  );
}
