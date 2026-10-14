import { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useBottomSheetScrollableCreator } from '@gorhom/bottom-sheet';
import {
  Chip,
  CircleButton,
  IconCircle,
  ListRow,
  ListSectionItem,
  SheetHeader,
  secimSor,
} from '@/components';
import { useSheet } from '@/screens/home/SheetContext';
import type { UseRoutePlannerResult } from '@/screens/home/useRoutePlanner';
import { compareRouteStations, formatDetourLabel, type RouteStation, type Station } from '@/types';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Sirala = 'progress' | 'detour' | 'power';
const SIRALAMA_ETIKETI: Record<Sirala, string> = {
  progress: 'Rota sırasına göre',
  detour: 'Sapmaya göre',
  power: 'Güce göre',
};

/** Tek satır — `memo`, bkz. `StationListPanel` `IstasyonSatiri`. */
const RotaIstasyonSatiri = memo(function RotaIstasyonSatiri({
  r,
  first,
  last,
  onAdd,
}: {
  r: RouteStation;
  first: boolean;
  last: boolean;
  onAdd: (station: Station) => void;
}) {
  const colors = useColors();
  return (
    <ListSectionItem first={first} last={last}>
      <ListRow
        first={first}
        leading={<IconCircle icon="bolt" tone={r.station.currentType === 'dc' ? 'dc' : 'ac'} />}
        title={r.station.name}
        subtitle={
          formatDetourLabel(r.detour) + (r.connectorMatch === 'match' ? ' · Aracına uygun' : '')
        }
        trailing={
          <CircleButton
            icon="plus"
            iconColor={colors.brand}
            accessibilityLabel={`${r.station.name} durağa ekle`}
            onPress={() => onAdd(r.station)}
            size={32}
          />
        }
      />
    </ListSectionItem>
  );
});

const anahtarCikar = (r: RouteStation) => r.station.id;

/**
 * Rota üzerindeki tüm istasyonlar (V2, spec "routeStations") —
 * `DirectionsPanel`'deki 3'lük önizlemenin tam listesi.
 */
export default function RouteStationsPanel({ planner }: { planner: UseRoutePlannerResult }) {
  const styles = useStyles();
  const kaydirmaBileseni = useBottomSheetScrollableCreator();
  const colors = useColors();
  const { dispatch } = useSheet();
  const [sirala, setSirala] = useState<Sirala>('progress');
  const { routeStations, routeStationsLoading, routeStationsError, addStopFromStation } = planner;

  const siraliListe = useMemo(
    () => [...routeStations].sort((a, b) => compareRouteStations(a, b, sirala)),
    [routeStations, sirala],
  );

  const sonIndeks = siraliListe.length - 1;
  const satirCiz = useCallback<ListRenderItem<RouteStation>>(
    ({ item, index }) => (
      <RotaIstasyonSatiri
        r={item}
        first={index === 0}
        last={index === sonIndeks}
        onAdd={addStopFromStation}
      />
    ),
    [sonIndeks, addStopFromStation],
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
      {/* Sanal liste — uzun rotada koridor yüzlerce istasyon (bkz. StationListPanel). */}
      <FlashList
        // gorhom'un kendi `BottomSheetFlashList`'i kullanımdan kalktı (uyarı veriyordu);
        // aynı işi görüyor: kaydırma bileşeni çekmeceyle konuşan ScrollView.
        renderScrollComponent={kaydirmaBileseni}
        data={routeStationsLoading || routeStationsError ? [] : siraliListe}
        keyExtractor={anahtarCikar}
        renderItem={satirCiz}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
        ListEmptyComponent={
          routeStationsLoading ? (
            <View style={styles.durum}>
              <ActivityIndicator color={colors.inkSoft} />
            </View>
          ) : routeStationsError ? (
            <Text style={styles.hata}>{routeStationsError}</Text>
          ) : (
            <Text style={styles.bos}>Rotanın kalanında istasyon görünmüyor.</Text>
          )
        }
      />
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { flex: 1 },
  cipSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  govde: { paddingTop: spacing.md, paddingBottom: spacing.xxxl * 2 },
  durum: { paddingVertical: spacing.xl, alignItems: 'center' },
  hata: {
    ...t.subheadline,
    color: c.danger,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  bos: { ...t.subheadline, textAlign: 'center', paddingVertical: spacing.xl },
}));
