import { describe, expect, test } from 'vitest';
import {
  SUTUNLAR,
  aracCsvOku,
  aracSatirlariniDogrula,
  csvAyristir,
  egriOku,
  yuklenebilirSatirlar,
  type Bulgu,
  type Satir,
} from '../scripts/aracVerisi';

/**
 * G-26'daki her kural için bir doğru, bir yanlış örnek. Değerler örnek
 * amaçlı — gerçek araç verisi `data/arac-ozellikleri.csv` içinde ve orada
 * her değerin kaynağı var.
 */

const BUGUN = new Date('2026-10-16T12:00:00Z');
const K = 'https://ornek.com.tr/teknik.pdf';

/** Kurallardan geçen eksiksiz bir satır; testler tek alanı bozar. */
const temiz = (o: Partial<Satir> = {}): Satir => ({
  id: 'ornek-ev-uzun-menzil',
  marka: 'Örnek',
  model: 'EV',
  varyant: 'Uzun Menzil',
  arac_turu: 'binek',
  model_yili: '2026',
  brut_batarya_kwh: '80',
  brut_batarya_kaynak: K,
  net_batarya_kwh: '77',
  net_batarya_kaynak: K,
  tuketim_kwh_100km: '17',
  tuketim_kaynak: K,
  menzil_km: '450', // 77 / 17 × 100 ≈ 453
  menzil_kaynak: K,
  dc_guc_kw: '150',
  dc_guc_kaynak: K,
  ac_guc_kw: '11',
  ac_guc_kaynak: K,
  soketler: 'Type 2;CCS2',
  soketler_kaynak: K,
  dc_sarj_suresi_dk: '28',
  dc_sarj_baslangic_yuzde: '10',
  dc_sarj_bitis_yuzde: '80',
  dc_sarj_kaynak: K,
  sarj_egrisi: '',
  sarj_egrisi_kaynak: '',
  kontrol_tarihi: '2026-10-16',
  durum: 'dogrulandi',
  notlar: '',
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

const csv = (...satirlar: Satir[]) =>
  [SUTUNLAR.join(','), ...satirlar.map((s) => SUTUNLAR.map((c) => s[c]).join(','))].join('\n');

test('eksiksiz bir satırda hiç bulgu yok', () => {
  expect(dogrula(temiz())).toEqual([]);
});

describe('CSV okuma', () => {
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

  test('şablonla aynı başlıktaki dosya okunuyor, satır numarası korunuyor', () => {
    const { satirlar, bulgular } = aracCsvOku(csv(temiz(), temiz({ id: 'ikinci', varyant: 'B' })));
    expect(bulgular).toEqual([]);
    expect(satirlar.map((s) => [s.satirNo, s.degerler.id])).toEqual([
      [2, 'ornek-ev-uzun-menzil'],
      [3, 'ikinci'],
    ]);
  });

  test('eksik sütunlu başlık reddediliyor', () => {
    const { bulgular } = aracCsvOku('id,marka\n');
    expect(bulgular[0].mesaj).toMatch(/eksik sütun/);
  });

  test('sütun sayısı tutmayan satır hata, diğer satırlar okunuyor', () => {
    const metin = `${csv(temiz())}\nbozuk,satir`;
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
    expect(alanlar(hatalar(dogrula(temiz({ marka: '' }))))).toContain('marka');
    expect(alanlar(hatalar(dogrula(temiz({ kontrol_tarihi: '' }))))).toContain('kontrol_tarihi');
  });

  test('id küçük harf, rakam, tire olmalı', () => {
    expect(alanlar(hatalar(dogrula(temiz({ id: 'Togg T10X' }))))).toContain('id');
  });

  test('araç türü ve durum yalnızca izinli değerler', () => {
    expect(alanlar(hatalar(dogrula(temiz({ arac_turu: 'suv' }))))).toContain('arac_turu');
    expect(alanlar(hatalar(dogrula(temiz({ durum: 'tamam' }))))).toContain('durum');
  });

  test('şüpheli satırda not zorunlu', () => {
    expect(alanlar(hatalar(dogrula(temiz({ durum: 'supheli' }))))).toContain('notlar');
    expect(dogrula(temiz({ durum: 'supheli', notlar: 'DC gücü versiyon başına yok' }))).toEqual([]);
  });

  test('virgüllü ondalık açık mesajla reddediliyor', () => {
    const h = hatalar(dogrula(temiz({ brut_batarya_kwh: '52,4' })));
    expect(h[0].mesaj).toMatch(/nokta/);
  });
});

describe('boş kaynak (G-23)', () => {
  test('değer dolu, kaynak boşsa hata', () => {
    expect(alanlar(hatalar(dogrula(temiz({ menzil_kaynak: '' }))))).toContain('menzil_kaynak');
  });

  test('kaynak bir web adresi olmalı', () => {
    const h = hatalar(dogrula(temiz({ menzil_kaynak: 'Togg kataloğu' })));
    expect(alanlar(h)).toContain('menzil_kaynak');
  });

  test('bilinmeyen değer boş bırakılabilir — tahmin yerine boşluk', () => {
    expect(dogrula(temiz({ net_batarya_kwh: '', net_batarya_kaynak: '' }))).toEqual([]);
  });

  test('kaynak var ama değer boşsa uyarı', () => {
    expect(alanlar(uyarilar(dogrula(temiz({ net_batarya_kwh: '' }))))).toContain(
      'net_batarya_kaynak',
    );
  });
});

describe('yinelenen satır', () => {
  test('aynı id iki kez', () => {
    const b = dogrula(temiz(), temiz({ varyant: 'Başka' }));
    expect(hatalar(b)[0]).toMatchObject({ satir: 3, alan: 'id' });
  });

  test('aynı marka+model+varyant+yıl, büyük/küçük harf farkı olsa da', () => {
    const b = dogrula(temiz(), temiz({ id: 'baska-id', marka: 'ÖRNEK', varyant: 'uzun  menzil' }));
    expect(alanlar(hatalar(b))).toContain('varyant');
  });

  test('aynı varyantın farklı model yılı yinelenme sayılmıyor', () => {
    expect(dogrula(temiz(), temiz({ id: 'eski', model_yili: '2024' }))).toEqual([]);
  });
});

describe('tutarlılık kuralları (G-26)', () => {
  test('net batarya brütten büyük olamaz', () => {
    const h = hatalar(dogrula(temiz({ net_batarya_kwh: '81' })));
    expect(alanlar(h)).toContain('net_batarya_kwh');
  });

  test('DC güç var ama DC soket yok', () => {
    const h = hatalar(dogrula(temiz({ soketler: 'Type 2' })));
    expect(h.find((x) => x.alan === 'soketler')?.mesaj).toMatch(/DC soket yok/);
  });

  test('DC gücü olmayan araçta yalnızca AC soket sorun değil', () => {
    expect(
      dogrula(
        temiz({
          dc_guc_kw: '',
          dc_guc_kaynak: '',
          soketler: 'Type 2',
          dc_sarj_suresi_dk: '',
          dc_sarj_baslangic_yuzde: '',
          dc_sarj_bitis_yuzde: '',
          dc_sarj_kaynak: '',
        }),
      ),
    ).toEqual([]);
  });

  test("AC güç 22 kW'ı aşamaz", () => {
    expect(alanlar(hatalar(dogrula(temiz({ ac_guc_kw: '22' }))))).not.toContain('ac_guc_kw');
    expect(alanlar(hatalar(dogrula(temiz({ ac_guc_kw: '43' }))))).toContain('ac_guc_kw');
  });

  test('tanınmayan ya da tekrarlanan soket', () => {
    expect(alanlar(hatalar(dogrula(temiz({ soketler: 'Type 2;GB/T' }))))).toContain('soketler');
    expect(alanlar(hatalar(dogrula(temiz({ soketler: 'CCS2;CCS2' }))))).toContain('soketler');
  });

  test('aralık dışı değer (birim hatası: Wh/km yerine kWh/100 km)', () => {
    expect(alanlar(hatalar(dogrula(temiz({ tuketim_kwh_100km: '170' }))))).toContain(
      'tuketim_kwh_100km',
    );
  });

  test('şarj süresi aralıksız yazılamaz, bitiş başlangıçtan büyük olmalı', () => {
    expect(alanlar(hatalar(dogrula(temiz({ dc_sarj_baslangic_yuzde: '' }))))).toContain(
      'dc_sarj_baslangic_yuzde',
    );
    expect(
      alanlar(
        hatalar(dogrula(temiz({ dc_sarj_baslangic_yuzde: '80', dc_sarj_bitis_yuzde: '20' }))),
      ),
    ).toContain('dc_sarj_bitis_yuzde');
  });

  test('20→80 süresi 10→80 diye dönüştürülmeden olduğu gibi saklanabiliyor', () => {
    expect(dogrula(temiz({ dc_sarj_baslangic_yuzde: '20' }))).toEqual([]);
  });

  test('model yılı ve kontrol tarihi', () => {
    expect(alanlar(hatalar(dogrula(temiz({ model_yili: '2030' }))))).toContain('model_yili');
    expect(alanlar(hatalar(dogrula(temiz({ kontrol_tarihi: '2026-02-31' }))))).toContain(
      'kontrol_tarihi',
    );
    expect(alanlar(hatalar(dogrula(temiz({ kontrol_tarihi: '2026-12-01' }))))).toContain(
      'kontrol_tarihi',
    );
  });
});

describe('uyarılar (G-26)', () => {
  test("menzil ile net ÷ tüketim × 100 arasında %20'den fazla fark", () => {
    // 77 / 17 × 100 ≈ 453 km; 600 km %32 fazla
    const u = uyarilar(dogrula(temiz({ menzil_km: '600' })));
    expect(u[0]).toMatchObject({ alan: 'menzil_km' });
    expect(u[0].mesaj).toMatch(/%32/);
  });

  test('%20 içindeki fark uyarı değil', () => {
    expect(dogrula(temiz({ menzil_km: '520' }))).toEqual([]); // ~%15
  });

  test('12 aydan eski kontrol tarihi', () => {
    expect(alanlar(uyarilar(dogrula(temiz({ kontrol_tarihi: '2025-10-15' }))))).toContain(
      'kontrol_tarihi',
    );
    expect(dogrula(temiz({ kontrol_tarihi: '2025-10-17' }))).toEqual([]);
  });
});

describe('şarj eğrisi', () => {
  test('geçerli eğri', () => {
    expect(egriOku('10:150;50:120;80:60')).toEqual([
      { yuzde: 10, kw: 150 },
      { yuzde: 50, kw: 120 },
      { yuzde: 80, kw: 60 },
    ]);
  });

  test('yüzdeler artan sırada ve 0–100 arasında olmalı', () => {
    expect(egriOku('50:100;40:90')).toMatch(/artan/);
    expect(egriOku('10:100;120:50')).toMatch(/0–100/);
    expect(egriOku('10:100')).toMatch(/iki nokta/);
  });

  test('bozuk eğri satırda hata olarak çıkıyor', () => {
    const h = hatalar(dogrula(temiz({ sarj_egrisi: '10-150', sarj_egrisi_kaynak: K })));
    expect(alanlar(h)).toContain('sarj_egrisi');
  });
});

test('veri tabanına yalnızca hatasız "dogrulandi" satırlar girer (G-25)', () => {
  const satirlar = [
    temiz(),
    temiz({ id: 'supheli-satir', varyant: 'S', durum: 'supheli', notlar: 'katalogda yok' }),
    temiz({ id: 'hatali-satir', varyant: 'H', net_batarya_kwh: '90' }),
  ].map((degerler, i) => ({ satirNo: i + 2, degerler }));
  const bulgular = aracSatirlariniDogrula(satirlar, BUGUN);
  expect(yuklenebilirSatirlar(satirlar, bulgular).map((s) => s.degerler.id)).toEqual([
    'ornek-ev-uzun-menzil',
  ]);
});
