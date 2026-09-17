/**
 * Servis katmanının dış kapısı: `import { signIn } from '@/services'`.
 *
 * Ekranlar buradan yukarısını (Firebase SDK'sını) tanımak zorunda değil —
 * araya bir katman koymanın amacı da bu. İleride Firebase değişirse
 * değişen yer bu klasörün İÇİ olur, ekranlar değil.
 */
export { getDb, getFirebaseApp, getFirebaseAuth, isFirebaseConfigured } from '@/services/firebase';

export {
  AuthError,
  observeAuthState,
  register,
  sendPasswordReset,
  signIn,
  signInAsGuest,
  signOut,
  toAuthError,
  toAuthUser,
  updateAuthDisplayName,
  type AuthUser,
} from '@/services/auth';

export {
  USERS_COLLECTION,
  ensureUserProfile,
  getUserProfile,
  subscribeToUserProfile,
  updateUserProfile,
} from '@/services/users';

export {
  VEHICLES_COLLECTION,
  addVehicle,
  deleteVehicle,
  listVehicles,
  subscribeToVehicles,
  updateVehicle,
} from '@/services/vehicles';

export {
  getCurrentCoords,
  getLastKnownCoords,
  getPermission,
  locationErrorMessage,
  requestPermission,
  reverseGeocode,
  servicesEnabled,
  watchCoords,
} from '@/services/location';

export {
  MAX_SEARCH_RADIUS_M,
  fetchAvailability,
  requestsUsedToday,
  searchStations,
} from '@/services/chargingStations';

export {
  RATINGS_COLLECTION,
  STATIONS_COLLECTION,
  deleteRating,
  submitRating,
  subscribeToRatings,
} from '@/services/ratings';

export {
  BLOCKED_USERS_COLLECTION,
  CONTENT_REPORTS_COLLECTION,
  blockUser,
  reportRatingAndBlock,
  subscribeToBlockedUsers,
  type ContentReportReason,
} from '@/services/contentSafety';

export {
  directionsUrl,
  mapAppOptions,
  openDirections,
  type MapApp,
  type MapAppOption,
} from '@/services/externalMaps';
export { computeRoutes, stationToPlace } from '@/services/routing';
export { decodePolyline } from '@/services/polyline';

export {
  fetchCopyrightCaption,
  searchPlaces,
  type PlaceResult,
  type PlaceKind,
} from '@/services/providers/tomtom';

export {
  DEFAULT_CORRIDOR_M,
  findStationsAlongRoute,
  type FindRouteStationsOptions,
} from '@/services/routeStations';

export { loadProvince } from '@/services/stationRepository';

export {
  loadProvinceStationCounts,
  type ProvinceStationCounts,
} from '@/services/provinceStationCounts';

export { mergeSearchResults } from '@/services/unifiedSearch';
