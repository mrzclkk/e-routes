import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  Card,
  DestinationBar,
  MapControls,
  RoutePlanSheet,
  RouteStationList,
  SearchField,
  StationPin,
} from '@/components';
import {
  useAreaStations,
  useLocation,
  usePlaceSearch,
  useRouteStations,
  useRoutes,
  useVehicles,
} from '@/hooks';
import type { PlaceResult } from '@/services';
import type { TabParamList } from '@/navigation/types';
import type { Coords, Station } from '@/types';
import { env } from '@/config/env';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

/**
 * Rota haritaya sığdırılırken kenarlarda bırakılan boşluk. Aynı değer
 * `mapPadding` olarak da veriliyor: hedef kutusu üstte, özet çekmecesi altta
 * haritanın ÜSTÜNDE durduğu için ortalama açıkta kalan alana göre yapılmalı.
 */
const HARITA_KENARI = { top: 150, right: 24, bottom: 240, left: 24 };

/** Başlangıç da konum da yokken haritanın açılacağı yer. */
const TURKIYE_MERKEZI = { latitude: 39.0, longitude: 35.0 };

type Gorunum = 'harita' | 'liste';
/** Hangi arama kutusunun sonuç listesi açık. */
type AktifKutu = 'baslangic' | 'varis' | null;

