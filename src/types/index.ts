/**
 * Uygulamanın veri tipleri tek kapıdan: `import type { Vehicle } from '@/types'`.
 *
 * Bu klasörü Mirza (servis katmanı) tanımlar, arayüz tarafı yalnızca kullanır —
 * çünkü verinin şeklini onu çeken taraf belirliyor. Yeni bir alan gerekiyorsa
 * ekrandan değil, buradan başlanır.
 */
export type { SortPreference, UserProfile, UserProfileInput, UserProfilePatch } from '@/types/user';
export {
  DISPLAY_NAME_MAX_LENGTH,
  SORT_PREFERENCES,
  SORT_PREFERENCE_LABELS,
  validateDisplayName,
} from '@/types/user';

export type { ConnectorType, Vehicle, VehicleInput, VehiclePatch } from '@/types/vehicle';
export { CONNECTOR_INFO, CONNECTOR_TYPES, VEHICLE_LIMITS, validateVehicle } from '@/types/vehicle';

export type { Coords, LocationPermission, LocationPermissionState } from '@/types/location';

export type {
  CurrentType,
  Station,
  StationAccess,
  StationAvailability,
  StationAvailabilitySummary,
  StationConnector,
  StationSource,
} from '@/types/station';

export type { StationRating, StationRatingSummary } from '@/types/rating';
export {
  RATING_LIMITS,
  containsObjectionableContent,
  summarize,
  validateRating,
} from '@/types/rating';

export type { Route, RouteStation, RouteStep } from '@/types/route';
export { compareRouteStations, formatDetourLabel, formatDuration } from '@/types/route';

export type { NavGuide, NavPhase, NextManeuver } from '@/types/nav';

export type {
  ChargeTier,
  GeoBounds,
  MapItem,
  MapRegion,
  MapType,
  MapViewport,
  StationCategory,
} from '@/types/map';
export {
  CLUSTER_MAX_ZOOM,
  HPC_THRESHOLD_KW,
  MAX_PROVINCES_FOR_STATIONS,
  zoomForViewport,
} from '@/types/map';

export type {
  PlaceSearchResult,
  SearchResult,
  SearchSections,
  StationSearchResult,
} from '@/types/search';
export { PLACE_QUERY_MIN, STATION_QUERY_MIN } from '@/types/search';
