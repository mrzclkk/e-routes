import { describe, expect, test } from 'vitest';
import {
  SUTUNLAR,
  aracCsvOku,
  aracCsvYaz,
  aracSatirlariniDogrula,
  csvAyristir,
  egriOku,
  katalogKimligi,
  yuklenebilirSatirlar,
  type Bulgu,
  type Satir,
} from '../scripts/vehicleCatalogCsv';

/**
 * G-26'daki her kural için bir doğru, bir yanlış örnek. Değerler örnek
 * amaçlı — gerçek araç verisi `scripts/data/vehicleCatalog.csv` içinde ve
 * orada her değerin kaynağı var.
 */

const BUGUN = new Date('2026-10-16T12:00:00Z');
const K = 'https://ornek.com.tr/teknik.pdf';

/** Kurallardan geçen eksiksiz bir satır; testler tek alanı bozar. */
const temiz = (o: Partial<Satir> = {}): Satir => ({
  id: 'ornek-ev-uzun-menzil',
  make: 'Örnek',
  model: 'EV Uzun Menzil',
  variant: 'Uzun Menzil',
  vehicleType: 'binek',
  modelYearFrom: '2026',
  modelYearTo: '',
  batteryCapacityKwh: '80',
  batteryCapacityKwhSource: K,
  usableBatteryKwh: '77',
  usableBatteryKwhSource: K,
  consumptionKwhPer100km: '17',
  consumptionKwhPer100kmSource: K,
  wltpRangeKm: '450', // 77 / 17 × 100 ≈ 453
  wltpRangeKmSource: K,
  maxChargePowerKw: '150',
  maxChargePowerKwSource: K,
  maxAcPowerKw: '11',
  maxAcPowerKwSource: K,
  connectorTypes: 'Type 2;CCS2',
  connectorTypesSource: K,
  dcChargeMinutes: '28',
  dcChargeFromPercent: '10',
  dcChargeToPercent: '80',
  dcChargeSource: K,
  chargeCurve: '',
  chargeCurveSource: '',
  checkedAt: '2026-10-16',
  checkedBy: 'Esma',
  status: 'doğrulandı',
  notes: '',
  ...o,
});

const dogrula = (...satirlar: Satir[]): Bulgu[] =>
  aracSatirlariniDogrula(
    satirlar.map((degerler, i) => ({ satirNo: i + 2, degerler })),
    BUGUN,
  );
const hatalar = (b: Bulgu[]) => b.filter((x) => x.seviye === 'hata');
const uyarilar = (b: Bulgu[]) => b.filter((x) => x.seviye === 'uyari');
const alanlar = (b: Bulgu[]) => b.map((x) => x.alan);

test('eksiksiz bir satırda hiç bulgu yok', () => {
  expect(dogrula(temiz())).toEqual([]);
});

describe('kimlik (Firestore vehicleCatalog belge kimliği)', () => {
  test('seedVehicleCatalog.ts → belgeKimligi ile aynı sonuç', () => {
    // Firestore Console'da görülen gerçek belge kimlikleri (KT-1 notu).
    expect(katalogKimligi('Togg', 'T10X V1 RWD Uzun Menzil')).toBe('togg-t10x-v1-rwd-uzun-menzil');
    expect(katalogKimligi('Mercedes-Benz', 'EQA')).toBe('mercedes-benz-eqa');
    expect(katalogKimligi('MG', 'MG4 Electric')).toBe('mg-mg4-electric');
    expect(katalogKimligi('Tesla', 'Model Y Dört Çeker')).toBe('tesla-model-y-dort-ceker');
  });

  test("id make + model'den türetilenle aynı değilse hata", () => {
    const h = hatalar(dogrula(temiz({ id: 'ornek-ev' })));
    expect(h.find((x) => x.alan === 'id')?.mesaj).toMatch(/ornek-ev-uzun-menzil/);
  });
});

