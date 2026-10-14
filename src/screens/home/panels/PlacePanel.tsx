import { View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import {
  ActionTile,
  ListRow,
  ListSection,
  SectionHeader,
  SheetHeader,
  secimSor,
} from '@/components';
import { mapAppOptions, openDirections, type PlaceResult } from '@/services';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import { distanceMeters, formatDistance } from '@/utils/geo';
import { spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

type Props = {
  place: PlaceResult;
  /** Yol tarifi — `HomeScreen` planlayıcıya bağlar (B6). */
  onDirections: (place: PlaceResult) => void;
};

/**
 * Gidilecek yer kartı (V2, spec "place"): Yol tarifi · Yakındaki istasyonlar ·
 * Haritalarda aç. Aramadan ya da haritaya uzun basınca açılır.
 */
export default function PlacePanel({ place, onDirections }: Props) {
  const styles = useStyles();
  const { location } = useHome();
  const { dispatch } = useSheet();
  const mesafe = location.coords ? distanceMeters(location.coords, place.coords) : null;

  const haritalardaAc = () =>
    secimSor(
      'Yol tarifini aç',
      mapAppOptions().map((secenek) => ({
        label: secenek.label,
        onPress: () => {
          void openDirections(secenek.id, place.coords, place.name).then((acildi) => {
            if (!acildi) uyariGoster('Açılamadı', 'Uygulama kaldırılmış olabilir, diğerini dene.');
          });
        },
      })),
    );

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="centered"
        title={place.name}
        subtitle={place.address || undefined}
        onClose={() => dispatch({ type: 'pop' })}
      />
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        <View style={styles.karolar}>
          <ActionTile
            icon="car"
            label={mesafe !== null ? formatDistance(mesafe) : 'Yol tarifi'}
            accessibilityLabel="Yol tarifi"
            variant="primary"
            onPress={() => onDirections(place)}
          />
          <ActionTile
            icon="bolt"
            label="Yakındaki istasyonlar"
            onPress={() =>
              dispatch({
                type: 'push',
                panel: { kind: 'category', category: 'all', center: place.coords },
              })
            }
          />
          <ActionTile icon="map" label="Haritalarda aç" onPress={haritalardaAc} />
        </View>

        <SectionHeader title="Ayrıntılar" />
        <ListSection>
          {place.address ? <ListRow title="Adres" subtitle={place.address} /> : null}
          {mesafe !== null ? <ListRow title="Uzaklık" value={formatDistance(mesafe)} /> : null}
          <ListRow
            title="Koordinat"
            value={`${place.coords.latitude.toFixed(5)}, ${place.coords.longitude.toFixed(5)}`}
          />
        </ListSection>
      </BottomSheetScrollView>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  kap: { flex: 1 },
  govde: { paddingBottom: spacing.xxxl * 2 },
  karolar: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
}));
