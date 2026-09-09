import { expect, test } from 'vitest';
import { islePlaceSonuclari, type TomTomHamYer } from '@/services/providers/placeSearch';

const konum = (lat: number, lon: number) => ({ position: { lat, lon } });

test('coğrafya — il (CountrySubdivision) → kind "city", ad municipality/countrySubdivision', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'geo-1',
      type: 'Geography',
      entityType: 'CountrySubdivision',
      address: { freeformAddress: 'Samsun', countrySubdivision: 'Samsun' },
      ...konum(41.29, 36.33),
    },
  ];
  const [r] = islePlaceSonuclari(ham, 'samsun');
  expect(r.kind).toBe('city');
  expect(r.name).toBe('Samsun');
});

test('coğrafya — ilçe/şehir (Municipality) → kind "district"', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'geo-2',
      type: 'Geography',
      entityType: 'Municipality',
      address: { freeformAddress: 'Serdivan, Sakarya', municipality: 'Serdivan' },
      ...konum(40.77, 30.36),
    },
  ];
  expect(islePlaceSonuclari(ham, 'serdivan')[0].kind).toBe('district');
});

test('POI sınıflandırması → kind (benzin / şarj / yemek / diğer)', () => {
  const poi = (code: string, name: string, lat: number): TomTomHamYer => ({
    id: `poi-${code}`,
    type: 'POI',
    poi: { name, classifications: [{ code }] },
    address: { freeformAddress: `${name} adresi` },
    ...konum(lat, 30),
  });
  const out = islePlaceSonuclari(
    [
      poi('PETROL_STATION', 'Shell', 40.1),
      poi('ELECTRIC_VEHICLE_STATION', 'Trugo', 40.2),
      poi('RESTAURANT', 'Köfteci', 40.3),
      poi('SHOPPING_CENTER', 'AVM', 40.4),
    ],
    'x',
  );
  expect(out.map((r) => r.kind)).toEqual(['fuel', 'charging', 'food', 'poi']);
  expect(out[0].name).toBe('Shell');
});

test('adres tipleri → kind "address"', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'addr-1',
      type: 'Point Address',
      address: {
        freeformAddress: 'Kudüs Cd. 19, Adapazarı',
        streetName: 'Kudüs Caddesi',
        streetNumber: '19',
      },
      ...konum(40.78, 30.4),
    },
  ];
  const [r] = islePlaceSonuclari(ham, 'kudüs');
  expect(r.kind).toBe('address');
  expect(r.name).toBe('Kudüs Caddesi 19');
});

test('geçersiz kayıt (konum yok / id yok) atılır', () => {
  const ham: TomTomHamYer[] = [
    { id: 'yok-konum', type: 'POI', poi: { name: 'X' } },
    { type: 'POI', poi: { name: 'Y' }, ...konum(40, 30) },
    {
      id: 'ok',
      type: 'POI',
      poi: { name: 'Z' },
      address: { freeformAddress: 'Z' },
      ...konum(40, 30),
    },
  ];
  expect(islePlaceSonuclari(ham, 'x').map((r) => r.id)).toEqual(['ok']);
});

test('yinelenen ayıklama — aynı ad + ~100 m koordinat tek kayıt', () => {
  const dup = (id: string, lat: number): TomTomHamYer => ({
    id,
    type: 'POI',
    poi: { name: 'Trugo' },
    address: { freeformAddress: 'Trugo, Serdivan' },
    ...konum(lat, 30.36),
  });
  const out = islePlaceSonuclari([dup('a', 40.77), dup('b', 40.70005), dup('c', 40.7701)], 'trugo');
  expect(out).toHaveLength(2);
  expect(out[0].id).toBe('a');
});