describe('CSV okuma ve yazma', () => {
  test('çift tırnak içindeki virgül ve "" kaçışı', () => {
    const k = csvAyristir('a,"b, c","d ""e"""\r\n1,2,3\n');
    expect(k).toEqual([
      { satirNo: 1, alanlar: ['a', 'b, c', 'd "e"'] },
      { satirNo: 2, alanlar: ['1', '2', '3'] },
    ]);
  });

  test('BOM ve dosya sonundaki boş satır sorun çıkarmıyor', () => {
    expect(csvAyristir('﻿a,b\n\n')).toEqual([{ satirNo: 1, alanlar: ['a', 'b'] }]);
  });

  test('kapanmamış tırnak açıkça hata veriyor', () => {
    expect(() => csvAyristir('a,"b\n1,2')).toThrow(/tırnak/);
  });

  test('yazıp okuyunca aynı satırlar geri geliyor (notlarda virgül ve tırnak olsa da)', () => {
    const s = [temiz({ notes: 'brüt, "WLTP" değil' }), temiz({ id: 'b-x', make: 'B', model: 'X' })];
    const { satirlar, bulgular } = aracCsvOku(aracCsvYaz(s));
    expect(bulgular).toEqual([]);
    expect(satirlar.map((r) => r.degerler)).toEqual(s);
    expect(satirlar.map((r) => r.satirNo)).toEqual([2, 3]);
  });

  test('eksik sütunlu başlık reddediliyor', () => {
    const { bulgular } = aracCsvOku('id,make\n');
    expect(bulgular[0].mesaj).toMatch(/eksik sütun/);
  });

  test('sütun sayısı tutmayan satır hata, diğer satırlar okunuyor', () => {
    const metin = `${aracCsvYaz([temiz()])}bozuk,satir\n`;
    const { satirlar, bulgular } = aracCsvOku(metin);
    expect(satirlar).toHaveLength(1);
    expect(bulgular[0]).toMatchObject({ seviye: 'hata', satir: 3, alan: 'satır' });
  });

  test('boş şablon (yalnızca başlık) geçerli', () => {
    expect(aracCsvOku(`${SUTUNLAR.join(',')}\n`)).toEqual({ satirlar: [], bulgular: [] });
  });
});

describe('zorunlu alanlar ve biçim', () => {
  test('zorunlu alan boşsa hata', () => {
    expect(alanlar(hatalar(dogrula(temiz({ variant: '' }))))).toContain('variant');
    expect(alanlar(hatalar(dogrula(temiz({ checkedAt: '' }))))).toContain('checkedAt');
    expect(alanlar(hatalar(dogrula(temiz({ checkedBy: '' }))))).toContain('checkedBy');
  });

  test('araç türü ve durum yalnızca izinli değerler', () => {
    expect(alanlar(hatalar(dogrula(temiz({ vehicleType: 'suv' }))))).toContain('vehicleType');
    expect(alanlar(hatalar(dogrula(temiz({ status: 'dogrulandi' }))))).toContain('status');
    expect(dogrula(temiz({ status: 'taslak' }))).toEqual([]);
  });

  test('şüpheli satırda not zorunlu', () => {
    expect(alanlar(hatalar(dogrula(temiz({ status: 'şüpheli' }))))).toContain('notes');
    expect(dogrula(temiz({ status: 'şüpheli', notes: 'DC gücü versiyon başına yok' }))).toEqual([]);
  });

  test('virgüllü ondalık açık mesajla reddediliyor', () => {
    const h = hatalar(dogrula(temiz({ batteryCapacityKwh: '52,4' })));
    expect(h[0].mesaj).toMatch(/nokta/);
  });
});

