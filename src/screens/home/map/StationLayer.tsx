import { ClusterMarker, HaritaPini, StationMarker } from '@/components';
import { useMapStations, type UseMapStationsOptions } from '@/hooks';
import { useHome, useHomeViewport } from '@/screens/home/HomeContext';
import { CLUSTER_OFF_ZOOM, type ConnectorType, type Station, type StationCategory } from '@/types';

/** İl adı 18 harften uzunsa "…" ile kes — Apple balon etiketi gibi kısa. */
function kisaltIsim(ad: string, sinir = 18): string {
  return ad.length > sinir ? `${ad.slice(0, sinir - 1)}…` : ad;
}

type Props = {
  category?: StationCategory;
  vehicleConnectors?: readonly ConnectorType[];
  /**
   * Verilirse il yerine bu liste çizilir (rota koridoru — `RouteLayer`);
   * supercluster kademesi yok, ama ekranda üst üste binen pinler her yakınlıkta
   * sayı rozetinde toplanır ve yakınlaşınca ayrışır (`useMapStations`).
   */
  source?: readonly Station[];
  selectedStationId?: string | null;
  onSelectStation: (station: Station) => void;
};

/**
 * İstasyon kümeleme katmanı (V2, spec K7) — `MapView` çocuğu. Çerçeveye göre
 * tek istasyon / küme / il balonu çizer; dokunma sırasıyla kartı açar,
 * kümeyi/ili sınırına yakınlaştırır. `source` verilirse yalnız üst üste binen
 * pinler rozete toplanır (rota koridoru).
 */
export default function StationLayer({
  category = 'all',
  vehicleConnectors,
  source,
  selectedStationId = null,
  onSelectStation,
}: Props) {
  const { location, focusCoords, fitBounds } = useHome();
  const viewport = useHomeViewport();
  // Mesafe filtresi kullanıcının konumundan ölçülür (koridorda — `source` —
  // hook kendisi uygulamaz).
  const options: UseMapStationsOptions = {
    category,
    vehicleConnectors,
    source,
    distanceOrigin: location.coords,
  };
  const { items, zoom } = useMapStations(viewport, options);
  // Etiket, kümelemenin kapandığı zoom'la AYNI eşikte açılır. Eskiden `>= 15`ti: uygulamanın
  // açılış/odak yakınlığı (Google zoom 15) `getCamera().zoom` ile iOS'ta 15,00x, Android'de
  // 14,99x çıkıyordu; Android'de aynı ekranda istasyon adları görünmüyor, iOS'ta görünüyordu
  // (iki platformu yan yana test ederken bulundu, 2026-11-01).
  const etiketliZoom = zoom >= CLUSTER_OFF_ZOOM;

  return (
    <>
      {items.map((oge) => {
        if (oge.kind === 'station') {
          const secili = oge.station.id === selectedStationId;
          return (
            <HaritaPini
              key={`${oge.id}${secili ? ':secili' : ''}${etiketliZoom || secili ? ':etiket' : ''}`}
              coordinate={oge.coords}
              anchor={secili ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.5 }}
              zIndex={secili ? 1 : 0}
              onPress={(olay) => {
                olay.stopPropagation();
                onSelectStation(oge.station);
              }}
            >
              <StationMarker
                currentType={oge.station.currentType}
                selected={secili}
                label={etiketliZoom || secili ? kisaltIsim(oge.station.name) : undefined}
              />
            </HaritaPini>
          );
        }
        if (oge.kind === 'cluster') {
          return (
            <HaritaPini
              key={`${oge.id}:${oge.count}`}
              coordinate={oge.coords}
              onPress={(olay) => {
                olay.stopPropagation();
                if (oge.bounds) fitBounds(oge.bounds);
                else focusCoords(oge.coords, oge.expansionZoom + 0.5);
              }}
            >
              <ClusterMarker count={oge.count} />
            </HaritaPini>
          );
        }
        return (
          <HaritaPini
            key={`${oge.id}:${oge.count}:${oge.label ?? ''}`}
            coordinate={oge.coords}
            onPress={(olay) => {
              olay.stopPropagation();
              fitBounds(oge.bounds);
            }}
          >
            <ClusterMarker count={oge.count} label={oge.label ?? oge.province} />
          </HaritaPini>
        );
      })}
    </>
  );
}
