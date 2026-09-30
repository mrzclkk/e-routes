import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import {
  Chip,
  CircleButton,
  IconCircle,
  ListRow,
  ListSection,
  SheetHeader,
  secimSor,
} from '@/components';
import { useSheet } from '@/screens/home/SheetContext';
import type { UseRoutePlannerResult } from '@/screens/home/useRoutePlanner';
import { compareRouteStations, formatDetourLabel } from '@/types';
import { colors, spacing, type as typeScale } from '@/theme';

type Sirala = 'progress' | 'detour' | 'power';
const SIRALAMA_ETIKETI: Record<Sirala, string> = {
  progress: 'Rota sırasına göre',
  detour: 'Sapmaya göre',
  power: 'Güce göre',
};

/**
 * Rota üzerindeki tüm istasyonlar (V2, spec "routeStations") —
 * `DirectionsPanel`'deki 3'lük önizlemenin tam listesi.
 */
export default function RouteStationsPanel({ planner }: { planner: UseRoutePlannerResult }) {
  const { dispatch } = useSheet();
  const [sirala, setSirala] = useState<Sirala>('progress');
  const { routeStations, routeStationsLoading, routeStationsError, addStopFromStation } = planner;

  const siraliListe = useMemo(
    () => [...routeStations].sort((a, b) => compareRouteStations(a, b, sirala)),
    [routeStations, sirala],
  );

  const siraSec = () =>
    secimSor(
      'Sırala',
      (['progress', 'detour', 'power'] as Sirala[]).map((s) => ({
        label: SIRALAMA_ETIKETI[s],
        onPress: () => setSirala(s),
      })),
    );

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="large"
        title="Rota Üzerindeki İstasyonlar"
        compactSubtitle={routeStationsLoading ? '' : `${siraliListe.length} istasyon`}
        onClose={() => dispatch({ type: 'pop' })}
      />
      <View style={styles.cipSatiri}>
        <Chip label={SIRALAMA_ETIKETI[sirala]} menu onPress={siraSec} />
      </View>
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        {routeStationsLoading ? (
          <View style={styles.durum}>
            <ActivityIndicator color={colors.inkSoft} />
          </View>
        ) : routeStationsError ? (
          <Text style={styles.hata}>{routeStationsError}</Text>
        ) : siraliListe.length === 0 ? (
          <Text style={styles.bos}>Rotanın kalanında istasyon görünmüyor.</Text>
        ) : (
          <ListSection>
            {siraliListe.map((r) => (
              <ListRow
                key={r.station.id}
                leading={
                  <IconCircle icon="bolt" tone={r.station.currentType === 'dc' ? 'dc' : 'ac'} />
                }
                title={r.station.name}
                subtitle={
                  formatDetourLabel(r.detour) +
                  (r.connectorMatch === 'match' ? ' · Aracına uygun' : '')
                }
                trailing={
                  <CircleButton
                    icon="plus"
                    iconColor={colors.brand}
                    accessibilityLabel={`${r.station.name} durağa ekle`}
                    onPress={() => addStopFromStation(r.station)}
                    size={32}
                  />
                }
              />
            ))}
          </ListSection>
        )}
      </BottomSheetScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { flex: 1 },
  cipSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  govde: { paddingTop: spacing.md, paddingBottom: spacing.xxxl * 2 },
  durum: { paddingVertical: spacing.xl, alignItems: 'center' },
  hata: {
    ...typeScale.subheadline,
    color: colors.danger,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  bos: { ...typeScale.subheadline, textAlign: 'center', paddingVertical: spacing.xl },
});
