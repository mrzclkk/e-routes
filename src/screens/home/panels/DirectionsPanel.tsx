import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import {
  Button,
  Chip,
  CircleButton,
  IconCircle,
  ListRow,
  ListSection,
  PressableScale,
  SectionHeader,
  SheetHeader,
  secimSor,
} from '@/components';
import { useTomTomAttribution } from '@/hooks';
import { useHome } from '@/screens/home/HomeContext';
import { hassasKonumIste, yaklasikKonumMu } from '@/screens/home/hassasKonum';
import { useSheet } from '@/screens/home/SheetContext';
import type { UseRoutePlannerResult } from '@/screens/home/useRoutePlanner';
import { formatDetourLabel, formatDuration } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

/** Rota önizlemesinde varış saati — Apple'ın "Varış 16:25" satırı. */
function varisSaati(nowMs: number, seconds: number): string {
  return new Date(nowMs + seconds * 1000).toLocaleTimeString('tr', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const ROTA_UZERI_ONIZLEME = 3;

type Props = {
  planner: UseRoutePlannerResult;
  corridorVisible: boolean;
  onToggleCorridor: () => void;
  /** ✕ — rotayı da siler. `HomeScreen`'de: Android geri tuşu aynı yolu kullanıyor. */
  onClose: () => void;
};

const SIRA_DUGMESI = 32;

/**
 * Durak satırının sağındaki [yukarı][aşağı][kaldır] üçlüsü. Üç yuva HER ZAMAN
 * yer tutuyor (olmayan düğmenin yerine boşluk): ilk satırda "yukarı", varışta
 * "aşağı/kaldır" olmayınca sütunlar satırdan satıra kaymasın. Sürükle-bırak
 * bilerek yok: çekmecenin kendi kaydırma/sürükleme hareketiyle çakışıyor.
 */
function SiraKontrolu({
  ad,
  onYukari,
  onAsagi,
  onKaldir,
}: {
  ad: string;
  onYukari?: () => void;
  onAsagi?: () => void;
  onKaldir?: () => void;
}) {
  return (
    <View style={styles.siraKontrolu}>
      {onYukari ? (
        <CircleButton
          icon="chevronUp"
          accessibilityLabel={`${ad} noktasını yukarı taşı`}
          onPress={onYukari}
          size={SIRA_DUGMESI}
        />
      ) : (
        <View style={styles.siraBos} />
      )}
      {onAsagi ? (
        <CircleButton
          icon="chevronDown"
          accessibilityLabel={`${ad} noktasını aşağı taşı`}
          onPress={onAsagi}
          size={SIRA_DUGMESI}
        />
      ) : (
        <View style={styles.siraBos} />
      )}
      {onKaldir ? (
        <CircleButton
          icon="minus"
          iconColor={colors.danger}
          accessibilityLabel={`${ad} durağını kaldır`}
          onPress={onKaldir}
          size={SIRA_DUGMESI}
        />
      ) : (
        <View style={styles.siraBos} />
      )}
    </View>
  );
}

/**
 * Yol tarifi paneli (V2, spec "directions"): durak kartı, araç/istasyon
 * çipleri, rota kartları, rota üstü istasyonlar önizlemesi. ODbL atfı
 * zorunlu (kararlar.md → rota gösteren her yüzey).
 */
export default function DirectionsPanel({
  planner,
  corridorVisible,
  onToggleCorridor,
  onClose,
}: Props) {
  const navigation = useNavigation();
  const { dispatch } = useSheet();
  const { location } = useHome();
  const tomtomAtfi = useTomTomAttribution();
  const {
    origin,
    destination,
    stops,
    routes,
    selected,
    loading,
    error,
    routeStations,
    routeStationsLoading,
    originLabel,
    vehicles,
    effectiveVehicle,
    setVehicleOverride,
    swap,
    removeStop,
    moveWaypoint,
    select,
  } = planner;

  // `Date.now()` render sırasında OKUNMAZ (React Compiler saflık kuralı) —
  // tembel `useState` başlatıcısı bir istisna (yalnız bir kez çalışır); rota
  // değişince tazelemek effect + setTimeout ile (v1 `useNavGuide` deseni,
  // senkron effect-içi `setState` de saflık kuralına takılıyor).
  const [simdi, setSimdi] = useState(() => Date.now());
  useEffect(() => {
    const id = setTimeout(() => setSimdi(Date.now()), 0);
    return () => clearTimeout(id);
  }, [selected?.id]);

  const aracSec = () => {
    if (vehicles.length === 0) return;
    secimSor(
      'Araç seç',
      [
        { label: 'Hesap varsayılanı', onPress: () => setVehicleOverride(null) },
        ...vehicles.map((v) => ({
          label: `${v.make} ${v.model}`,
          onPress: () => setVehicleOverride(v),
        })),
      ],
      'Bu seçim yalnızca bu rota için geçerli.',
    );
  };

  const guvenlikSor = () => {
    if (!selected) return;
    Alert.alert(
      'Sürüş güvenliği',
      'Trafik kurallarına uy ve sürüş sırasında telefonu kullanma. Rota ve istasyon bilgileri değişebilir.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Navigasyonu başlat',
          onPress: () =>
            navigation.navigate('Navigation', {
              route: selected,
              waypoints: stops.map((d) => ({ id: d.id, coords: d.coords })),
              destinationId: destination?.id,
            }),
        },
      ],
    );
  };

  // Yaklaşık konumla (S6) sürüş bozuk çalışır: ~1–3 km'lik kayma "rotadan
  // çıktın"ı sürekli tetikler, rota durmadan yeniden hesaplanır. Hassas konum
  // olmadan sürüşe geçilmez. İzin hiç yoksa bugünkü yol: NavScreen'in
  // "Konum gerekli" kartı.
  const baslat = () => {
    if (!selected) return;
    if (!yaklasikKonumMu(location)) {
      guvenlikSor();
      return;
    }
    Alert.alert(
      'Navigasyon için tam konum gerekli',
      'Yaklaşık konumla dönüşler ve “rotadan çıktın” uyarısı doğru çalışmaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Tam konumu aç',
          onPress: () =>
            void hassasKonumIste(location).then((hassas) => {
              if (hassas) guvenlikSor();
            }),
        },
      ],
    );
  };

  const onizlemeIstasyonlar = routeStations.slice(0, ROTA_UZERI_ONIZLEME);

  return (
    <View style={styles.kap}>
      <SheetHeader layout="large" title="Yol Tarifi" onClose={onClose} />
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        <ListSection>
          <ListRow
            first
            leading={<IconCircle icon="locationFill" tone="brand" />}
            title={originLabel}
            onPress={() => dispatch({ type: 'push', panel: { kind: 'search', mode: 'origin' } })}
            trailing={
              destination ? (
                <CircleButton
                  icon="swap"
                  accessibilityLabel="Başlangıç ve varışı takas et"
                  onPress={swap}
                  size={36}
                />
              ) : undefined
            }
          />
          {stops.map((durak, i) => (
            <ListRow
              key={durak.id}
              leading={<IconCircle icon="pin" tone="place" />}
              title={durak.name}
              trailing={
                <SiraKontrolu
                  ad={durak.name}
                  // Varış yokken taşıma anlamsız (`moveWaypoint` çıkıyor): düğmeler
                  // dokununca sessizce hiçbir şey yapmasın diye hiç çıkmıyor.
                  onYukari={destination && i > 0 ? () => moveWaypoint(i, -1) : undefined}
                  onAsagi={destination ? () => moveWaypoint(i, 1) : undefined}
                  onKaldir={() => removeStop(durak.id)}
                />
              }
            />
          ))}
          <ListRow
            leading={<IconCircle icon="pin" tone="place" />}
            title={destination?.name ?? 'Varış noktası'}
            onPress={() =>
              dispatch({ type: 'push', panel: { kind: 'search', mode: 'destination' } })
            }
            trailing={
              // Sıralanacak bir şey yoksa (durak yok) denetim hiç çıkmıyor.
              destination && stops.length > 0 ? (
                <SiraKontrolu
                  ad={destination.name}
                  onYukari={() => moveWaypoint(stops.length, -1)}
                />
              ) : undefined
            }
          />
          <ListRow
            title="Durağa Ekle"
            tint
            leading={<IconCircle icon="plusCircle" tone="brand" />}
            onPress={() => dispatch({ type: 'push', panel: { kind: 'search', mode: 'addStop' } })}
          />
        </ListSection>

        <View style={styles.cipSatiri}>
          {vehicles.length > 0 ? (
            <Chip
              label={`Araç: ${effectiveVehicle ? `${effectiveVehicle.make} ${effectiveVehicle.model}` : 'Seç'}`}
              menu
              onPress={aracSec}
            />
          ) : null}
          <Chip
            label="Rota üstü istasyonlar"
            selected={corridorVisible}
            icon="bolt"
            onPress={onToggleCorridor}
          />
        </View>

        {!destination ? null : loading ? (
          <View style={styles.durum}>
            <ActivityIndicator color={colors.inkSoft} />
          </View>
        ) : error ? (
          <ListSection>
            <ListRow title={error} titleLines={3} />
            <ListRow
              title="Tekrar dene"
              tint
              onPress={() => {
                if (origin && destination) void planner.setDestination(destination);
              }}
            />
          </ListSection>
        ) : routes.length > 0 ? (
          <View style={styles.rotaKartlari}>
            {routes.map((r, i) => {
              const secili = r.id === selected?.id;
              return (
                <PressableScale
                  key={r.id}
                  feedback="row"
                  haptic={false}
                  accessibilityRole="button"
                  accessibilityState={{ selected: secili }}
                  onPress={() => select(r.id)}
                  style={[styles.rotaKarti, secili && styles.rotaKartiSecili]}
                >
                  <View style={styles.rotaKartiSol}>
                    <Text style={typeScale.title2}>{formatDuration(r.durationSeconds)}</Text>
                    <Text style={typeScale.subheadline}>
                      Varış {varisSaati(simdi, r.durationSeconds)} ·{' '}
                      {formatDistance(r.distanceMeters)}
                    </Text>
                    <Text style={styles.etiket}>{i === 0 ? 'En hızlı' : 'Alternatif'}</Text>
                  </View>
                  {secili ? (
                    <Button label="Başlat" size="lg" onPress={baslat} style={styles.baslatButonu} />
                  ) : null}
                </PressableScale>
              );
            })}
          </View>
        ) : null}

        {selected ? (
          <>
            <SectionHeader
              title="Rota üzerindeki istasyonlar"
              onPress={() => dispatch({ type: 'push', panel: { kind: 'routeStations' } })}
            />
            {routeStationsLoading ? (
              <View style={styles.durum}>
                <ActivityIndicator color={colors.inkSoft} />
              </View>
            ) : onizlemeIstasyonlar.length > 0 ? (
              <ListSection>
                {onizlemeIstasyonlar.map((r) => (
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
                        onPress={() => planner.addStopFromStation(r.station)}
                        size={32}
                      />
                    }
                  />
                ))}
              </ListSection>
            ) : (
              <Text style={styles.bos}>Rotanın kalanında istasyon görünmüyor.</Text>
            )}
          </>
        ) : null}

        {selected ? (
          <Text style={styles.atif}>Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM</Text>
        ) : null}
        {routeStations.some((r) => r.station.source === 'tomtom') ? (
          <Text style={styles.atif}>{tomtomAtfi}</Text>
        ) : null}
      </BottomSheetScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { flex: 1 },
  siraKontrolu: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  siraBos: { width: SIRA_DUGMESI, height: SIRA_DUGMESI },
  govde: { paddingBottom: spacing.xxxl * 2, gap: spacing.sm },
  // `flexWrap`: "Araç: ..." + "Rota üstü istasyonlar" ikisi bir arada dar
  // ekranda (ya da uzun araç adında) satır genişliğini aşıyordu — çipler
  // sarmıyordu, ikincisi sağ kenardan taşıp kırpılıyordu.
  cipSatiri: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  durum: { paddingVertical: spacing.xl, alignItems: 'center' },
  rotaKartlari: { gap: spacing.sm, marginTop: spacing.md },
  rotaKarti: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rotaKartiSecili: { borderColor: colors.brand },
  rotaKartiSol: { flex: 1, gap: 2 },
  etiket: { ...typeScale.footnote, color: colors.brand, fontWeight: '600', marginTop: 2 },
  baslatButonu: { paddingHorizontal: spacing.xl },
  bos: { ...typeScale.subheadline, textAlign: 'center', paddingVertical: spacing.lg },
  atif: { ...typeScale.footnote, textAlign: 'center', marginTop: spacing.md },
});
