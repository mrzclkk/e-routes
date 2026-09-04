import { useCallback } from 'react';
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
import { GeciciAuthProvider } from '@/gecici/GeciciAuthProvider';
import { colors } from '@/theme';

// Yazı tipleri yüklenmeden ekranı göstermeyelim: aksi hâlde uygulama önce
// sistem fontuyla çizilir, sonra Barlow gelince her başlık yerinden oynar.
// Bu satır açılış ekranını açık tutuyor; aşağıda fontlar hazır olunca
// kendimiz kapatıyoruz.
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    BarlowSemiCondensed_600SemiBold,
    BarlowSemiCondensed_700Bold,
  });

  // Yerleşim ilk kez ölçüldüğünde açılış ekranını kaldır -- böylece boş bir
  // kare görünmüyor. Font yüklenemezse de devam ediyoruz: sistem yazı tipiyle
  // çalışan bir uygulama, hiç açılmayan bir uygulamadan iyidir.
  const onLayoutRootView = useCallback(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.paper }} onLayout={onLayoutRootView}>
        {/* GEÇİCİ: Mirza'nın Firebase hook'ları gelince bu sarmalayıcı kalkacak. */}
        <GeciciAuthProvider>
          <RootNavigator />
        </GeciciAuthProvider>
        <StatusBar style="dark" />
      </View>
    </SafeAreaProvider>
  );
}
