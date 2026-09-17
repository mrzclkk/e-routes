import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetView } from '@gorhom/bottom-sheet';
import { IconCircle, ListRow, ListSection, LoadingOverlay, SheetHeader } from '@/components';
import { useVehicles } from '@/hooks';
import { env } from '@/config/env';
import HomeMap from '@/screens/home/HomeMap';
import { HomeProvider, useHome } from '@/screens/home/HomeContext';
import MapChrome from '@/screens/home/MapChrome';
import MapSheet from '@/screens/home/MapSheet';
import { SheetProvider, useSheet } from '@/screens/home/SheetContext';
import HomePanel from '@/screens/home/panels/HomePanel';
import PlacePanel from '@/screens/home/panels/PlacePanel';
import SearchPanel from '@/screens/home/panels/SearchPanel';
import StationPanel from '@/screens/home/panels/StationPanel';
import StationLayer from '@/screens/home/map/StationLayer';
import type { PanelEntry } from '@/utils/sheetPanels';
import type { Station } from '@/types';
import { colors, spacing, type as typeScale } from '@/theme';

/**
 * V2 tek ana ekran (spec K4): tam ekran harita + yüzen kontroller + tek kalıcı
 * alt sayfa. v1'in Harita / İstasyonlar / Rota / Profil sekmelerinin bütün
 * işlevi bu ekranın sayfa panellerine ve modal sayfalara taşındı.
 */
export default function HomeScreen() {
  // Anahtar olmadan derlenmişse Google Maps SDK'sı binary'de yok; haritayı
  // yine de çizersek uygulama çöker. `.env` olmayan yeni klonda en sık durum.
  if (!env.googleMapsConfigured) return <HaritaYapilandirilmamis />;
  return (
    <HomeProvider>
      <SheetProvider>
        <HomeIcerik />
      </SheetProvider>
    </HomeProvider>
  );
}

/** Henüz yazılmamış paneller için geçici gövde (B4–B8 dolduruyor). */
function GeciciPanel({ baslik }: { baslik: string }) {
  const { dispatch } = useSheet();
  return (
    <BottomSheetView>
      <SheetHeader layout="large" title={baslik} onClose={() => dispatch({ type: 'pop' })} />
    </BottomSheetView>
  );
}

function HomeIcerik() {
  const insets = useSafeAreaInsets();
  const { location, setTrackingMode, focusCoords } = useHome();
  const { top, dispatch, metrics } = useSheet();
  const { defaultVehicle } = useVehicles();

  // Kullanıcı haritayı elle kaydırdı: takip kapanır, sayfa Apple gibi iner
  // (ana sayfa/aramada kapsüle, kartta büyükse ortaya). `onPanDrag` her karede
  // geliyor; reducer aynı durumu aynı nesneyle döndürdüğü için yeniden çizim yok.
  const haritaKaydirildi = useCallback(() => {
    setTrackingMode('none');
    dispatch({ type: 'mapGesture' });
  }, [dispatch, setTrackingMode]);

  // B6'ya kadar geçici: yol tarifi paneli açılır, varış B6'da planlayıcıya yazılır.
  const yolTarifi = useCallback(() => {
    dispatch({ type: 'push', panel: { kind: 'directions' } });
  }, [dispatch]);

  const istasyonAc = useCallback(
    (station: Station) => {
      dispatch({ type: 'push', panel: { kind: 'station', station } });
      focusCoords(station.coords);
    },
    [dispatch, focusCoords],
  );

  // Harita üstündeki istasyon katmanı: kategori paneli açıksa o kategoriye
  // süzülmüş, değilse 'all' (yalnızca kullanıcının filtreleri — B7).
  const haritaKategorisi = top.panel.kind === 'category' ? top.panel.category : 'all';
  const seciliIstasyonId = top.panel.kind === 'station' ? top.panel.station.id : null;

  const renderPanel = useCallback(
    (entry: PanelEntry) => {
      switch (entry.panel.kind) {
        case 'home':
          return <HomePanel />;
        case 'search':
          return <SearchPanel mode={entry.panel.mode} />;
        case 'station':
          return <StationPanel station={entry.panel.station} onDirections={yolTarifi} />;
        case 'place':
          return <PlacePanel place={entry.panel.place} onDirections={yolTarifi} />;
        default:
          return <GeciciPanel baslik={entry.panel.kind} />;
      }
    },
    [yolTarifi],
  );

  // İzin durumu okunana kadar bekliyoruz: kart "izin gerekli" deyip sonra
  // kaybolmasın.
  if (location.status === 'checking') {
    return (
      <View style={styles.dolu}>
        <LoadingOverlay visible label="Konum kontrol ediliyor…" />
      </View>
    );
  }

  // Haritanın açıkta kalan dikdörtgeni: Google logosu ve her ortalama buna göre.
  // Büyük basamakta ORTA yükseklik veriliyor — logo sayfanın arkasında kalabilir,
  // ortada asılı kalmasın (v1 `mapPadding` kuralı, kararlar.md).
  const altPay = top.detent === 'collapsed' ? metrics.snapPoints[0] : metrics.snapPoints[1];

  return (
    <View style={styles.dolu}>
      <HomeMap
        padding={{ top: insets.top, right: 0, bottom: altPay, left: 0 }}
        onPanStart={haritaKaydirildi}
      >
        <StationLayer
          category={haritaKategorisi}
          vehicleConnectors={defaultVehicle?.connectorTypes}
          selectedStationId={seciliIstasyonId}
          onSelectStation={istasyonAc}
        />
      </HomeMap>
      <MapChrome status={null} />
      <MapSheet renderPanel={renderPanel} />
    </View>
  );
}

function HaritaYapilandirilmamis() {
  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <View style={styles.govde}>
        <SheetHeader layout="large" title="Harita yapılandırılmamış" />
        <Text style={typeScale.bodySoft}>
          Google Maps anahtarı olmadan derlendiği için harita gösterilemiyor.
        </Text>
        <ListSection footer="Anahtar derleme zamanında okunuyor; sunucuyu yeniden başlatmak yetmez.">
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="1. .env.example dosyasını .env olarak kopyala"
            titleLines={2}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="2. GOOGLE_MAPS_API_KEY_IOS satırını doldur"
            titleLines={2}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="3. npm run ios ile yeniden derle"
            titleLines={2}
          />
        </ListSection>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.groupedBackground },
  govde: { paddingHorizontal: spacing.lg, gap: spacing.lg },
});
