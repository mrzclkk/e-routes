import { NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RouteSelectScreen from '@/screens/RouteSelectScreen';
import StationDetailScreen from '@/screens/StationDetailScreen';
import TabNavigator from '@/navigation/TabNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { colors, fonts } from '@/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * React Navigation'ın kendi renkleri uygulamanınkilerle aynı olsun diye
 * (ekran geçişlerindeki zemin, başlık çubuğu, geri oku).
 */
const navigationTheme: Theme = {
  dark: false,
  colors: {
    primary: colors.ink,
    background: colors.paper,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
    notification: colors.dc,
  },
  fonts: {
    regular: { fontFamily: fonts.body, fontWeight: '400' },
    medium: { fontFamily: fonts.displayMedium, fontWeight: '600' },
    bold: { fontFamily: fonts.display, fontWeight: '700' },
    heavy: { fontFamily: fonts.display, fontWeight: '700' },
  },
};

/**
 * İki katmanlı navigasyon:
 *
 *   RootStack
 *   ├── Tabs  (Harita | İstasyonlar | Rota | Profil)
 *   ├── StationDetail   — sekmelerin üstüne açılır
 *   └── RouteSelect     — sekmelerin üstüne açılır
 *
 * Alt sayfalar neden sekmelerin İÇİNDE değil de ÜSTÜNDE: istasyon detayına
 * hem haritadan hem listeden hem de rotadan gidilecek. Tek bir yerde durup
 * sekmelerin üstüne açılırsa üç sekmede üç kez tanımlanması gerekmiyor.
 */
export default function RootNavigator() {
  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 19 },
          headerTintColor: colors.ink,
          // Varsayılan hâlde iOS geri butonuna önceki route'un ADINI yazıyor,
          // bu da "Tabs" gibi teknik bir kelime çıkarıyordu.
          headerBackTitle: 'Geri',
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
        <Stack.Screen
          name="StationDetail"
          component={StationDetailScreen}
          options={{ title: 'İstasyon' }}
        />
        <Stack.Screen
          name="RouteSelect"
          component={RouteSelectScreen}
          options={{ title: 'Rota seçimi' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
