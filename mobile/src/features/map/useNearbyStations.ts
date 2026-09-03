import { useEffect, useState } from 'react';
import type { Region } from 'react-native-maps';
import type { Station } from 'shared';
import { fetchStationsInBbox } from '../../api/client';

function regionToBbox(region: Region) {
  return {
    minLat: region.latitude - region.latitudeDelta / 2,
    maxLat: region.latitude + region.latitudeDelta / 2,
    minLon: region.longitude - region.longitudeDelta / 2,
    maxLon: region.longitude + region.longitudeDelta / 2,
  };
}

export function useNearbyStations(region: Region): { stations: Station[] } {
  const [stations, setStations] = useState<Station[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchStationsInBbox(regionToBbox(region))
      .then((response) => {
        if (!cancelled) {
          setStations(response.stations);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStations([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [region]);

  return { stations };
}
