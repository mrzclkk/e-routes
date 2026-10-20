import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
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
  SortableRows,
  TUTAMAC_GENISLIGI,
  TUTAMAC_YUKSEKLIGI,
  secimSor,
} from '@/components';
import { useStationFilters, useTomTomAttribution } from '@/hooks';
import { aktifFiltreSayisi } from '@/store/stationFilters';
import { useHome } from '@/screens/home/HomeContext';
import { hassasKonumIste, yaklasikKonumMu } from '@/screens/home/hassasKonum';
import { kartEtiketi } from '@/screens/home/map/rotaEtiketi';
import { useSheet } from '@/screens/home/SheetContext';
import type { UseRoutePlannerResult } from '@/screens/home/useRoutePlanner';
import { formatDetourLabel, formatDuration, type Station } from '@/types';
import { formatDistance } from '@/utils/geo';
import { radius, spacing } from '@/theme';
import { makeStyles, useColors, useTheme } from '@/theme/useTheme';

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

const KALDIR_DUGMESI = 32;
/** Tutamaç satırın üstüne biner (`SortableRows`); sağ kenarı kaldır düğmesinin solunda durur. */
const TUTAMAC_SAG_BOSLUK = spacing.lg + KALDIR_DUGMESI + spacing.xs;

/**
 * Durak satırının sağı: [tutamaç yeri][kaldır]. Tutamacın KENDİSİ burada değil,
 * `SortableRows`'un satır üstü katmanında (dokunuşu satıra sızmasın diye); burada
 * yalnız yerini boş bırakıyoruz. Varışta "kaldır" yok ama yeri boş — sütunlar
 * satırdan satıra kaymasın.
 */
