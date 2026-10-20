import { Platform, type ColorValue } from 'react-native';
import { SymbolView, type SFSymbol, type SymbolWeight } from 'expo-symbols';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/theme/useTheme';

type Mci = keyof typeof MaterialCommunityIcons.glyphMap;

/**
 * Uygulamanın ikon sözlüğü (V2). iOS'ta SF Symbols — Apple Haritalar'ın kendi
 * ikonları — diğer platformlarda MaterialCommunityIcons eşleniği. Yeni ikon
 * gerekiyorsa buraya eklenir; ekranlarda çıplak sembol adı yazılmaz, böylece
 * aynı anlam her yerde aynı glifle çizilir.
 *
 * Harita `Marker`'ları içinde KULLANMA: Google iOS işaretçiyi bitmap'e
 * çeviriyor, yerel `SymbolView`'ın bu anlık görüntüye girdiği doğrulanmadı.
 */
const IKONLAR = {
  search: { ios: 'magnifyingglass', mci: 'magnify' },
  close: { ios: 'xmark', mci: 'close' },
  clear: { ios: 'xmark.circle.fill', mci: 'close-circle' },
  chevronRight: { ios: 'chevron.right', mci: 'chevron-right' },
  chevronDown: { ios: 'chevron.down', mci: 'chevron-down' },
  reorder: { ios: 'line.3.horizontal', mci: 'menu' },
  location: { ios: 'location', mci: 'navigation-variant-outline' },
  locationFill: { ios: 'location.fill', mci: 'navigation-variant' },
  locationHeading: { ios: 'location.north.line.fill', mci: 'compass' },
  map: { ios: 'map', mci: 'map-outline' },
  mapFill: { ios: 'map.fill', mci: 'map' },
  layers: { ios: 'square.2.layers.3d', mci: 'layers-outline' },
  car: { ios: 'car.fill', mci: 'car' },
  bolt: { ios: 'bolt.fill', mci: 'lightning-bolt' },
  boltCar: { ios: 'bolt.car.fill', mci: 'ev-station' },
  plug: { ios: 'powerplug.fill', mci: 'power-plug' },
  directions: { ios: 'arrow.triangle.turn.up.right.diamond.fill', mci: 'directions' },
  swap: { ios: 'arrow.up.arrow.down', mci: 'swap-vertical' },
  plusCircle: { ios: 'plus.circle.fill', mci: 'plus-circle' },
  minusCircle: { ios: 'minus.circle.fill', mci: 'minus-circle' },
  plus: { ios: 'plus', mci: 'plus' },
  minus: { ios: 'minus', mci: 'minus' },
  star: { ios: 'star.fill', mci: 'star' },
  starOutline: { ios: 'star', mci: 'star-outline' },
  clock: { ios: 'clock', mci: 'clock-outline' },
  person: { ios: 'person.crop.circle.fill', mci: 'account-circle' },
  personFill: { ios: 'person.fill', mci: 'account' },
  gear: { ios: 'gearshape.fill', mci: 'cog' },
  moon: { ios: 'moon.fill', mci: 'weather-night' },
  slider: { ios: 'slider.horizontal.3', mci: 'tune-variant' },
  filter: { ios: 'line.3.horizontal.decrease', mci: 'filter-variant' },
  building: { ios: 'building.2.fill', mci: 'city-variant' },
  pin: { ios: 'mappin', mci: 'map-marker' },
  pinCircle: { ios: 'mappin.circle.fill', mci: 'map-marker-radius' },
  fork: { ios: 'fork.knife', mci: 'silverware-fork-knife' },
  fuel: { ios: 'fuelpump.fill', mci: 'gas-station' },
  envelope: { ios: 'envelope.fill', mci: 'email' },
  doc: { ios: 'doc.text.fill', mci: 'file-document' },
  shield: { ios: 'lock.shield.fill', mci: 'shield-lock' },
  exit: { ios: 'rectangle.portrait.and.arrow.right', mci: 'logout' },
  trash: { ios: 'trash.fill', mci: 'delete' },
  ellipsis: { ios: 'ellipsis', mci: 'dots-horizontal' },
  checkmark: { ios: 'checkmark', mci: 'check' },
  warning: { ios: 'exclamationmark.triangle.fill', mci: 'alert' },
  info: { ios: 'info.circle', mci: 'information-outline' },
  compass: { ios: 'location.north.fill', mci: 'compass-outline' },
  traffic: { ios: 'car.2.fill', mci: 'car-multiple' },
  globe: { ios: 'globe.europe.africa.fill', mci: 'earth' },
} as const satisfies Record<string, { ios: SFSymbol; mci: Mci }>;

export type IconName = keyof typeof IKONLAR;

type Props = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /** Yalnız iOS SF Symbol ağırlığı; Apple Haritalar çoğunlukla `semibold`. */
  weight?: SymbolWeight;
};

export default function Icon({ name, size = 20, color, weight = 'semibold' }: Props) {
  const palet = useColors();
  const renk = color ?? palet.ink;
  const ikon = IKONLAR[name];
  const yedek = <MaterialCommunityIcons name={ikon.mci} size={size} color={renk} />;
  if (Platform.OS !== 'ios') return yedek;
  return (
    <SymbolView
      name={ikon.ios}
      size={size}
      tintColor={renk}
      weight={weight}
      fallback={yedek}
      accessible={false}
    />
  );
}
