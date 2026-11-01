import { describe, expect, it } from 'vitest';
import { KESIKLI_UC, kesikliDesen } from '@/utils/haritaCizgisi';

describe('kesikliDesen', () => {
  it('iOS: desen noktada, olduğu gibi (kopya)', () => {
    const desen = [8, 7];
    const sonuc = kesikliDesen(desen, 'ios', 3);
    expect(sonuc).toEqual([8, 7]);
    expect(sonuc).not.toBe(desen);
  });

  it('Android: nokta → piksel (yoğunlukla çarpılır)', () => {
    expect(kesikliDesen([8, 7], 'android', 2.625)).toEqual([21, 18.375]);
    expect(kesikliDesen([8, 7], 'android', 1)).toEqual([8, 7]);
  });

  it('bilinmeyen platformda iOS gibi davranır', () => {
    expect(kesikliDesen([4, 4], 'web', 2)).toEqual([4, 4]);
  });

  it('boş desen boş kalır', () => {
    expect(kesikliDesen([], 'android', 3)).toEqual([]);
  });
});

describe('KESIKLI_UC', () => {
  it('butt: Android yuvarlak uçta kesiği noktaya çeviriyor', () => {
    expect(KESIKLI_UC).toBe('butt');
  });
});
