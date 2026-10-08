import { describe, expect, it } from 'vitest';
import {
  fiyatDegeri,
  fiyatEtiketi,
  ilceyeGoreSuz,
  siraliIstasyonlar,
} from '@/utils/stationListSort';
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

describe('ilceyeGoreSuz', () => {
  const liste = [
    istasyon('serdivan', 40.1, { town: 'Serdivan' }),
    istasyon('kadikoy-ascii', 40.2, { town: 'Kadikoy' }),
    istasyon('adapazari', 40.3, { town: 'Adapazarı' }),
    istasyon('ilcesiz', 40.4, { town: null }),
  ];

  it('ilçe seçilmemişse ilin tamamını verir', () => {
    expect(ilceyeGoreSuz(liste, []).map((s) => s.id)).toEqual([
      'serdivan',
      'kadikoy-ascii',
      'adapazari',
      'ilcesiz',
    ]);
  });

  it('yalnız seçilen ilçelerin istasyonlarını bırakır', () => {
    expect(ilceyeGoreSuz(liste, ['Serdivan', 'Adapazarı']).map((s) => s.id)).toEqual([
      'serdivan',
      'adapazari',
    ]);
  });

  it('sağlayıcının ASCII yazımını Türkçe ilçe adıyla eşleştirir', () => {
    expect(ilceyeGoreSuz(liste, ['Kadıköy']).map((s) => s.id)).toEqual(['kadikoy-ascii']);
  });

  it('ilçesi bilinmeyen istasyon ilçe seçiliyken elenir', () => {
    expect(ilceyeGoreSuz(liste, ['Serdivan']).some((s) => s.id === 'ilcesiz')).toBe(false);
  });
});

describe('fiyata göre sıralama: operatör tarifesi', () => {
  const MERKEZ = { latitude: 40, longitude: 30 };
  // TomTom'da `price` hep null; fiyat operatör tablosundan (`priceFor`) geliyor.
  const tarife: Record<string, number> = { trugo: 14.98, oncharge: 13.5, zes: 12.99 };
  const fiyatOf = (s: Station) => tarife[s.id] ?? null;
  const liste = [
    istasyon('bilinmeyen', 40),
    istasyon('trugo', 40),
    istasyon('zes', 40),
    istasyon('oncharge', 40),
  ];

  it('ham fiyat alanı boşken fiyatOf ile sıralar, bilinmeyen sona gider', () => {
    expect(
      siraliIstasyonlar(liste, { anahtar: 'price', yon: 'asc' }, MERKEZ, fiyatOf).map(
        (x) => x.station.id,
      ),
    ).toEqual(['zes', 'oncharge', 'trugo', 'bilinmeyen']);
  });

  it('yüksekten düşüğe: bilinmeyen yine sonda', () => {
    expect(
      siraliIstasyonlar(liste, { anahtar: 'price', yon: 'desc' }, MERKEZ, fiyatOf).map(
        (x) => x.station.id,
      ),
    ).toEqual(['trugo', 'oncharge', 'zes', 'bilinmeyen']);
  });

  it('fiyatOf verilmezse eski davranış: yalnız ham metin okunur (tarife yok → sıra değişmez)', () => {
    expect(
      siraliIstasyonlar(liste, { anahtar: 'price', yon: 'asc' }, MERKEZ).map((x) => x.station.id),
    ).toEqual(['bilinmeyen', 'trugo', 'zes', 'oncharge']);
  });

  it('fiyatOf yalnız fiyat sıralamasında kullanılır', () => {
    let cagri = 0;
    siraliIstasyonlar(liste, { anahtar: 'distance', yon: 'asc' }, MERKEZ, (s) => {
      cagri++;
      return fiyatOf(s);
    });
    expect(cagri).toBe(0);
  });
});

describe('fiyatEtiketi', () => {
  it('detay ekranıyla aynı biçim: virgül, gereksiz sıfır yok', () => {
    expect(fiyatEtiketi(14.98)).toBe('≈ 14,98 ₺/kWh');
    expect(fiyatEtiketi(13.5)).toBe('≈ 13,5 ₺/kWh');
    expect(fiyatEtiketi(9)).toBe('≈ 9 ₺/kWh');
  });

  it('birimsiz (liste satırı): boşluklar bölünmez, birim yok', () => {
    expect(fiyatEtiketi(14.98, false)).toBe('≈\u00A014,98\u00A0₺');
    expect(fiyatEtiketi(14.98, false)).not.toContain(' ');
  });
});

describe('eşitlikte yakın olan önce', () => {
  const MERKEZ = { latitude: 40, longitude: 30 };
  // Aynı güç / aynı tarife: grup içinde sıra mesafeye göre olmalı.
  const liste = [
    istasyon('uzak', 40.2, { maxPowerKw: 22 }),
    istasyon('yakin', 40.01, { maxPowerKw: 22 }),
    istasyon('orta', 40.1, { maxPowerKw: 22 }),
    istasyon('guclu', 40.3, { maxPowerKw: 180 }),
  ];

  it('güç eşitken yakın olan önce; güç farkı yine belirleyici', () => {
    expect(
      siraliIstasyonlar(liste, { anahtar: 'power', yon: 'desc' }, MERKEZ).map((x) => x.station.id),
    ).toEqual(['guclu', 'yakin', 'orta', 'uzak']);
    expect(
      siraliIstasyonlar(liste, { anahtar: 'power', yon: 'asc' }, MERKEZ).map((x) => x.station.id),
    ).toEqual(['yakin', 'orta', 'uzak', 'guclu']);
  });

  it('fiyat eşitken ve bilinmeyenler kendi içinde yakından uzağa', () => {
    const tarife: Record<string, number> = { a: 9.99, b: 9.99, c: 12.99 };
    const f = [
      istasyon('b', 40.2),
      istasyon('bilinmeyen-uzak', 40.5),
      istasyon('c', 40.01),
      istasyon('a', 40.1),
      istasyon('bilinmeyen-yakin', 40.02),
    ];
    expect(
      siraliIstasyonlar(
        f,
        { anahtar: 'price', yon: 'asc' },
        MERKEZ,
        (s) => tarife[s.id] ?? null,
      ).map((x) => x.station.id),
    ).toEqual(['a', 'b', 'c', 'bilinmeyen-yakin', 'bilinmeyen-uzak']);
  });

  it('konum yoksa eşitlik sırayı bozmaz', () => {
    expect(
      siraliIstasyonlar(liste, { anahtar: 'power', yon: 'desc' }, null).map((x) => x.station.id),
    ).toEqual(['guclu', 'uzak', 'yakin', 'orta']);
  });
});
