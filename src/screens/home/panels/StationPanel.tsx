import { View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { SheetHeader, StationDetailContent } from '@/components';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import { stationTiers } from '@/store/stationFilters';
import type { Station } from '@/types';
import { distanceMeters } from '@/utils/geo';
import { distinctOperator } from '@/utils/text';
import { spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

/** "DC + HPC · 180 kW · ZES" — kart başlığının alt satırı. */
function altBaslik(station: Station): string {
  return [
    // İstasyonun barındırdığı BÜTÜN türler; hiçbiri bilinmiyorsa satırda yer almaz.
    stationTiers(station)
      .map((t) => t.toUpperCase())
      .join(' + ') || null,
    station.maxPowerKw !== null ? `${Math.round(station.maxPowerKw)} kW` : null,
    distinctOperator(station),
  ]
    .filter(Boolean)
    .join(' · ');
}

type Props = {
  station: Station;
  /** Yol tarifi — `HomeScreen` planlayıcıya bağlar (B6). */
  onDirections: (station: Station) => void;
  /** Bir rota varken verilir: "Durağa ekle" karosu (`HomeScreen` planlayıcıya bağlar). */
  durak?: { eklendi: boolean; onEkle: () => void };
};

/**
 * İstasyon kartı paneli (V2) — Apple yer kartı: ortada ad + alt satır, sağda
 * ✕; altında eylem karoları ve bölümler. Orta basamakta açılır, yukarı
 * çekilince tamamı okunur.
 */
export default function StationPanel({ station, onDirections, durak }: Props) {
  const styles = useStyles();
  const { location } = useHome();
  const { dispatch } = useSheet();
  const mesafe = location.coords ? distanceMeters(location.coords, station.coords) : null;

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="centered"
        title={station.name}
        subtitle={altBaslik(station) || undefined}
        onClose={() => dispatch({ type: 'pop' })}
      />
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        <StationDetailContent
          station={station}
          distanceM={mesafe}
          onDirections={() => onDirections(station)}
          durak={durak}
        />
      </BottomSheetScrollView>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  kap: { flex: 1 },
  govde: { paddingBottom: spacing.xxxl * 2 },
}));
