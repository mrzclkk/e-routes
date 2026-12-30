import { describe, expect, test } from 'vitest';
import {
  adresiCoz,
  illereAyir,
  istasyonaCevir,
  istasyonKimligi,
  kaydiSadelestir,
  type EpdkKaydi,
} from '../scripts/epdkStations';

const kayit = (degisen: Partial<EpdkKaydi> = {}): EpdkKaydi => ({
  sarjIstasyonuNo: 'ŞRJ/1',
  sarjIstasyonuAdi: 'Örnek  Otopark',
  marka: 'zes',
  adres: 'Örnek Mahallesi Deneme Caddesi  No:1 Çankaya / ANKARA',
  hizmetSekli: 'HALKA_ACIK',
  enlem: 39.9,
  boylam: 32.85,
  soketler: [
    { soketTuru: 'DC_CCS', soketGucu: '180' },
    { soketTuru: 'AC_TYPE2', soketGucu: '22' },
    { soketTuru: 'DC_CCS', soketGucu: '180' },
  ],
  ...degisen,
});

const istasyon = (degisen?: Partial<EpdkKaydi>) => {
  const sonuc = istasyonaCevir(kayit(degisen));
  if ('elendi' in sonuc) throw new Error(sonuc.elendi);
  return sonuc.station;
};

describe('istasyonaCevir', () => {
  test('kaydı uygulama tipine çevirir, aynı soketleri birleştirir', () => {
    expect(istasyon()).toEqual({
      id: 'epdk:1',
      source: 'ocm',
      attribution: {
        provider: 'EPDK Şarj@TR',
        providerUrl: null,
        license: 'resmî istasyon kaydı',
      },
      sourceId: 'ŞRJ/1',
      name: 'Örnek Otopark',
      coords: { latitude: 39.9, longitude: 32.85 },
      connectors: [
        { type: 'CCS2', powerKw: 180, count: 2 },
        { type: 'Type 2', powerKw: 22, count: 1 },
      ],
      connectorCount: 3,
      maxPowerKw: 180,
      currentType: 'dc',
      operator: 'zes',
      price: null,
      access: 'public',
      address: 'Örnek Mahallesi Deneme Caddesi No:1 Çankaya / ANKARA',
      town: 'Çankaya',
      province: 'Ankara',
      availability: 'unknown',
      availabilityId: null,
    });
  });

  test('özel istasyon işaretlenir, yalnız AC soket AC sayılır', () => {
    const s = istasyon({
      hizmetSekli: 'OZEL',
      soketler: [{ soketTuru: 'AC_TYPE2', soketGucu: '11' }],
    });
    expect(s.access).toBe('restricted');
    expect(s.currentType).toBe('ac');
  });

  test('tanınmayan soket ve bozuk güç uydurulmaz', () => {
    const s = istasyon({ soketler: [{ soketTuru: 'YENI', soketGucu: '' }] });
    expect(s.connectors).toEqual([{ type: 'other', powerKw: null, count: 1 }]);
    expect(s.maxPowerKw).toBeNull();
    expect(s.currentType).toBe('unknown');
  });

  test('adresteki il ile konum çelişirse istasyon elenir', () => {
    expect(istasyonaCevir(kayit({ enlem: 41.0, boylam: 29.0 }))).toEqual({
      elendi: 'konum-adres-celiskisi',
    });
  });

  test('adreste il yoksa konumdan bulunur, boş kadastro alanı silinir', () => {
    const s = istasyon({ adres: 'Örnek Köyü No:7/C ( Ada: - , Pafta: - , Parsel: - )' });
    expect(s.province).toBe('Ankara');
    expect(s.town).toBeNull();
    expect(s.address).toBe('Örnek Köyü No:7/C');
  });

  test('il bilinmiyor ve konum Türkiye dışındaysa ya da konum yoksa elenir', () => {
    expect(istasyonaCevir(kayit({ adres: '', enlem: 50, boylam: 10 }))).toEqual({
      elendi: 'turkiye-disi',
    });
    expect(istasyonaCevir(kayit({ enlem: Number.NaN }))).toEqual({ elendi: 'eksik-kayit' });
  });
});

test('kimlikte eğik çizgi kalmaz (Firestore belge kimliği)', () => {
  expect(istasyonKimligi('ŞRJ/7918')).toBe('epdk:7918');
  expect(istasyonKimligi('ABC/12/3')).toBe('epdk:ABC-12-3');
});

test('adres: Türkçe büyük harf ve iki kelimeli ilçe; büyükşehirde "Merkez" ilçe sayılmaz', () => {
  expect(adresiCoz('Sahil Yolu No:3 Merkez / IĞDIR')).toMatchObject({
    il: { name: 'Iğdır' },
    ilce: 'Merkez',
  });
  expect(adresiCoz('Gül Sokağı 19 Mayıs / SAMSUN').ilce).toBe('19 Mayıs');
  expect(adresiCoz('Gül Sokağı Merkez / BURSA')).toMatchObject({
    il: { name: 'Bursa' },
    ilce: null,
  });
});

test('sadeleştirme işletmeci kişi adını ve diğer alanları atar', () => {
  const ham = { ...kayit(), sarjIstasyonuIsletmecisi: 'Kişi Adı' };
  expect(JSON.stringify(kaydiSadelestir(ham))).not.toContain('Kişi Adı');
});

test('illere ayırır, aynı numarayı bir kez alır, elenenleri sayar', () => {
  const sonuc = illereAyir([
    kayit(),
    kayit(),
    kayit({
      sarjIstasyonuNo: 'ŞRJ/2',
      adres: 'Moda Kadıköy / İSTANBUL',
      enlem: 40.98,
      boylam: 29.02,
    }),
    kayit({ sarjIstasyonuNo: 'ŞRJ/3', enlem: 37, boylam: 28 }),
  ]);
  expect(sonuc.toplam).toBe(2);
  expect([...sonuc.iller.keys()].sort()).toEqual(['Ankara', 'İstanbul']);
  expect(sonuc.elenen['konum-adres-celiskisi']).toBe(1);
});
