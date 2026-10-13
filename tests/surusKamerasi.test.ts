import { describe, expect, it } from 'vitest';
import {
  SURUS_EGIMI,
  SURUS_ZOOM,
  sonrakiSurusTakibi,
  surusKamerasi,
  type SurusTakibi,
} from '@/utils/surusKamerasi';

const KONUM = { latitude: 40.77, longitude: 30.39 };

describe('surusKamerasi', () => {
  it('gidiş yönü kipinde harita yöne dönük ve eğik', () => {
    expect(surusKamerasi('heading', KONUM, 137)).toEqual({
      center: KONUM,
      heading: 137,
      pitch: SURUS_EGIMI,
      zoom: SURUS_ZOOM,
    });
  });

  it('kuzeye kilitli kipte yön 0 ve düz — gidiş yönü ne olursa olsun', () => {
    for (const yon of [0, 90, 271]) {
      expect(surusKamerasi('follow', KONUM, yon)).toEqual({
        center: KONUM,
        heading: 0,
        pitch: 0,
        zoom: SURUS_ZOOM,
      });
    }
  });
});

describe('sonrakiSurusTakibi', () => {
  it('takip kapalıyken ilk basış gidiş yönüne döner (ilk basışta çalışmalı)', () => {
    expect(sonrakiSurusTakibi('none')).toBe('heading');
  });

  it('gidiş yönündeyken basınca kuzeye kilitler', () => {
    expect(sonrakiSurusTakibi('heading')).toBe('follow');
  });

  it('kuzeye kilitliyken basınca gidiş yönüne döner', () => {
    expect(sonrakiSurusTakibi('follow')).toBe('heading');
  });

  it('hiçbir basış takibi kapalı bırakmaz', () => {
    const kipler: SurusTakibi[] = ['none', 'follow', 'heading'];
    for (const kip of kipler) expect(sonrakiSurusTakibi(kip)).not.toBe('none');
  });
});
