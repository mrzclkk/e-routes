import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MapScreen from '@/screens/MapScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import RouteScreen from '@/screens/RouteScreen';
import StationsScreen from '@/screens/StationsScreen';
import type { TabParamList } from '@/navigation/types';
import { colors, fonts, elevation } from '@/theme';

const Tab = createBottomTabNavigator<TabParamList>();

/** Sekme adı -> ikon. Hepsi MaterialCommunityIcons setinden. */
const icons = {
  Map: 'map-outline',
  Stations: 'ev-station',
  Route: 'routes',
  Profile: 'account-outline',
} as const satisfies Record<keyof TabParamList, keyof typeof MaterialCommunityIcons.glyphMap>;

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          ...elevation.floating,
        },
        // Barlow Semi Condensed dar olduğu için "İstasyonlar" gibi uzun
        // Türkçe etiketler dört sekmeli çubukta kırpılmadan sığıyor.
        tabBarLabelStyle: { fontFamily: fonts.displayMedium, fontSize: 12.5 },
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={icons[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Map" component={MapScreen} options={{ title: 'Harita' }} />
      <Tab.Screen name="Stations" component={StationsScreen} options={{ title: 'İstasyonlar' }} />
      <Tab.Screen name="Route" component={RouteScreen} options={{ title: 'Rota' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}
