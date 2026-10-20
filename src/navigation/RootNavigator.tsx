import type { ReactElement } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { NavigationContainer, type Theme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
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
import { fonts, radius, spacing } from '@/theme';
import type { Palette } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * V2 modal sayfaları native iOS sayfası (spec K2): iOS 26'da Apple'ın kendi
 * Liquid Glass sayfası, Apple Haritalar'ın hesap/tercihler sayfalarıyla birebir.
 * Ana alt sayfa (MapSheet) native DEĞİL — programatik basamak ve sürekli
 * konum gerekiyor; modal sayfalar bunlara ihtiyaç duymuyor.
 */
function formSheetSecenekleri(c: Palette) {
  const FORM_SHEET: NativeStackNavigationOptions = {
    presentation: 'formSheet',
    sheetAllowedDetents: [0.6, 1.0],
    sheetGrabberVisible: true,
    sheetCornerRadius: 32,
    sheetExpandsWhenScrolledToEdge: true,
    contentStyle: { backgroundColor: c.groupedBackground },
  };
  return {
    FORM_SHEET,
    FORM_SHEET_LARGE: { ...FORM_SHEET, sheetAllowedDetents: [1.0] } as NativeStackNavigationOptions,
    /**
     * Filtreler: tip + güç + km çipleri + anahtarlar + temizle düğmesi 0,6'ya
     * sığmıyordu (km çipleri sayfanın dibinde kesiliyordu, 2026-10-18 kullanıcı
     * bildirdi). 0,85'te ilk üç grup (tip, güç, km) rahat sığar; harita hâlâ üstte
     * görünür, filtreler anında uygulandığı için değişimi izlenir.
     */
    FORM_SHEET_FILTRE: {
      ...FORM_SHEET,
      sheetAllowedDetents: [0.85, 1.0],
    } as NativeStackNavigationOptions,
    /** Harita Modları — Apple'da kompakt, içeriğe sığan bir sayfa. */
    FORM_SHEET_FIT: {
      ...FORM_SHEET,
      sheetAllowedDetents: 'fitToContents',
    } as NativeStackNavigationOptions,
  };
}

/**
 * Android form sayfası tutamacı (fark listesi N9). react-native-screens'in
 * Android form sayfası `sheetGrabberVisible`'ı alıyor ama çizmiyor (4.26;
 * tutamaç yalnız deneysel "gamma" uygulamasında var) — Android'de sayfalar
 * tutamaçsız açılıyordu. Burada JS ile, iOS'taki gibi içeriğin ÜSTÜNE
 * bindirilerek çiziliyor: yer kaplamıyor, ekranların iOS tutamacı için
 * bıraktığı üst boşluğa düşüyor, düzen iki platformda aynı kalıyor.
 * Dokunuş almıyor (sürükleme native sayfanın işi). iOS'ta hiçbir şey çizmez.
 *
 * Aynı yerde sayfa içine bir `SafeAreaProvider` (N9, fazla üst boşluk):
 * Android'de `SafeAreaView` üst boşluğu EN YAKIN sağlayıcının ekrandaki
 * konumundan hesaplıyor (`windowInsets.top - visibleRect.top`, kütüphanenin
 * `SafeAreaUtils.kt`'i). Tek sağlayıcı ekranın tepesinde olduğu için
 * `edges={['top', …]}` kullanan bütün form sayfaları (7 ekran) durum çubuğu
 * kadar (~50dp) boşlukla açılıyordu. Sayfanın kendi sağlayıcısı sayfa durum
 * çubuğuna değmedikçe 0 veriyor; iOS'ta sistem sayfası zaten 0 veriyor.
 */
function FormSayfasiDuzeni({
  options,
  children,
}: {
  options: NativeStackNavigationOptions;
  children: ReactElement;
}): ReactElement {
  const styles = useStyles();
  if (Platform.OS !== 'android' || options.presentation !== 'formSheet') return children;
  return (
    <SafeAreaProvider>
      {children}
      <View style={styles.tutamacAlani} pointerEvents="none">
        <View style={styles.tutamac} />
      </View>
    </SafeAreaProvider>
  );
}

/**
 * React Navigation'ın kendi renkleri uygulamanınkilerle aynı olsun diye
 * (ekran geçişlerindeki zemin, başlık çubuğu, geri oku).
 */
function navigationTheme(c: Palette, dark: boolean): Theme {
  return {
    dark,
    colors: {
      primary: c.ink,
      background: c.paper,
      card: c.surface,
      text: c.ink,
      border: c.line,
      notification: c.dc,
    },
    fonts: {
      regular: { fontFamily: fonts.body, fontWeight: '400' },
      medium: { fontFamily: fonts.displayMedium, fontWeight: '600' },
      bold: { fontFamily: fonts.display, fontWeight: '700' },
      heavy: { fontFamily: fonts.display, fontWeight: '700' },
    },
  };
}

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
  const styles = useStyles();
  const { colors, dark } = useTheme();
  const { FORM_SHEET, FORM_SHEET_LARGE, FORM_SHEET_FILTRE, FORM_SHEET_FIT } =
    formSheetSecenekleri(colors);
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
    <NavigationContainer theme={navigationTheme(colors, dark)}>
      <Stack.Navigator
        screenLayout={({ options, children }) => (
          <FormSayfasiDuzeni options={options}>{children}</FormSayfasiDuzeni>
        )}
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
              options={FORM_SHEET_FILTRE}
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

const useStyles = makeStyles((c) => ({
  yukleniyor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.paper,
  },
  tutamacAlani: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  // `Sheet`'teki tutamaçla aynı ölçü ve renk.
  tutamac: { width: 36, height: 4, borderRadius: radius.pill, backgroundColor: c.line },
}));
