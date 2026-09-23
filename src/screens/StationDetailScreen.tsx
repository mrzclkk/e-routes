import { ScrollView, StyleSheet } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { SheetHeader, StationDetailContent } from '@/components';
import { useLocation } from '@/hooks';
import type { RootStackParamList } from '@/navigation/types';
import { distanceMeters } from '@/utils/geo';
import { distinctOperator } from '@/utils/text';
import { colors, spacing } from '@/theme';

/**
 * İstasyon detayı — native iOS sayfası (V2). Yalnız sürüş ekranından açılıyor;
 * ana ekranda aynı içerik alt sayfanın istasyon panelinde. İçerik ortak
 * (`StationDetailContent`), yalnız kap farklı. Sürüşte zaten bir rota var —
 * "Yol tarifi" karosu gösterilmez.
 */
export default function StationDetailScreen() {
  const navigation = useNavigation();
  const { station } = useRoute<RouteProp<RootStackParamList, 'StationDetail'>>().params;
  const { coords } = useLocation();

  return (
    <ScrollView style={styles.dolu} contentContainerStyle={styles.icerik}>
      <SheetHeader
        layout="centered"
        title={station.name}
        subtitle={distinctOperator(station) ?? undefined}
        onClose={() => navigation.goBack()}
      />
      <StationDetailContent
        station={station}
        distanceM={coords ? distanceMeters(coords, station.coords) : null}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.groupedBackground },
  icerik: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl },
});
