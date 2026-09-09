import { StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import GlassSurface from '@/components/Glass';
import MapScreen from '@/screens/MapScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import RouteScreen from '@/screens/RouteScreen';
import StationsScreen from '@/screens/StationsScreen';
import type { TabParamList } from '@/navigation/types';
import { useAuth } from '@/hooks';
import { colors } from '@/theme';

const Tab = createBottomTabNavigator<TabParamList>();

/** Sekme adı -> ikon. Hepsi MaterialCommunityIcons setinden. */
const icons = {
  Map: 'map-outline',
  Stations: 'ev-station',
  Route: 'routes',
  Profile: 'account-outline',
} as const satisfies Record<keyof TabParamList, keyof typeof MaterialCommunityIcons.glyphMap>;

export default function TabNavigator() {
  const { isGuest } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkMuted,
        // Liquid Glass: çubuk haritanın üstünde yüzen buzlu cam. `absolute`
        // olması altındaki içeriğin camdan sızmasını sağlıyor; ekranların
        // kendi alt boşluğu bu yüzden çubuk yüksekliğini hesaba katıyor.
        tabBarBackground: () => <GlassSurface radius={0} strong style={StyleSheet.absoluteFill} />,
        // Misafirde tek sekme kalıyor; tek elemanlı bir sekme çubuğu yer
        // kaplamaktan başka bir iş görmediği için tamamen gizleniyor —
        // misafir tam ekran harita görüyor.
        tabBarStyle: isGuest
          ? { display: 'none' }
          : {
              position: 'absolute',
              backgroundColor: 'transparent',
              borderTopWidth: 0,
              elevation: 0,
            },
        // SF Pro, Barlow Semi Condensed'dan geniş: "İstasyonlar" dört sekmeli
        // çubukta kırpılmasın diye etiket bir tık küçültüldü (eski Barlow'da
        // 12.5 sığıyordu).
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={icons[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Map" component={MapScreen} options={{ title: 'Harita' }} />

      {/* Misafire yalnızca harita açık. Ekranları gizlemek yerine ağaçtan
          tamamen çıkarıyoruz: gizli ama var olan bir sekmeye `navigate` ile
          yine gidilebilirdi. */}
      {!isGuest ? (
        <Tab.Group>
          <Tab.Screen
            name="Stations"
            component={StationsScreen}
            options={{ title: 'İstasyonlar' }}
          />
          <Tab.Screen name="Route" component={RouteScreen} options={{ title: 'Rota' }} />
          <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
        </Tab.Group>
      ) : null}
    </Tab.Navigator>
  );
}
