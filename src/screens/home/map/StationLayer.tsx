import { Marker } from 'react-native-maps';
import { ClusterMarker, StationMarker } from '@/components';
import { useMapStations, type UseMapStationsOptions } from '@/hooks';
import { useHome } from '@/screens/home/HomeContext';
import type { ConnectorType, Station, StationCategory } from '@/types';

/** İl adı 18 harften uzunsa "…" ile kes — Apple balon etiketi gibi kısa. */
function kisaltIsim(ad: string, sinir = 18): string {
  return ad.length > sinir ? `${ad.slice(0, sinir - 1)}…` : ad;
}

type Props = {
  category?: StationCategory;
  vehicleConnectors?: readonly ConnectorType[];
  /** Verilirse il yerine bu liste kümelenir (rota koridoru — `RouteLayer`). */
  source?: readonly Station[];
  selectedStationId?: string | null;
  onSelectStation: (station: Station) => void;
};

/**
 * İstasyon kümeleme katmanı (V2, spec K7) — `MapView` çocuğu. Çerçeveye göre
 * tek istasyon / küme / il balonu çizer; dokunma sırasıyla kartı açar,
 * kümeyi/ili sınırına yakınlaştırır.
 */
export default function StationLayer({
  category = 'all',
  vehicleConnectors,
  source,
  selectedStationId = null,
  onSelectStation,
}: Props) {
  const { viewport, focusCoords, fitBounds } = useHome();
  const options: UseMapStationsOptions = { category, vehicleConnectors, source };
  const { items, zoom } = useMapStations(viewport, options);
  const etiketliZoom = zoom >= 15;

  return (
    <>
      {items.map((oge) => {
        if (oge.kind === 'station') {
          const secili = oge.station.id === selectedStationId;
          return (
            <Marker
              key={`${oge.id}${secili ? ':secili' : ''}${etiketliZoom || secili ? ':etiket' : ''}`}
              coordinate={oge.coords}
              anchor={secili ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.5 }}
              zIndex={secili ? 1 : 0}
              tracksViewChanges={false}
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
            </Marker>
          );
        }
        if (oge.kind === 'cluster') {
          return (
            <Marker
              key={`${oge.id}:${oge.count}`}
              coordinate={oge.coords}
              tracksViewChanges={false}
              onPress={(olay) => {
                olay.stopPropagation();
                if (oge.bounds) fitBounds(oge.bounds);
                else focusCoords(oge.coords, oge.expansionZoom + 0.5);
              }}
            >
              <ClusterMarker count={oge.count} />
            </Marker>
          );
        }
        return (
          <Marker
            key={`${oge.id}:${oge.count}:${oge.label ?? ''}`}
            coordinate={oge.coords}
            tracksViewChanges={false}
            onPress={(olay) => {
              olay.stopPropagation();
              fitBounds(oge.bounds);
            }}
          >
            <ClusterMarker count={oge.count} label={oge.label ?? oge.province} />
          </Marker>
        );
      })}
    </>
  );
}
