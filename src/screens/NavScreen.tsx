import { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import { BottomDrawer, Button, MapControls, ManeuverBanner, StationListItem } from '@/components';
import { useNavGuide, useVehicles } from '@/hooks';
import { formatDuration, formatDetourLabel } from '@/types';
import type { RootStackParamList } from '@/navigation/types';
import type { Station } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

const NAV_ZOOM = 16;
const NAV_PITCH = 45;

function saat(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Sessiz canlı rehber (Spec 2B). Seçili rotayı param alır, yeniden
 * hesaplamaz. Kamera yöne döner, üstte manevra banner'ı, altta kalan/varış +
 * Çıkış; çekmeceyi çekince önümüzdeki istasyonlar (30 sn).
 */
export default function NavScreen() {
  useKeepAwake();
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Navigation'>>();
  const route = params.route;

  const { defaultVehicle } = useVehicles();
  const { height } = useWindowDimensions();
  const [cekmeceAcik, setCekmeceAcik] = useState(false);
  const [cikisSor, setCikisSor] = useState(false);
  const [takip, setTakip] = useState(true);
  const [acikId, setAcikId] = useState<string | null>(null);

  const guide = useNavGuide(route, defaultVehicle?.connectorTypes, cekmeceAcik);
  const mapRef = useRef<MapView>(null);

  // Takip kilidi açıkken kamerayı her guide değişiminde konuma + yöne taşı.
  // Render sırasında DEĞİL — `mapRef.current` bir yan etki, effect'e ait.
  useEffect(() => {
    if (!takip) return;
    mapRef.current?.animateCamera(
      { center: guide.snapped, heading: guide.heading, pitch: NAV_PITCH, zoom: NAV_ZOOM },
      { duration: 700 },
    );
    // `guide.snapped` her render'da yeni bir nesne — koordinatlarına bağlan,
    // yoksa her render kamerayı yeniden oynatır (gereksiz titreme).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [takip, guide.snapped.latitude, guide.snapped.longitude, guide.heading]);

  const ortala = useCallback(() => {
    setTakip(true);
    mapRef.current?.animateCamera(
      { center: guide.snapped, heading: guide.heading, pitch: NAV_PITCH, zoom: NAV_ZOOM },
      { duration: 300 },
    );
  }, [guide.snapped, guide.heading]);

  const zoomla = useCallback(async (d: number) => {
    const cam = await mapRef.current?.getCamera();
    if (cam) {
      mapRef.current?.animateCamera(
        { ...cam, zoom: (cam.zoom ?? NAV_ZOOM) + d },
        { duration: 200 },
      );
    }
  }, []);

  const bitir = useCallback(() => navigation.goBack(), [navigation]);
  const detaya = useCallback(
    (s: Station) => navigation.navigate('StationDetail', { station: s }),
    [navigation],
  );
  const kartiCevir = useCallback((s: Station) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAcikId((onceki) => (onceki === s.id ? null : s.id));
  }, []);

  const bar = height * 0.55;

  return (
    <View style={styles.dolu}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialCamera={{ center: route.points[0], heading: 0, pitch: NAV_PITCH, zoom: NAV_ZOOM }}
        mapPadding={{ top: 0, bottom: Math.round(bar), left: 0, right: 0 }}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        onPanDrag={() => setTakip(false)}
      >
        <Polyline coordinates={route.points} strokeColor={colors.brand} strokeWidth={6} />
      </MapView>

      <SafeAreaView style={styles.ust} edges={['top', 'left', 'right']} pointerEvents="box-none">
        {guide.phase === 'arrived' ? (
          <View style={styles.varis}>
            <Text style={typeScale.subtitle}>Vardınız</Text>
            <Button label="Bitir" onPress={bitir} style={styles.varisBtn} />
          </View>
        ) : (
          <ManeuverBanner maneuver={guide.nextManeuver} offRoute={guide.phase === 'offRoute'} />
        )}
      </SafeAreaView>

      <MapControls
        onRecenter={ortala}
        onZoomIn={() => void zoomla(1)}
        onZoomOut={() => void zoomla(-1)}
        style={styles.kontroller}
      />

      <BottomDrawer
        peekHeight={132}
        expandedHeight={Math.round(bar)}
        expanded={cekmeceAcik}
        onExpandedChange={setCekmeceAcik}
        peekLabel=""
      >
        <View style={styles.barGovde}>
          <View style={styles.barUst}>
            <View>
              <Text style={typeScale.title}>{formatDuration(guide.remainingSeconds)}</Text>
              <Text style={styles.barAlt}>
                {`${formatDistance(guide.remainingMeters)} · varış ${saat(guide.eta)}`}
              </Text>
            </View>
            <Button label="Çıkış" onPress={() => setCikisSor(true)} style={styles.cikis} />
          </View>

          {guide.stationsAhead.length === 0 ? (
            <Text style={styles.bos}>Rotanın kalanında istasyon görünmüyor.</Text>
          ) : (
            guide.stationsAhead.map((r) => (
              <StationListItem
                key={r.station.id}
                station={r.station}
                detourLabel={formatDetourLabel(r.detour)}
                connectorFit={r.connectorMatch === 'unknown' ? undefined : r.connectorMatch}
                expanded={acikId === r.station.id}
                onToggle={kartiCevir}
                onOpenDetail={detaya}
              />
            ))
          )}
          <Text style={styles.atif}>Sapma süreleri: © OpenStreetMap katkıcıları · OSRM</Text>
        </View>
      </BottomDrawer>

      {cikisSor ? (
        <View style={styles.overlay}>
          <View style={styles.onayKart}>
            <Text style={typeScale.subtitle}>Navigasyonu bitir?</Text>
            <View style={styles.onayBtnlar}>
              <Button
                label="Vazgeç"
                variant="secondary"
                onPress={() => setCikisSor(false)}
                style={styles.onayBtn}
              />
              <Button label="Bitir" onPress={bitir} style={styles.onayBtn} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.paper },
  ust: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  varis: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  varisBtn: { minWidth: 96 },
  kontroller: { position: 'absolute', right: spacing.lg, top: '38%' },
  barGovde: { paddingHorizontal: spacing.xl },
  barUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barAlt: { ...typeScale.small, marginTop: spacing.xs },
  cikis: { backgroundColor: colors.danger, borderColor: colors.danger, minWidth: 96 },
  bos: { ...typeScale.small, marginTop: spacing.md },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  onayKart: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  onayBtnlar: { flexDirection: 'row', gap: spacing.md },
  onayBtn: { flex: 1 },
});
