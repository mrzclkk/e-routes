import { describe, expect, it } from 'vitest';
import { fiyatDegeri, siraliIstasyonlar } from '@/utils/stationListSort';
import type { Station } from '@/types';

function istasyon(id: string, lat: number, ek: Partial<Station> = {}): Station {
  return {
    id,
    name: id,
    coords: { latitude: lat, longitude: 30 },
    maxPowerKw: null,
    price: null,
    ...ek,
  } as Station;
}

const MERKEZ = { latitude: 40, longitude: 30 };

describe('siraliIstasyonlar', () => {
  const liste = [istasyon('uzak', 40.2), istasyon('yakin', 40.01), istasyon('orta', 40.1)];

  it('mesafeye göre yakından uzağa sıralar ve mesafeyi satıra koyar', () => {
    const sonuc = siraliIstasyonlar(liste, { anahtar: 'distance', yon: 'asc' }, MERKEZ);
    expect(sonuc.map((x) => x.station.id)).toEqual(['yakin', 'orta', 'uzak']);
    expect(sonuc[0].distanceM).toBeGreaterThan(1000);
    expect(sonuc[0].distanceM).toBeLessThan(1200);
  });

  it('uzaktan yakına sıralar', () => {
    const sonuc = siraliIstasyonlar(liste, { anahtar: 'distance', yon: 'desc' }, MERKEZ);
    expect(sonuc.map((x) => x.station.id)).toEqual(['uzak', 'orta', 'yakin']);
  });

  it('konum yoksa sırayı bozmaz, mesafe null', () => {
    const sonuc = siraliIstasyonlar(liste, { anahtar: 'distance', yon: 'asc' }, null);
    expect(sonuc.map((x) => x.station.id)).toEqual(['uzak', 'yakin', 'orta']);
    expect(sonuc.every((x) => x.distanceM === null)).toBe(true);
  });

  it('güçte bilinmeyen değer her iki yönde de sona gider', () => {
    const g = [
      istasyon('bos', 40),
      istasyon('az', 40, { maxPowerKw: 22 }),
      istasyon('cok', 40, { maxPowerKw: 180 }),
    ];
    expect(
      siraliIstasyonlar(g, { anahtar: 'power', yon: 'desc' }, MERKEZ).map((x) => x.station.id),
    ).toEqual(['cok', 'az', 'bos']);
    expect(
      siraliIstasyonlar(g, { anahtar: 'power', yon: 'asc' }, MERKEZ).map((x) => x.station.id),
    ).toEqual(['az', 'cok', 'bos']);
  });

  it('fiyatı metinden okuyarak sıralar', () => {
    const f = [
      istasyon('pahali', 40, { price: '13,50 TL/kWh' }),
      istasyon('ucuz', 40, { price: '9,99 TL/kWh' }),
      istasyon('yok', 40),
    ];
    expect(
      siraliIstasyonlar(f, { anahtar: 'price', yon: 'asc' }, MERKEZ).map((x) => x.station.id),
    ).toEqual(['ucuz', 'pahali', 'yok']);
  });

  it('girdi dizisini değiştirmez', () => {
    const kopya = [...liste];
    siraliIstasyonlar(liste, { anahtar: 'distance', yon: 'asc' }, MERKEZ);
    expect(liste).toEqual(kopya);
  });
});

describe('fiyatDegeri', () => {
  it('virgüllü ondalığı okur, fiyatsızda null', () => {
    expect(fiyatDegeri('9,99 TL')).toBe(9.99);
    expect(fiyatDegeri(null)).toBeNull();
    expect(fiyatDegeri('ücretsiz')).toBeNull();
  });
});
