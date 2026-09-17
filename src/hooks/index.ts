/**
 * Ekranların veri katmanıyla konuştuğu yer: `import { useAuth } from '@/hooks'`.
 */
export { useAuth, type UseAuthResult } from '@/hooks/useAuth';
export { useVehicle, useVehicles, type UseVehiclesResult } from '@/hooks/useVehicles';
export { useVehicleCatalog, type UseVehicleCatalogResult } from '@/hooks/useVehicleCatalog';
export { useLocation, type LocationStatus, type UseLocationResult } from '@/hooks/useLocation';
export { useCompassHeading } from '@/hooks/useCompassHeading';
export { useNavGuide } from '@/hooks/useNavGuide';
export { useAreaStations, filterToViewport, type Region } from '@/hooks/useAreaStations';
export { useStationRatings, type UseStationRatingsResult } from '@/hooks/useStationRatings';
export {
  useStationAvailability,
  type UseStationAvailabilityResult,
} from '@/hooks/useStationAvailability';
export { useOperatorPrices, type UseOperatorPricesResult } from '@/hooks/useOperatorPrices';
export { usePlaceSearch, type UsePlaceSearchResult } from '@/hooks/usePlaceSearch';
export { useRoutes, type UseRoutesResult } from '@/hooks/useRoutes';
export { useRouteStations, type UseRouteStationsResult } from '@/hooks/useRouteStations';
export {
  useLiveLocation,
  type NearbyStation,
  type UseLiveLocationResult,
} from '@/hooks/useLiveLocation';
export { useProvinceStations, type ProvinceSelection } from '@/hooks/useProvinceStations';
export { useTomTomAttribution } from '@/hooks/useTomTomAttribution';
export { useStationFilters } from '@/store/stationFilters';
export {
  useMapStations,
  type UseMapStationsOptions,
  type UseMapStationsResult,
} from '@/hooks/useMapStations';
export { useUnifiedSearch, type UseUnifiedSearchResult } from '@/hooks/useUnifiedSearch';
export { useMapPreferences } from '@/store/mapPreferences';
