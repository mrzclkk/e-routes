import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '@/screens/auth/LoginScreen';
import RegisterScreen from '@/screens/auth/RegisterScreen';
import RouteSelectScreen from '@/screens/RouteSelectScreen';
import StationDetailScreen from '@/screens/StationDetailScreen';
import VehicleFormScreen from '@/screens/VehicleFormScreen';
import TabNavigator from '@/navigation/TabNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { useAuth } from '@/gecici/GeciciAuthProvider';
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
 * Üç katmanlı navigasyon:
 *
 *   oturum yok  →  Login | Register
 *   oturum var  →  RootStack
 *                  ├── Tabs (Harita | İstasyonlar | Rota | Profil)
 *                  ├── StationDetail
 *                  ├── RouteSelect
 *                  └── VehicleForm
 *
 * Yönlendirmeyi `navigate` çağrılarıyla DEĞİL, ekran kümesini değiştirerek
 * yapıyoruz: oturum açılınca giriş ekranları ağaçtan tamamen çıkıyor. Böylece
 * kullanıcı geri tuşuyla login ekranına dönemiyor ve "giriş yaptıktan sonra
 * nereye gidilecek" mantığını her ekranda tekrarlamak gerekmiyor.
 *
 * Alt sayfalar neden sekmelerin İÇİNDE değil ÜSTÜNDE: istasyon detayına hem
 * haritadan hem listeden hem de rotadan gidilecek. Sekmelerin üstünde tek
 * tanım yetiyor.
 */
export default function RootNavigator() {
  const { user, initializing } = useAuth();

  // Uygulama açılırken "bu cihazda kayıtlı oturum var mı" sorusu cevaplanana
  // kadar bekliyoruz. Bu ayrım olmasa uygulama her açılışta bir an login
  // ekranını gösterip sonra ana ekrana atlardı.
  if (initializing) {
    return (
      <View style={styles.yukleniyor}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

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
        {user ? (
          <Stack.Group>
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
            <Stack.Screen
              name="VehicleForm"
              component={VehicleFormScreen}
              // Başlık ekranın kendisi tarafından ayarlanıyor (ekleme/düzenleme).
              options={{ title: 'Araç' }}
            />
          </Stack.Group>
        ) : (
          <Stack.Group screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  yukleniyor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
});
