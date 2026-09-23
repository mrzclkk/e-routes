import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import RootNavigator from '@/navigation/RootNavigator';
import { colors } from '@/theme';

// Açılış ekranını kendimiz kapatıyoruz (aşağıda, yerleşim ilk ölçüldüğünde).
//
// Eskiden burada YAZI fontu için bir yükleme kapısı vardı: Barlow gelene
// kadar ekran gösterilmiyordu. Liquid Glass uyarlamasıyla tipografi tamamen
// sistem fontuna geçtiği için (bkz. `src/theme/index.ts` → `fonts`) o kapı
// kaldırıldı — ama İKON fontu (`MaterialCommunityIcons`) hâlâ ayrı, async
// yükleniyor. Harita pin'leri (`StationMarker`, `RouteEndPin`) ikonu
// `tracksViewChanges={false}` ile TEK SEFER bitmap'e çeviriyor; font o anda
// hazır değilse ikon kalıcı olarak boş kalıyor (gerçek cihazda görüldü —
// turuncu daire içi boş görünüyordu). Aşağıdaki `useFonts` bu ikon fontunu
// bekletip garanti altına alıyor.
SplashScreen.preventAutoHideAsync();

// Marka logosunun görünür kalması için asgari açılış süresi. Hazırlanacak
// bir şey kalmadığından (font yükleme kapısı kaldırıldı) uygulama aksi hâlde
// göz açıp kapayana kadar açılıyor ve logo hiç görünmüyor.
const MIN_SPLASH_DURATION_MS = 1500;

export default function App() {
  const [ready, setReady] = useState(false);
  const [ikonFontuHazir] = useFonts(MaterialCommunityIcons.font);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), MIN_SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  // Yerleşim ilk kez ölçüldüğünde açılış ekranını kaldır -- böylece boş bir
  // kare görünmüyor.
  const onLayoutRootView = useCallback(() => {
    if (ready && ikonFontuHazir) {
      SplashScreen.hideAsync();
    }
  }, [ready, ikonFontuHazir]);

  if (!ready || !ikonFontuHazir) {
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