export default function RouteScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<TabParamList, 'Route'>>();
  const { coords } = useLocation();
  const { routes, selected, loading, error, search, select, clear } = useRoutes();
  // Seçili aracın soketleri koridor listesinde "aracına uygun" rozetini ve
  // uyuşmayan istasyonların soluk gösterimini besliyor. Araç yoksa nötr.
  const { defaultVehicle } = useVehicles();
  // Rota seçilmeden istek atılmıyor; koridor taraması tek çağrıda onlarca arama.
  const {
    stations: rotaIstasyonlari,
    loading: istasyonlarYukleniyor,
    error: istasyonHatasi,
  } = useRouteStations(selected, defaultVehicle?.connectorTypes);

  const [gorunum, setGorunum] = useState<Gorunum>('harita');
  /** Rota varken "Konumunuz" satırına dokunulunca başlangıç arama alanı açılır. */
  const [baslangicDuzenle, setBaslangicDuzenle] = useState(false);

  // Rota seçilmeden önce harita boş kalmasın: Harita sekmesindeki gibi
  // çerçevedeki istasyonlar gösteriliyor (`stationStore` önbelleğinden, ağ
  // isteği yok). Rota seçilince yerini koridor istasyonları alıyor.
  const [cerceve, setCerceve] = useState<Region | null>(null);
  const { stations: cevredekiIstasyonlar } = useAreaStations(selected ? null : cerceve);

  const mapRef = useRef<MapView>(null);

  // İki bağımsız arama kutusu, aynı davranış -- ikisi de `usePlaceSearch`'ten.
  const baslangicArama = usePlaceSearch(coords);
  const varisArama = usePlaceSearch(coords);
  const [aktifKutu, setAktifKutu] = useState<AktifKutu>(null);

  const baslangicKoordinati: Coords | null = baslangicArama.selected?.coords ?? coords ?? null;
  const varis = varisArama.selected;
  /** Başlangıç düzenleme yalnız rota varken anlamlı. */
  const duzenleAktif = baslangicDuzenle && !!selected;

  // Seçili rota değiştiğinde haritayı ona sığdır.
  useEffect(() => {
    if (!selected || selected.points.length === 0) return;
    mapRef.current?.fitToCoordinates(selected.points, {
      edgePadding: HARITA_KENARI,
      animated: true,
    });
  }, [selected, gorunum]);

  /**
   * Rotayı hesapla. İki uçtan biri eksikse hiçbir şey yapmıyor.
   *
   * Effect DEĞİL, olay işleyicisi: `coords` canlı konumla değiştiği için
   * effect'e bağlansaydı kullanıcı yürüdükçe rota tekrar tekrar hesaplanırdı.
   */
  const rotayiHesapla = useCallback(
    async (bas: Coords | null, hedef: PlaceResult | null) => {
      if (!bas || !hedef) return;
      await search(bas, hedef.coords);
    },
    [search],
  );

  const varisSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setAktifKutu(null);
      varisArama.select(yer);
      await rotayiHesapla(baslangicKoordinati, yer);
    },
    [varisArama, baslangicKoordinati, rotayiHesapla],
  );

  const baslangicSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setAktifKutu(null);
      setBaslangicDuzenle(false);
      baslangicArama.select(yer);
      // Varış zaten seçiliyse rotayı yeni başlangıca göre yeniden hesapla.
      await rotayiHesapla(yer.coords, varis);
    },
    [baslangicArama, varis, rotayiHesapla],
  );

  /** Başlangıç ve varışı takas et, rotayı yeniden hesapla. */
  const swapUclar = useCallback(async () => {
    const oncekiVaris = varisArama.selected;
    if (!oncekiVaris) return;
    if (!baslangicArama.selected && !coords) return;
    const oncekiBas: PlaceResult = baslangicArama.selected ?? {
      id: 'konum',
      name: 'Konumunuz',
      address: '',
      coords: coords as Coords,
    };
    baslangicArama.select(oncekiVaris);
    varisArama.select(oncekiBas);
    setBaslangicDuzenle(false);
    await rotayiHesapla(oncekiVaris.coords, oncekiBas);
  }, [baslangicArama, varisArama, coords, rotayiHesapla]);

  /**
   * Harita ekranındaki istasyon aramasından "rota oluştur" ile geldiğimizde
   * varış noktası `route.params`'ta duruyor. Aynı hedefi ikinci kez
   * işlememek için kimliği bir ref'te tutuyoruz.
   */
  const islenenHedefRef = useRef<PlaceResult | null>(null);
  useEffect(() => {
    const hedef = route.params?.destination;
    if (!hedef || !coords || islenenHedefRef.current === hedef) return;
    islenenHedefRef.current = hedef;
    void varisSec(hedef);
  }, [route.params?.destination, coords, varisSec]);

  const detayaGit = useCallback(
    (station: Station) => navigation.navigate('StationDetail', { station }),
    [navigation],
  );

  const ortala = useCallback(() => {
    if (coords) mapRef.current?.animateCamera({ center: coords }, { duration: 300 });
  }, [coords]);

  const zoomla = useCallback(async (delta: number) => {
    const cam = await mapRef.current?.getCamera();
    if (!cam) return;
    mapRef.current?.animateCamera({ ...cam, zoom: (cam.zoom ?? 12) + delta }, { duration: 200 });
  }, []);
  const yakinlas = useCallback(() => void zoomla(1), [zoomla]);
  const uzaklas = useCallback(() => void zoomla(-1), [zoomla]);

  /** Ne konum ne de elle seçilmiş bir başlangıç var -- rota hesaplanamaz. */
  const baslangicYok = !baslangicKoordinati;

  const aktifArama =
    aktifKutu === 'baslangic' ? baslangicArama : aktifKutu === 'varis' ? varisArama : null;

  if (!env.googleMapsConfigured) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.durum}>
          <MaterialCommunityIcons name="map-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Harita yapılandırılmamış</Text>
          <Text style={styles.durumAciklama}>
            Google Maps anahtarı olmadan derlendiği için rota haritada gösterilemiyor.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  /**
   * Üst blok: hedef kutusu / DestinationBar + Harita⇆İstasyonlar toggle.
   * Harita görünümünde haritanın ÜSTÜNDE yüzüyor, liste görünümünde başlık.
   */
  const aramaBlogu = (
    <>
      {selected && !duzenleAktif ? (
        <DestinationBar
          originLabel={baslangicArama.selected?.name ?? 'Konumunuz'}
          destinationLabel={varis?.name ?? ''}
          onEditOrigin={() => {
            setBaslangicDuzenle(true);
            setAktifKutu('baslangic');
          }}
          onSwap={() => void swapUclar()}
        />
      ) : (
        <View style={styles.aramaSarmal}>
          <SearchField
            value={duzenleAktif ? baslangicArama.query : varisArama.query}
            onChangeText={(metin) => {
              if (duzenleAktif) {
                setAktifKutu('baslangic');
                baslangicArama.setQuery(metin);
                if (baslangicArama.selected) clear();
              } else {
                setAktifKutu('varis');
                varisArama.setQuery(metin);
                if (varisArama.selected) clear();
              }
            }}
            placeholder={duzenleAktif ? 'Başlangıç noktası' : 'Burada arayın'}
            accessibilityLabel={duzenleAktif ? 'Başlangıç noktası ara' : 'Nereye gideceğini ara'}
          />
        </View>
      )}

      {selected ? (
        <View style={styles.toggle}>
          {(['harita', 'liste'] as const).map((secenek) => {
            const etkin = gorunum === secenek;
            return (
              <Pressable
                key={secenek}
                accessibilityRole="tab"
                accessibilityState={{ selected: etkin }}
                onPress={() => setGorunum(secenek)}
                style={[styles.toggleSecenek, etkin && styles.toggleEtkin]}
              >
                <Text style={[styles.toggleMetni, etkin && styles.toggleMetniEtkin]}>
                  {secenek === 'harita'
                    ? 'Harita'
                    : `İstasyonlar${rotaIstasyonlari.length > 0 ? ` (${rotaIstasyonlari.length})` : ''}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </>
  );

  const aramaSonuclari =
    aktifArama && (aktifArama.results.length > 0 || aktifArama.loading || aktifArama.error) ? (
      <View style={styles.sonucKatmani}>
        {aktifArama.loading && aktifArama.results.length === 0 ? (
          <View style={styles.ortalaKutu}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : aktifArama.error ? (
          <Text style={styles.sonucHatasi}>{aktifArama.error}</Text>
        ) : (
          <FlatList
            data={aktifArama.results}
            keyExtractor={(yer) => yer.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sonucListesi}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${item.address}`}
                onPress={() => (aktifKutu === 'baslangic' ? baslangicSec(item) : varisSec(item))}
                style={({ pressed }) => [styles.sonuc, pressed && styles.sonucBasili]}
              >
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={20}
                  color={colors.inkSoft}
                />
                <View style={styles.sonucMetin}>
                  <Text style={typeScale.subtitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={typeScale.caption} numberOfLines={1}>
                    {item.address}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        )}
      </View>
    ) : null;

  // Liste görünümü: harita yerine tam ekran liste, üst blok normal başlık.
  if (selected && gorunum === 'liste') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.baslikAlani}>{aramaBlogu}</View>
        {aramaSonuclari ?? (
          <RouteStationList
            stations={rotaIstasyonlari}
            loading={istasyonlarYukleniyor}
            error={istasyonHatasi}
            onOpenDetail={detayaGit}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.dolu}>
      <MapView
        ref={mapRef}
        onMapReady={() => {
          if (selected)
            mapRef.current?.fitToCoordinates(selected.points, {
              edgePadding: HARITA_KENARI,
              animated: false,
            });
        }}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...(baslangicKoordinati ?? TURKIYE_MERKEZI),
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        onRegionChangeComplete={setCerceve}
        mapPadding={HARITA_KENARI}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
      >
        {/* Alternatifler soluk gri, dokununca seçilir; seçili rota dolu mint,
            en üstte çizilir. */}
        {routes
          .filter((r) => r.id !== selected?.id)
          .map((r) => (
            <Polyline
              key={r.id}
              coordinates={r.points}
              strokeColor={colors.inkMuted}
              strokeWidth={4}
              tappable
              onPress={() => select(r.id)}
            />
          ))}
        {selected ? (
          <Polyline coordinates={selected.points} strokeColor={colors.brand} strokeWidth={6} />
        ) : null}

        {/* Rota seçiliyse koridordaki istasyonlar, değilse çerçevedekiler. */}
        {(selected ? rotaIstasyonlari.map(({ station }) => station) : cevredekiIstasyonlar).map(
          (station) => (
            <Marker
              key={station.id}
              coordinate={station.coords}
              anchor={{ x: 0.5, y: 1 }}
              title={station.name}
              description={station.maxPowerKw ? `${Math.round(station.maxPowerKw)} kW` : undefined}
              onCalloutPress={() => detayaGit(station)}
            >
              <StationPin currentType={station.currentType} />
            </Marker>
          ),
        )}

        {varis ? <Marker coordinate={varis.coords} title={varis.name} /> : null}
      </MapView>

      <MapControls
        onRecenter={ortala}
        onZoomIn={yakinlas}
        onZoomOut={uzaklas}
        style={styles.kontroller}
      />

      <SafeAreaView
        style={styles.ustKatman}
        edges={['top', 'left', 'right']}
        pointerEvents="box-none"
      >
        {aramaBlogu}
        {aramaSonuclari}
      </SafeAreaView>

      {loading ? (
        <View style={styles.yukleniyorKatmani}>
          <ActivityIndicator color={colors.ink} />
          <Text style={typeScale.small}>Rota hesaplanıyor…</Text>
        </View>
      ) : null}

      {baslangicYok ? (
        <View style={styles.altKatman}>
          <Card>
            <Text style={typeScale.body}>Başlangıç noktası gerekli</Text>
            <Text style={styles.bosAciklama}>
              Konum izni verilmemiş. Üstteki kutuya bir yer yazabilir ya da izni Harita sekmesinden
              verebilirsin.
            </Text>
          </Card>
        </View>
      ) : error ? (
        <View style={styles.altKatman}>
          <Card>
            <Text style={styles.hata}>{error}</Text>
          </Card>
        </View>
      ) : selected && varis ? (
        <RoutePlanSheet
          routes={routes}
          selected={selected}
          onSelect={select}
          destination={varis.coords}
          destinationLabel={varis.name}
          origin={baslangicArama.selected?.coords ?? null}
        />
      ) : !varis ? (
        <View style={styles.altKatman}>
          <Card>
            <Text style={typeScale.body}>Nereye gideceğini yaz.</Text>
            <Text style={styles.bosAciklama}>
              Başlangıç boş bırakılırsa bulunduğun konumdan hesaplanır; alternatifler haritada
              gösterilir.
            </Text>
          </Card>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  dolu: { flex: 1, backgroundColor: colors.paper },

  ustKatman: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  aramaSarmal: { ...elevation.floating, borderRadius: radius.pill },

  // Harita⇆İstasyonlar: ortada duran yüzen bir pill (segmentli).
  toggle: {
    alignSelf: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    ...elevation.floating,
  },
  toggleSecenek: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  toggleEtkin: { backgroundColor: colors.brand },
  toggleMetni: { ...typeScale.small, color: colors.inkSoft },
  toggleMetniEtkin: { color: colors.onInk, fontWeight: '600' },

  kontroller: { position: 'absolute', right: spacing.lg, top: '40%' },

  sonucKatmani: {
    maxHeight: 320,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...elevation.floating,
  },
  sonucHatasi: { ...typeScale.small, color: colors.danger, padding: spacing.md },
  baslikAlani: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },

  sonucListesi: { gap: spacing.sm, paddingBottom: spacing.xl },
  sonuc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
  },
  sonucBasili: { backgroundColor: colors.surfaceSunken },
  sonucMetin: { flex: 1, gap: 2 },

  yukleniyorKatmani: {
    position: 'absolute',
    top: spacing.lg,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  altKatman: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },

  durum: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, gap: spacing.lg },
  durumAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  ortalaKutu: { paddingVertical: spacing.xxl, alignItems: 'center' },
  hata: { ...typeScale.small, color: colors.danger },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