describe('boş kaynak (G-23)', () => {
  test('değer dolu, kaynak boşsa hata', () => {
    expect(alanlar(hatalar(dogrula(temiz({ wltpRangeKmSource: '' }))))).toContain(
      'wltpRangeKmSource',
    );
  });

  test('kaynak bir web adresi olmalı', () => {
    const h = hatalar(dogrula(temiz({ wltpRangeKmSource: 'Togg kataloğu' })));
    expect(alanlar(h)).toContain('wltpRangeKmSource');
  });

  test('bilinmeyen değer boş bırakılabilir — tahmin yerine boşluk', () => {
    expect(dogrula(temiz({ usableBatteryKwh: '', usableBatteryKwhSource: '' }))).toEqual([]);
  });

  test('kaynak var ama değer boşsa uyarı', () => {
    expect(alanlar(uyarilar(dogrula(temiz({ usableBatteryKwh: '' }))))).toContain(
      'usableBatteryKwhSource',
    );
  });
});

describe('yinelenen satır', () => {
  test('aynı id iki kez', () => {
    const b = dogrula(temiz(), temiz({ variant: 'Başka' }));
    expect(hatalar(b)[0]).toMatchObject({ satir: 3, alan: 'id' });
  });

  test('aynı make+model+variant+yıl, büyük/küçük harf farkı olsa da', () => {
    const b = dogrula(
      temiz(),
      temiz({ id: 'ornek-ev-uzun-menzil-2', model: 'EV Uzun Menzil 2', variant: 'uzun  menzil' }),
      temiz({ id: 'ornek-ev-uzun-menzil', make: 'ÖRNEK', variant: 'Uzun Menzil' }),
    );
    expect(alanlar(hatalar(b))).toContain('variant');
  });

  test('aynı varyantın farklı model yılı yinelenme sayılmıyor', () => {
    expect(
      dogrula(
        temiz(),
        temiz({ id: 'ornek-ev-uzun-menzil-24', model: 'EV Uzun Menzil 24', modelYearFrom: '2024' }),
      ),
    ).toEqual([]);
  });
});

describe('tutarlılık kuralları (G-26)', () => {
  test('net batarya brütten büyük olamaz', () => {
    const h = hatalar(dogrula(temiz({ usableBatteryKwh: '81' })));
    expect(alanlar(h)).toContain('usableBatteryKwh');
  });

  test('DC güç var ama DC soket yok', () => {
    const h = hatalar(dogrula(temiz({ connectorTypes: 'Type 2' })));
    expect(h.find((x) => x.alan === 'connectorTypes')?.mesaj).toMatch(/DC soket yok/);
  });

  test('DC gücü olmayan araçta yalnızca AC soket sorun değil', () => {
    expect(
      dogrula(
        temiz({
          maxChargePowerKw: '',
          maxChargePowerKwSource: '',
          connectorTypes: 'Type 2',
          dcChargeMinutes: '',
          dcChargeFromPercent: '',
          dcChargeToPercent: '',
          dcChargeSource: '',
        }),
      ),
    ).toEqual([]);
  });

  test("AC güç 22 kW'ı aşamaz", () => {
    expect(alanlar(hatalar(dogrula(temiz({ maxAcPowerKw: '22' }))))).not.toContain('maxAcPowerKw');
    expect(alanlar(hatalar(dogrula(temiz({ maxAcPowerKw: '43' }))))).toContain('maxAcPowerKw');
  });

  test('tanınmayan ya da tekrarlanan soket', () => {
    expect(alanlar(hatalar(dogrula(temiz({ connectorTypes: 'Type 2;GB/T' }))))).toContain(
      'connectorTypes',
    );
    expect(alanlar(hatalar(dogrula(temiz({ connectorTypes: 'CCS2;CCS2' }))))).toContain(
      'connectorTypes',
    );
  });

  test('aralık dışı değer (birim hatası: Wh/km yerine kWh/100 km)', () => {
    expect(alanlar(hatalar(dogrula(temiz({ consumptionKwhPer100km: '170' }))))).toContain(
      'consumptionKwhPer100km',
    );
  });

  test('şarj süresi aralıksız yazılamaz, bitiş başlangıçtan büyük olmalı', () => {
    expect(alanlar(hatalar(dogrula(temiz({ dcChargeFromPercent: '' }))))).toContain(
      'dcChargeFromPercent',
    );
    expect(
      alanlar(hatalar(dogrula(temiz({ dcChargeFromPercent: '80', dcChargeToPercent: '20' })))),
    ).toContain('dcChargeToPercent');
  });

  test('20→80 süresi 10→80 diye dönüştürülmeden olduğu gibi saklanabiliyor', () => {
    expect(dogrula(temiz({ dcChargeFromPercent: '20' }))).toEqual([]);
  });

  test('model yılları ve kontrol tarihi', () => {
    expect(alanlar(hatalar(dogrula(temiz({ modelYearFrom: '2030' }))))).toContain('modelYearFrom');
    expect(
      alanlar(hatalar(dogrula(temiz({ modelYearFrom: '2024', modelYearTo: '2023' })))),
    ).toContain('modelYearTo');
    expect(dogrula(temiz({ modelYearFrom: '2020', modelYearTo: '2024' }))).toEqual([]);
    expect(alanlar(hatalar(dogrula(temiz({ checkedAt: '2026-02-31' }))))).toContain('checkedAt');
    expect(alanlar(hatalar(dogrula(temiz({ checkedAt: '2026-12-01' }))))).toContain('checkedAt');
  });
});

