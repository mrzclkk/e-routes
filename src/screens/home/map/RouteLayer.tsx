import { Fragment, useEffect, useMemo } from 'react';
import { Polyline } from 'react-native-maps';
import HaritaPini from '@/components/HaritaPini';
import RouteEndPin from '@/components/RouteEndPin';
import RouteLabelMarker from '@/components/RouteLabelMarker';
import RouteStartDot from '@/components/RouteStartDot';
import RouteStopPin from '@/components/RouteStopPin';
import { useHome } from '@/screens/home/HomeContext';
import { koridorPinleriniSuz } from '@/screens/home/map/koridorPinleri';
import StationLayer from '@/screens/home/map/StationLayer';
import { balonEtiketi } from '@/screens/home/map/rotaEtiketi';
import { sureBalonuAnahtari } from '@/screens/home/map/sureBalonuAnahtari';
import { onizlemeBolumleri } from '@/screens/home/map/onizlemeBolumleri';
import { ayrismaBalonNoktasi } from '@/screens/home/map/sureBalonuKonumu';
import type { UseRoutePlannerResult } from '@/screens/home/useRoutePlanner';
import { decimatePolyline } from '@/utils/geo';
import { yumusatPolyline } from '@/utils/polylineYumusat';
import { VARIS_YAKINLIK_ESIGI_M } from '@/utils/navGuide';
import type { Coords, Station } from '@/types';
import { useColors } from '@/theme/useTheme';

/**
 * Çizgi kalınlıkları ve katman sırası. Seçili rota öteki rotalardan YOLUN
 * KENDİSİNDE ayırt edilsin diye: kalın marka yeşili + altında beyaz kenar
 * (casing), alternatifler ince ve soluk, hepsi seçilinin altında. Dört
 * alternatifli İzmit → İstanbul'da hangisinin seçili olduğu yalnız karttan
 * anlaşılıyordu; ortak yollarda gri çizgiler yeşilin yanında aynı kalınlıktaydı
 * (2026-10-08, kullanıcı bildirdi). Beyaz kenar trafik katmanının (iOS'ta yeşil)
 * ve gri alternatiflerin üstünde seçiliyi ayırır.
 */
const ALTERNATIF_KALINLIK = 5;
const SECILI_KALINLIK = 7;
const SECILI_KENAR_PAYI = 3;
const Z_ALTERNATIF = 1;
const Z_SECILI_KENAR = 2;
const Z_SECILI = 3;

/** Kamerayı sığdırırken rota başına en çok nokta (karar: seyreltme yalnız sığdırma için). */
const SIGDIRMA_NOKTA = 400;

type Props = {
  planner: UseRoutePlannerResult;
  onSelectStation: (station: Station) => void;
  selectedStationId: string | null;
  /** DirectionsPanel'in "Rota üstü istasyonlar" çipi — kapalıyken pinler gizlenir. */
  showCorridorStations?: boolean;
  /**
   * Değişince çizgi ve işaretçiler baştan kurulur (kamera efekti DOKUNULMAZ).
   * Android'de sürüş ekranından dönünce bu katmanın overlay'leri kayboluyor
   * (kararlar.md, "2026-10-05 — Android turu"); `HomeScreen` ana ekran geçişi bitince (`transitionEnd`) artırır.
   * Katmanın kendisine `key` verilseydi kamera sığdırma efekti de yeniden çalışıp
   * kullanıcının harita konumunu ezerdi.
   */
  katmanSurumu?: number;
};

/**
 * Rota katmanı (V2, spec "directions" haritası) — `MapView` çocuğu. Seçili
 * rota kalın marka yeşili (konum varsa geçilen/kalan ayrımıyla), alternatifler
 * soluk gri ve dokunulabilir, süre balonları, başlangıç/varış işaretleri,
 * koridor istasyonları `StationLayer` ile (`source`) — tekil pin, üst üste binenler sayı rozetinde.
 *
 * Kamera rota DEĞİŞİNCE tüm rotaya sığdırılır; kullanıcı ilerlemeye başlayınca
 * takibe geçişi `useRotaOnizlemeTakibi` yapar (bkz. `useRoutePlanner` notu).
 */
