import { describe, expect, it } from 'vitest';
import { isValidCoordinate } from './geo.ts';

describe('isValidCoordinate', () => {
  it('accepts a coordinate within valid lat/lon ranges', () => {
    expect(isValidCoordinate({ lat: 41.01, lon: 28.95 })).toBe(true);
  });

  it('rejects an out-of-range latitude', () => {
    expect(isValidCoordinate({ lat: 91, lon: 0 })).toBe(false);
  });

  it('rejects a value missing the lon field', () => {
    expect(isValidCoordinate({ lat: 41.01 })).toBe(false);
  });

  it('rejects a non-object value', () => {
    expect(isValidCoordinate(null)).toBe(false);
    expect(isValidCoordinate('41.01,28.95')).toBe(false);
  });
});