describe('uyarılar (G-26)', () => {
  test("menzil ile net ÷ tüketim × 100 arasında %20'den fazla fark", () => {
    // 77 / 17 × 100 ≈ 453 km; 600 km %32 fazla
    const u = uyarilar(dogrula(temiz({ wltpRangeKm: '600' })));
    expect(u[0]).toMatchObject({ alan: 'wltpRangeKm' });
    expect(u[0].mesaj).toMatch(/%32/);
  });

  test('%20 içindeki fark uyarı değil', () => {
    expect(dogrula(temiz({ wltpRangeKm: '520' }))).toEqual([]); // ~%15
  });

  test('12 aydan eski kontrol tarihi', () => {
    expect(alanlar(uyarilar(dogrula(temiz({ checkedAt: '2025-10-15' }))))).toContain('checkedAt');
    expect(dogrula(temiz({ checkedAt: '2025-10-17' }))).toEqual([]);
  });
});

describe('şarj eğrisi', () => {
  test('geçerli eğri', () => {
    expect(egriOku('10:150;50:120;80:60')).toEqual([
      { soc: 10, kw: 150 },
      { soc: 50, kw: 120 },
      { soc: 80, kw: 60 },
    ]);
  });

  test('yüzdeler artan sırada ve 0–100 arasında olmalı', () => {
    expect(egriOku('50:100;40:90')).toMatch(/artan/);
    expect(egriOku('10:100;120:50')).toMatch(/0–100/);
    expect(egriOku('10:100')).toMatch(/iki nokta/);
  });

  test('bozuk eğri satırda hata olarak çıkıyor', () => {
    const h = hatalar(dogrula(temiz({ chargeCurve: '10-150', chargeCurveSource: K })));
    expect(alanlar(h)).toContain('chargeCurve');
  });
});

test('veri tabanına yalnızca hatasız "doğrulandı" satırlar girer (G-25)', () => {
  const satirlar = [
    temiz(),
    temiz({ id: 'ornek-s', model: 'S', status: 'şüpheli', notes: 'katalogda yok' }),
    temiz({ id: 'ornek-t', model: 'T', status: 'taslak' }),
    temiz({ id: 'ornek-h', model: 'H', usableBatteryKwh: '90' }),
  ].map((degerler, i) => ({ satirNo: i + 2, degerler }));
  const bulgular = aracSatirlariniDogrula(satirlar, BUGUN);
  expect(yuklenebilirSatirlar(satirlar, bulgular).map((s) => s.degerler.id)).toEqual([
    'ornek-ev-uzun-menzil',
  ]);
});