export default function RouteLayer({
  planner,
  onSelectStation,
  selectedStationId,
  showCorridorStations = true,
  katmanSurumu = 0,
}: Props) {
  const colors = useColors();
  const { location, fitCoordinates } = useHome();
  const { routes, selected, select, routeStations } = planner;

  // Rota KÜMESİ değişince (yeni hesap: varış/başlangıç/durak değişti ya da takas)
  // TÜM alternatifler birlikte sığdırılır; bir alternatife dokunmak kamerayı
  // OYNATMAZ (Google/Apple Haritalar gibi). Eskiden yalnız seçili rotaya
  // sığdırılıyordu: dört rota arasında teker teker gezerken harita her
  // dokunuşta zıplıyor, seçilmeyen rotaların balonları da çerçevenin dışında
  // kalıyordu (2026-10-08, İzmit → İstanbul). `routes` yalnız yeni hesapta
  // değişir (`useRoutes` `setRoutes`); seçim `selectedId`'de, `routes`'a dokunmaz.
  // Kimliğe bağlanamaz: kimlikler her hesapta `route-0`'dan yeniden veriliyor.
  // Şehirlerarası rota 10–40 bin nokta: sığdırma için seyreltilir.
  useEffect(() => {
    if (routes.length === 0) return;
    const noktalar = routes.flatMap((r) => decimatePolyline(r.points, SIGDIRMA_NOKTA));
    if (noktalar.length > 0) fitCoordinates(noktalar);
  }, [routes, fitCoordinates]);

  // Geçilen/kalan ayrımı yalnız rota "Konumunuz"dan başlıyor ve konum rotanın
  // ÜSTÜNDEYSE (`onizlemeBolumleri`); aksi hâlde rotanın tamamı yeşil.
  const konumdan = planner.origin === null;
  const bolumler = useMemo(
    () => (selected ? onizlemeBolumleri(selected, location.coords, konumdan) : null),
    [selected, location.coords, konumdan],
  );

  const hedefLat = planner.destination?.coords.latitude;
  const hedefLon = planner.destination?.coords.longitude;
  const duraklar = planner.stops;
  const koridorIstasyonlari = useMemo(
    () =>
      koridorPinleriniSuz(
        routeStations.map((r) => r.station),
        hedefLat === undefined || hedefLon === undefined
          ? null
          : { latitude: hedefLat, longitude: hedefLon },
        VARIS_YAKINLIK_ESIGI_M,
        duraklar.map((d) => d.coords),
      ),
    [routeStations, hedefLat, hedefLon, duraklar],
  );
  const baslangicNoktasi = planner.origin?.coords ?? location.coords ?? null;
  const baslangicLat = baslangicNoktasi?.latitude;
  const baslangicLon = baslangicNoktasi?.longitude;

  // Çizim için köşeleri yuvarlanmış kopyalar (`yumusatPolyline`): keskin kavşak
  // köşeleri yerine yaylar. Mesafe/ilerleme/balon hesapları ORİJİNAL noktalarda
  // kalır. Rota kümesi (yeni hesap) değişmedikçe bir kez; geçilen/kalan parçalar
  // konum her değiştiğinde yeniden kesildiği için o parçalar `bolumler`e bağlı.
  const yumusakRotalar = useMemo(
    () => new Map(routes.map((r) => [r.id, yumusatPolyline(r.points)])),
    [routes],
  );
  const secilenYumusak = selected ? (yumusakRotalar.get(selected.id) ?? selected.points) : null;
  const yumusakBolumler = useMemo(
    () =>
      bolumler
        ? { gecilen: yumusatPolyline(bolumler.gecilen), kalan: yumusatPolyline(bolumler.kalan) }
        : null,
    [bolumler],
  );

  // Süre balonları durak/başlangıç/varış pinlerinin üstüne binmesin: o
  // noktalardan uzak, rotanın üstünde bir nokta seçilir.
  const balonNoktalari = useMemo(() => {
    const engeller: Coords[] = duraklar.map((d) => d.coords);
    if (baslangicLat !== undefined && baslangicLon !== undefined) {
      engeller.push({ latitude: baslangicLat, longitude: baslangicLon });
    }
    if (hedefLat !== undefined && hedefLon !== undefined) {
      engeller.push({ latitude: hedefLat, longitude: hedefLon });
    }
    // Balonlar rota SIRASIYLA (en hızlı önce) yerleşir, seçimden bağımsız: seçimi
    // değiştirmek balonları oynatmaz, yalnız renkleri değişir. Her balon, rotanın
    // ötekilerden AYRIŞTIĞI yere konur (ortak yolda hangi balonun hangi çizgiye
    // ait olduğu belli olmuyordu) ve öncekilerden uzak durur.
    const sonuc: (Coords | null)[] = routes.map(() => null);
    const yerlesen: Coords[] = [];
    for (let i = 0; i < routes.length; i++) {
      const nokta = ayrismaBalonNoktasi(
        routes[i],
        routes.filter((_, j) => j !== i),
        engeller,
        yerlesen,
      );
      sonuc[i] = nokta;
      if (nokta) yerlesen.push(nokta);
    }
    return sonuc;
  }, [routes, duraklar, baslangicLat, baslangicLon, hedefLat, hedefLon]);

  return (
    <Fragment key={katmanSurumu}>
      {routes
        .filter((r) => r.id !== selected?.id)
        .map((r) => (
          <Polyline
            key={r.id}
            coordinates={yumusakRotalar.get(r.id) ?? r.points}
            strokeColor={colors.inkMuted}
            strokeWidth={ALTERNATIF_KALINLIK}
            zIndex={Z_ALTERNATIF}
            tappable
            onPress={() => select(r.id)}
          />
        ))}

      {selected && secilenYumusak ? (
        // Beyaz kenar: tüm seçili rota boyunca, geçilen/kalan ayrımının altında.
        <Polyline
          coordinates={secilenYumusak}
          strokeColor={colors.surface}
          strokeWidth={SECILI_KALINLIK + SECILI_KENAR_PAYI * 2}
          zIndex={Z_SECILI_KENAR}
        />
      ) : null}
      {selected && yumusakBolumler ? (
        <>
          {yumusakBolumler.gecilen.length >= 2 ? (
            <Polyline
              coordinates={yumusakBolumler.gecilen}
              strokeColor={colors.routeTraveled}
              strokeWidth={SECILI_KALINLIK}
              zIndex={Z_SECILI}
            />
          ) : null}
          {yumusakBolumler.kalan.length >= 2 ? (
            <Polyline
              coordinates={yumusakBolumler.kalan}
              strokeColor={colors.brand}
              strokeWidth={SECILI_KALINLIK}
              zIndex={Z_SECILI}
            />
          ) : null}
        </>
      ) : selected && secilenYumusak ? (
        <Polyline
          coordinates={secilenYumusak}
          strokeColor={colors.brand}
          strokeWidth={SECILI_KALINLIK}
          zIndex={Z_SECILI}
        />
      ) : null}

      {routes.map((r, i) => {
        const secili = r.id === selected?.id;
        const enHizli = r.id === routes[0]?.id;
        const balonNoktasi = balonNoktalari[i];
        if (!balonNoktasi) return null;
        return (
          <HaritaPini
            key={sureBalonuAnahtari(r, secili, enHizli)}
            coordinate={balonNoktasi}
            anchor={{ x: 0.5, y: 1 }}
            zIndex={secili ? 2 : 1}
            onPress={(olay) => {
              olay.stopPropagation();
              select(r.id);
            }}
          >
            <RouteLabelMarker
              seconds={r.durationSeconds}
              selected={secili}
              label={balonEtiketi(r, enHizli, routes.length)}
            />
          </HaritaPini>
        );
      })}

      {selected && baslangicNoktasi ? (
        <HaritaPini coordinate={baslangicNoktasi} anchor={{ x: 0.5, y: 0.5 }}>
          <RouteStartDot />
        </HaritaPini>
      ) : null}
      {/* Eklenen duraklar: sıra numaralı pin. Anahtarda sıra var — pin bitmap'i bir kez
          alınıyor, sıralama değişince numara yenilenmeli (marker bitmap tuzağı). */}
      {planner.stops.map((durak, i) => (
        <HaritaPini
          key={`durak:${durak.id}:${i + 1}`}
          coordinate={durak.coords}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={2}
        >
          <RouteStopPin sira={i + 1} />
        </HaritaPini>
      ))}
      {planner.destination ? (
        <HaritaPini coordinate={planner.destination.coords} anchor={{ x: 0.5, y: 1 }} zIndex={3}>
          <RouteEndPin />
        </HaritaPini>
      ) : null}

      {showCorridorStations ? (
        <StationLayer
          source={koridorIstasyonlari}
          selectedStationId={selectedStationId}
          onSelectStation={onSelectStation}
        />
      ) : null}
    </Fragment>
  );
}