function SatirDugmeleri({ ad, onKaldir }: { ad: string; onKaldir?: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.satirDugmeleri}>
      <View style={styles.tutamacYeri} />
      {onKaldir ? (
        <CircleButton
          icon="minus"
          iconColor={colors.danger}
          accessibilityLabel={`${ad} durağını kaldır`}
          onPress={onKaldir}
          size={KALDIR_DUGMESI}
        />
      ) : (
        <View style={styles.kaldirBos} />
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
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const navigation = useNavigation();
  const { dispatch } = useSheet();
  const { location, focusCoords } = useHome();
  // Önizlemedeki istasyon satırına dokunmak kartı açar (haritadaki pinle aynı yol:
  // `HomeScreen.istasyonAc`). Eskiden satırlar dokunulamıyordu, yalnız "+" vardı;
  // rota listesinden doluluk/fiyat/soket bakılamıyordu (2026-10-18 tarama).
  const istasyonAc = (station: Station) => {
    dispatch({ type: 'push', panel: { kind: 'station', station } });
    focusCoords(station.coords);
  };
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
  }, [selected]);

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
    uyariGoster(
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
              // Başlangıç elle seçildiyse (Avcılar gibi) sürüş ekranı rotayı konumdan
              // yeniden hesaplayıp EZMEZ, kullanıcı rotaya oturana kadar "Rotaya git".
              konumdan: origin === null,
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
    uyariGoster(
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

  /** Başlangıç "Konumunuz" (elle seçilmemiş) ve cihaz konumu henüz yok. */
  const baslangicYok = !origin && !location.coords;
  const onizlemeIstasyonlar = routeStations.slice(0, ROTA_UZERI_ONIZLEME);
  // Filtreler rota istasyonlarına da uygulanıyor (2026-10-18): liste filtre yüzünden
  // boşsa nedeni söylenir ve tek dokunuşla temizlenir (`StationListPanel` deseni).
  const filtreSayisi = useStationFilters(aktifFiltreSayisi);
  const filtreleriTemizle = useStationFilters((s) => s.clearFilters);
  // Çekmece kapalıyken başlığın altında görünür: harita açıkken de süre/mesafe/varış elde.
  const rotaOzeti =
    destination && selected && !loading && !error
      ? `${formatDuration(selected.durationSeconds)} · ${formatDistance(selected.distanceMeters)} · Varış ${varisSaati(simdi, selected.durationSeconds)}`
      : undefined;
  // Duraklar + varış tek sıralanabilir zincir (son satır varış).
  const zincir = destination ? [...stops, destination] : stops;

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="large"
        title="Yol Tarifi"
        // '' (özet yok): kompakt başlık özetli yerleşimde kalsın, rota gelince zıplamasın.
        compactSubtitle={rotaOzeti ?? ''}
        onClose={onClose}
      />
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
              // Takas edilecek başlangıç yoksa (konum da yok) düğme gizli.
              destination && !baslangicYok ? (
                <CircleButton
                  icon="swap"
                  accessibilityLabel="Başlangıç ve varışı takas et"
                  onPress={swap}
                  size={36}
                />
              ) : undefined
            }
          />
          <SortableRows
            data={zincir}
            keyOf={(d) => d.id}
            labelOf={(d) => d.name}
            // Varış yokken (rota yok) ya da tek nokta varken sıralanacak bir şey yok.
            enabled={Boolean(destination) && zincir.length > 1}
            onMove={moveWaypoint}
            handleInset={TUTAMAC_SAG_BOSLUK}
            renderRow={(d, i) =>
              destination && i === zincir.length - 1 ? (
                <ListRow
                  leading={<IconCircle icon="pin" tone="place" />}
                  title={d.name}
                  onPress={() =>
                    dispatch({ type: 'push', panel: { kind: 'search', mode: 'destination' } })
                  }
                  trailing={<SatirDugmeleri ad={d.name} />}
                />
              ) : (
                <ListRow
                  leading={<IconCircle icon="pin" tone="place" />}
                  title={d.name}
                  trailing={<SatirDugmeleri ad={d.name} onKaldir={() => removeStop(d.id)} />}
                />
              )
            }
          />
          {destination ? null : (
            <ListRow
              leading={<IconCircle icon="pin" tone="place" />}
              title="Varış noktası"
              onPress={() =>
                dispatch({ type: 'push', panel: { kind: 'search', mode: 'destination' } })
              }
            />
          )}
          <ListRow
            title="Durağa Ekle"
            tint
            leading={<IconCircle icon="plusCircle" tone="brand" />}
            onPress={() => dispatch({ type: 'push', panel: { kind: 'search', mode: 'addStop' } })}
          />
        </ListSection>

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
              // `origin` null = "Konumunuz" (en yaygın durum); eskiden yalnız elle
              // seçilmiş başlangıçta yeniden deniyordu, konumdan rotada düğme ölüydü.
              onPress={() => planner.setDestination(destination)}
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
                    <Text style={styles.etiket}>{kartEtiketi(r, i === 0)}</Text>
                  </View>
                  {secili ? (
                    <Button label="Başlat" size="lg" onPress={baslat} style={styles.baslatButonu} />
                  ) : null}
                </PressableScale>
              );
            })}
          </View>
        ) : baslangicYok ? (
          // Başlangıç "Konumunuz" ama konum yok (izin yok ya da ilk GPS sabiti
          // gelmedi): rota hesaplanamıyor. Eskiden panel burada boş kalıyordu.
          // Konum gelince rota kendiliğinden hesaplanır (`useRoutePlanner`).
          <ListSection>
            <ListRow
              leading={<IconCircle icon="location" tone="neutral" />}
              title="Konumun henüz alınamadı"
              subtitle="Rota için başlangıç noktası seçebilirsin."
              chevron
              onPress={() => dispatch({ type: 'push', panel: { kind: 'search', mode: 'origin' } })}
            />
          </ListSection>
        ) : null}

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
                    onPress={() => istasyonAc(r.station)}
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
            ) : filtreSayisi > 0 ? (
              <View style={styles.filtreBos}>
                <Text style={styles.bos}>Seçili filtrelerle eşleşen rota istasyonu yok.</Text>
                <Button
                  label="Filtreleri temizle"
                  variant="destructive"
                  onPress={filtreleriTemizle}
                  style={styles.temizle}
                />
              </View>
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

const useStyles = makeStyles((c, t) => ({
  kap: { flex: 1 },
  satirDugmeleri: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  tutamacYeri: { width: TUTAMAC_GENISLIGI, height: TUTAMAC_YUKSEKLIGI },
  kaldirBos: { width: KALDIR_DUGMESI, height: KALDIR_DUGMESI },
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
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rotaKartiSecili: { borderColor: c.brand },
  rotaKartiSol: { flex: 1, gap: 2 },
  etiket: { ...t.footnote, color: c.brand, fontWeight: '600', marginTop: 2 },
  baslatButonu: { paddingHorizontal: spacing.xl },
  bos: { ...t.subheadline, textAlign: 'center', paddingVertical: spacing.lg },
  filtreBos: { gap: spacing.sm, paddingBottom: spacing.lg },
  // `Button` kendi `alignSelf: 'flex-start'`ını getiriyor; üst kabın `alignItems`'ı onu ezemez.
  temizle: { alignSelf: 'center' },
  atif: { ...t.footnote, textAlign: 'center', marginTop: spacing.md },
}));
