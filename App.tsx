import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Appearance, Platform, View } from 'react-native';
import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AcilisAnimasyonu from '@/components/AcilisAnimasyonu';
import RootNavigator from '@/navigation/RootNavigator';
import { useAuthStore } from '@/store';
import { useThemeHydrated } from '@/store/themeMode';
import { useTheme } from '@/theme/useTheme';

// Native açılış ekranını kendimiz kapatıyoruz: `AcilisAnimasyonu`'nun ilk karesi
// (logo, pin) çizime hazır olunca — böylece boş bir kare görünmüyor.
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

// Native açılış ekranı statik bir görüntü; animasyonu `AcilisAnimasyonu` JS'te
// sürdürüyor. Kapanışta iOS'ta kısa bir çapraz geçiş: iki kare birebir aynı
// olsa da alt piksel farkı hissedilmesin.
SplashScreen.setOptions({ fade: true, duration: 200 });

export default function App() {
  const { colors, dark } = useTheme();
  const temaHazir = useThemeHydrated();
  // Yerel arayüz (uyarı kutuları, klavye, anahtarlar, native form sayfaları)
  // uygulamanın SEÇİLİ temasını izlesin; sistem temasını değil. Android gezinme
  // çubuğu da aynı şekilde (NavScreen gece için kendi ayarını yapıp döner).
  //
  // `Appearance.setColorScheme` YALNIZ iOS'ta: Android'de etkinliğin gece kipini
  // çeviriyor ama yerel `Alert` kutusunun zemini açık kalıyor (`withAndroidLightTheme`
  // gece kipini bilerek HAYIR'a kilitler) → koyu temada mesaj metni beyaz zeminde
  // beyaz, okunmuyordu ("Hesap gerekiyor" kutusu; iki platform yan yana testinde
  // bulundu, 2026-11-01). Android'de yerel parçalar hep açık kalır: koyu uygulamada
  // açık ama OKUNUR kutu.
  useEffect(() => {
    if (Platform.OS === 'ios') Appearance.setColorScheme(dark ? 'dark' : 'light');
    if (Platform.OS === 'android') NavigationBar.setStyle(dark ? 'dark' : 'light');
  }, [dark]);
  const [ikonFontuHazir] = useFonts(MaterialCommunityIcons.font);
  // Oturum sorusu (kayıtlı kullanıcı var mı) cevaplanana kadar `RootNavigator`
  // bir yükleme göstergesi çiziyor; animasyon bunu perdelesin diye hazırlığa dahil.
  const oturumCozuldu = useAuthStore((s) => s.status !== 'loading');
  const [acilisBitti, setAcilisBitti] = useState(false);

  const nativeAcilisiKapat = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  const acilisiBitir = useCallback(() => setAcilisBitti(true), []);

  return (
    // V2: `@gorhom/bottom-sheet` ve tüm jestler bu kökü ister. Olmadan hata
    // vermiyor, sayfa sessizce sürüklenmiyor — en dışta olmalı.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: colors.paper }}>
          {/* Oturum için sarmalayıcı yok: durum Zustand mağazasında, `useAuth()`
              ilk çağrıldığında Firebase dinleyicisini kendisi başlatıyor. İkon
              fontu gelmeden ağaç kurulmuyor (pinler bitmap'e bir kez çevriliyor). */}
          {ikonFontuHazir && temaHazir ? <RootNavigator /> : null}
          <StatusBar style={dark ? 'light' : 'dark'} />
          {acilisBitti ? null : (
            <AcilisAnimasyonu
              hazir={ikonFontuHazir && oturumCozuldu && temaHazir}
              onIlkCizim={nativeAcilisiKapat}
              onBitti={acilisiBitir}
            />
          )}
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
