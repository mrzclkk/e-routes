export interface Coordinate {
  lat: number;
  lon: number;
}

export function isValidCoordinate(value: unknown): value is Coordinate {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.lat === 'number' &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lon === 'number' &&
    candidate.lon >= -180 &&
    candidate.lon <= 180
  );
}