test('sıralama — coğrafya sonuçları POI/adresten önce gelir', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'poi',
      type: 'POI',
      poi: { name: 'Samsun Bayi' },
      address: { freeformAddress: 'a' },
      ...konum(41, 36),
    },
    {
      id: 'geo',
      type: 'Geography',
      entityType: 'CountrySubdivision',
      address: { freeformAddress: 'Samsun', countrySubdivision: 'Samsun' },
      ...konum(41.3, 36.3),
    },
    {
      id: 'addr',
      type: 'Point Address',
      address: { freeformAddress: 'Samsun Sk. 5' },
      ...konum(41.1, 36.1),
    },
  ];
  expect(islePlaceSonuclari(ham, 'samsun').map((r) => r.id)).toEqual(['geo', 'poi', 'addr']);
});

test('marka çakışması — "samsun" araması "Samsung" işletmelerini eler, coğrafya kalır', () => {
  const poi = (id: string, name: string, lat: number): TomTomHamYer => ({
    id,
    type: 'POI',
    poi: { name },
    address: { freeformAddress: `${name}, Adapazarı` },
    ...konum(lat, 30.4),
  });
  const ham: TomTomHamYer[] = [
    {
      id: 'geo',
      type: 'Geography',
      entityType: 'CountrySubdivision',
      address: { freeformAddress: 'Samsun', countrySubdivision: 'Samsun' },
      ...konum(41.29, 36.33),
    },
    poi('s1', 'Samsung', 40.78),
    poi('s2', 'Samsung', 40.79),
    poi('s3', 'Sakarya Samsunlular Derneği', 40.77),
  ];
  expect(islePlaceSonuclari(ham, 'samsun').map((r) => r.name)).toEqual(['Samsun']);
});

test('alaka filtresi — sorgu adda TAM KELİME olarak geçen POI kalır (ayraçlar bölünür)', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'geo',
      type: 'Geography',
      entityType: 'Municipality',
      address: { freeformAddress: 'Serdivan, Sakarya', municipality: 'Serdivan' },
      ...konum(40.77, 30.36),
    },
    {
      id: 'avm',
      type: 'POI',
      poi: { name: 'Serdivan Alışveriş Merkezi' },
      address: { freeformAddress: 'Serdivan AVM' },
      ...konum(40.78, 30.37),
    },
    {
      id: 'sarj',
      type: 'POI',
      poi: { name: 'Trugo-Serdivan/AVM', classifications: [{ code: 'ELECTRIC_VEHICLE_STATION' }] },
      address: { freeformAddress: 'Trugo' },
      ...konum(40.79, 30.38),
    },
  ];
  expect(
    islePlaceSonuclari(ham, 'serdivan')
      .map((r) => r.id)
      .sort(),
  ).toEqual(['avm', 'geo', 'sarj']);
});

test('çok kelimeli sorguda alaka filtresi uygulanmaz (fuzzy serbest)', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'poi',
      type: 'POI',
      poi: { name: 'Menderes İş Merkezi' },
      address: { freeformAddress: 'Adnan Menderes Cd.' },
      ...konum(40.78, 30.4),
    },
  ];
  expect(islePlaceSonuclari(ham, 'adnan menderes').map((r) => r.name)).toEqual([
    'Menderes İş Merkezi',
  ]);
});

test('kısa sorguda (<4 harf) alaka filtresi uygulanmaz', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'geo',
      type: 'Geography',
      entityType: 'CountrySubdivision',
      address: { freeformAddress: 'Rize', countrySubdivision: 'Rize' },
      ...konum(41.02, 40.52),
    },
    {
      id: 'poi',
      type: 'POI',
      poi: { name: 'Rizespor Kulübü' },
      address: { freeformAddress: 'Rizespor' },
      ...konum(41.03, 40.53),
    },
  ];
  expect(islePlaceSonuclari(ham, 'riz')).toHaveLength(2);
});

test('alaka filtresi her sonucu elerse ham sonuçlara düşülür (boş liste gösterme)', () => {
  const ham: TomTomHamYer[] = [
    {
      id: 'poi',
      type: 'POI',
      poi: { name: 'Zzz Cafe' },
      address: { freeformAddress: 'Zzz' },
      ...konum(40, 30),
    },
  ];
  expect(islePlaceSonuclari(ham, 'qwerty')).toHaveLength(1);
});
