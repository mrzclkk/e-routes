import { ActivityIndicator, Platform, View, StyleSheet } from 'react-native';
import { NavigationContainer, type Theme } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import LoginScreen from '@/screens/auth/LoginScreen';
import RegisterScreen from '@/screens/auth/RegisterScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import StationDetailScreen from '@/screens/StationDetailScreen';
import VehicleFormScreen from '@/screens/VehicleFormScreen';
import NavScreen from '@/screens/NavScreen';
import RateStationScreen from '@/screens/RateStationScreen';
import AccountScreen from '@/screens/AccountScreen';
import PreferencesScreen from '@/screens/PreferencesScreen';
import SecimMenusu from '@/components/SecimMenusu';
import MapModesScreen from '@/screens/MapModesScreen';
import StationFiltersScreen from '@/screens/StationFiltersScreen';
import VehiclesScreen from '@/screens/VehiclesScreen';
import HomeScreen from '@/screens/home/HomeScreen';
import type { RootStackParamList } from '@/navigation/types';
import { useAuth } from '@/hooks';
import { colors, fonts } from '@/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * V2 modal sayfaları native iOS sayfası (spec K2): iOS 26'da Apple'ın kendi
 * Liquid Glass sayfası, Apple Haritalar'ın hesap/tercihler sayfalarıyla birebir.
 * Ana alt sayfa (MapSheet) native DEĞİL — programatik basamak ve sürekli
 * konum gerekiyor; modal sayfalar bunlara ihtiyaç duymuyor.
 */
const FORM_SHEET: NativeStackNavigationOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: [0.6, 1.0],
  sheetGrabberVisible: true,
  sheetCornerRadius: 32,
  sheetExpandsWhenScrolledToEdge: true,
  contentStyle: { backgroundColor: colors.groupedBackground },
};
const FORM_SHEET_LARGE: NativeStackNavigationOptions = {
  ...FORM_SHEET,
  sheetAllowedDetents: [1.0],
};
/** Harita Modları — Apple'da kompakt, içeriğe sığan bir sayfa. */
const FORM_SHEET_FIT: NativeStackNavigationOptions = {
  ...FORM_SHEET,
  sheetAllowedDetents: 'fitToContents',
};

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
 * V2 navigasyonu — sekme çubuğu YOK (Apple Haritalar deseni, spec K4):
 *
 *   oturum yok  →  Login | Register
 *   oturum var  →  RootStack
 *                  ├── Home          harita + alt sayfa (tüm ana işlevler burada)
 *                  ├── Navigation    tam ekran sürüş
 *                  └── formSheet'ler StationDetail, VehicleForm, Settings, …
 *
 * Yönlendirmeyi `navigate` çağrılarıyla DEĞİL, ekran kümesini değiştirerek
 * yapıyoruz: oturum açılınca giriş ekranları ağaçtan tamamen çıkıyor. Böylece
 * kullanıcı geri tuşuyla login ekranına dönemiyor ve "giriş yaptıktan sonra
 * nereye gidilecek" mantığını her ekranda tekrarlamak gerekmiyor.
 *
 * v1'in dört sekmesinin işlevi `Home`'un alt sayfa panellerine taşındı; modal
 * akışlar (hesap, tercihler, formlar) native iOS sayfası olarak bu yığında.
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
          // Hiçbir alt ekran native başlık kullanmıyor; geri tuşu her ekranda
          // ekranın kendi içindeki `<BackButton />` (sol üst, tutarlı).
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        {user ? (
          <Stack.Group>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen
              name="StationDetail"
              component={StationDetailScreen}
              options={FORM_SHEET}
            />
            <Stack.Screen
              name="RateStation"
              component={RateStationScreen}
              options={FORM_SHEET_LARGE}
            />
            <Stack.Screen
              name="VehicleForm"
              component={VehicleFormScreen}
              options={FORM_SHEET_LARGE}
            />
            <Stack.Screen name="Settings" component={SettingsScreen} options={FORM_SHEET_LARGE} />
            <Stack.Screen name="Account" component={AccountScreen} options={FORM_SHEET} />
            <Stack.Screen name="Vehicles" component={VehiclesScreen} options={FORM_SHEET} />
            <Stack.Screen name="Preferences" component={PreferencesScreen} options={FORM_SHEET} />
            <Stack.Screen name="MapModes" component={MapModesScreen} options={FORM_SHEET_FIT} />
            <Stack.Screen
              name="StationFilters"
              component={StationFiltersScreen}
              options={FORM_SHEET}
            />
            <Stack.Screen name="Navigation" component={NavScreen} options={{ animation: 'fade' }} />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
      {/* Android seçim menüsü (spec 2026-09-25): `secimSor` Android'de buraya çizer. */}
      {Platform.OS === 'android' ? <SecimMenusu /> : null}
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
