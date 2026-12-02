/**
 * Araç kataloğu kaynak tablosu (V12 / G4; görev PDF'inde G-22 – G-26) —
 * CSV okuma ve doğrulama kuralları.
 *
 * Tek kaynak dosya `scripts/data/vehicleCatalog.csv`. Sütun adları
 * `docs/esma-gorevleri-2026-10-08.md` → G3/G4 ve hedef şemadaki
 * `vehicle_catalog` alanlarıyla aynı; Firestore `vehicleCatalog`, statik
 * yedek (`src/data/vehicleCatalog.ts`) ve yeni veri tabanı ileride bu
 * dosyadan üretilecek.
 *
 * Belgeden iki bilinçli sapma (gerekçe: `docs/arac-verisi-kaynaklari.md` §5):
 *   - Kaynak satır başına tek `source` değil, her değerin yanında
 *     (`…Source`): bir satırın değerleri farklı belgelerden gelebiliyor.
 *   - `dcChargeMinutes10to80` yerine süre + aralık
 *     (`dcChargeMinutes`, `dcChargeFromPercent`, `dcChargeToPercent`):
 *     üretici hangi aralığı veriyorsa o saklanır, başka aralığa çevrilmez.
 *
 * Bu dosya düz TS: Expo/`@/` alias yok, bağımlılık yok — hem komut satırında
 * (`npm run validate-vehicle-catalog`, tsx) hem Vitest'te çalışsın. Komut
 * satırı kısmı `validateVehicleCatalog.ts` içinde.
 */

/** CSV başlığı — sütun sırası da bu. Değiştirirsen `docs/arac-verisi-kaynaklari.md`'yi de güncelle. */
export const SUTUNLAR = [
  'id',
  'make',
  'model',
  'variant',
  'vehicleType',
  'modelYearFrom',
  'modelYearTo',
  'batteryCapacityKwh',
  'batteryCapacityKwhSource',
  'usableBatteryKwh',
  'usableBatteryKwhSource',
  'consumptionKwhPer100km',
  'consumptionKwhPer100kmSource',
  'wltpRangeKm',
  'wltpRangeKmSource',
  'maxChargePowerKw',
  'maxChargePowerKwSource',
  'maxAcPowerKw',
  'maxAcPowerKwSource',
  'connectorTypes',
  'connectorTypesSource',
  'dcChargeMinutes',
  'dcChargeFromPercent',
  'dcChargeToPercent',
  'dcChargeSource',
  'chargeCurve',
  'chargeCurveSource',
  'checkedAt',
  'checkedBy',
  'status',
  'notes',
] as const;

export type Sutun = (typeof SUTUNLAR)[number];
export type Satir = Record<Sutun, string>;

/** Her satırda boş olamayan alanlar. Değer alanları boş kalabilir: kaynağı yoksa boş kalmalı (G-23). */
export const ZORUNLU: readonly Sutun[] = [
  'id',
  'make',
  'model',
  'variant',
  'vehicleType',
  'checkedAt',
  'checkedBy',
  'status',
];

/** Değer alanı → o değerin kaynak adresi sütunu. */
export const KAYNAK_SUTUNU: Partial<Record<Sutun, Sutun>> = {
  batteryCapacityKwh: 'batteryCapacityKwhSource',
  usableBatteryKwh: 'usableBatteryKwhSource',
  consumptionKwhPer100km: 'consumptionKwhPer100kmSource',
  wltpRangeKm: 'wltpRangeKmSource',
  maxChargePowerKw: 'maxChargePowerKwSource',
  maxAcPowerKw: 'maxAcPowerKwSource',
  connectorTypes: 'connectorTypesSource',
  dcChargeMinutes: 'dcChargeSource',
  chargeCurve: 'chargeCurveSource',
};

export const ARAC_TURLERI = ['binek', 'hafif_ticari'] as const;
/** Belgedeki (G4) durumlar. Veri tabanına yalnızca `doğrulandı` girer. */
export const DURUMLAR = ['taslak', 'doğrulandı', 'şüpheli'] as const;

/** Uygulamanın soket adlarıyla aynı (`src/types/vehicle.ts` → `CONNECTOR_TYPES`). */
export const SOKETLER = ['Type 1', 'Type 2', 'CCS2', 'CHAdeMO', 'Tesla'] as const;
export const DC_SOKETLER: readonly string[] = ['CCS2', 'CHAdeMO', 'Tesla'];

/**
 * Makul aralıklar (G-5, G-26). Batarya ve DC üst sınırı uygulamanın
 * `VEHICLE_LIMITS`'iyle aynı; AC > 22 kW görev belgesinde açıkça hata.
 * Diğerleri bilinçli olarak geniş: amaç birim hatasını yakalamak
 * (ör. kWh/100 km yerine Wh/km yazmak), gerçek bir aracı reddetmek değil.
 */
export const ARALIKLAR = {
  batarya_kwh: { min: 5, max: 250 },
  tuketim_kwh_100km: { min: 8, max: 50 },
  menzil_km: { min: 50, max: 1200 },
  dc_guc_kw: { min: 1, max: 400 },
  ac_guc_kw: { min: 1, max: 22 },
  dc_sarj_suresi_dk: { min: 1, max: 240 },
  model_yili_en_eski: 2010,
} as const;

/** Menzil ile "net batarya ÷ tüketim × 100" arasındaki izinli fark (G-26). */
export const MENZIL_FARK_ESIGI = 0.2;
/** Bundan eski kontrol tarihi uyarı (G-26). */
export const KONTROL_YASI_AY = 12;

export type Seviye = 'hata' | 'uyari';

export interface Bulgu {
  seviye: Seviye;
  /** Dosyadaki satır numarası (başlık = 1). Dosya geneli için 0. */
  satir: number;
  id: string;
  alan: string;
  mesaj: string;
}

export interface OkunanSatir {
  /** Dosyadaki satır numarası (başlık = 1). */
  satirNo: number;
  degerler: Satir;
}

// ---------------------------------------------------------------- kimlik

/**
 * Firestore `vehicleCatalog` belge kimliği — `scripts/seedVehicleCatalog.ts`
 * → `belgeKimligi` ile birebir aynı kural. CSV'deki `id` bununla aynı
 * olmalı ki CSV'den üretilen katalog mevcut belgelerle eşleşsin.
 */
export function katalogKimligi(make: string, model: string): string {
  return `${make} ${model}`
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ---------------------------------------------------------------- CSV

/**
 * RFC 4180 CSV ayrıştırıcı: virgül ayraç, çift tırnaklı alan, tırnak içinde
 * virgül/satır sonu, `""` kaçışı, CRLF, BOM. Bağımlılık eklememek için
 * burada (`package-lock.json` hook ile korunuyor).
 *
 * Her kaydın başladığı fiziksel satırı da döndürür, hata mesajları
 * "satır 7" diyebilsin.
 */
export function csvAyristir(metin: string): { satirNo: number; alanlar: string[] }[] {
  const girdi = metin.charCodeAt(0) === 0xfeff ? metin.slice(1) : metin;
  const kayitlar: { satirNo: number; alanlar: string[] }[] = [];
  let alanlar: string[] = [];
  let alan = '';
  let tirnakta = false;
  let satir = 1;
  let kayitBasi = 1;
  let i = 0;

  const alaniBitir = () => {
    alanlar.push(alan);
    alan = '';
  };
  const kaydiBitir = () => {
    alaniBitir();
    // Tamamen boş satırları (dosya sonundaki gibi) atla.
    if (!(alanlar.length === 1 && alanlar[0] === '')) {
      kayitlar.push({ satirNo: kayitBasi, alanlar });
    }
    alanlar = [];
  };

  while (i < girdi.length) {
    const c = girdi[i];
    if (tirnakta) {
      if (c === '"') {
        if (girdi[i + 1] === '"') {
          alan += '"';
          i += 2;
          continue;
        }
        tirnakta = false;
        i += 1;
        continue;
      }
      if (c === '\n') satir += 1;
      alan += c;
      i += 1;
      continue;
    }
    if (c === '"' && alan === '') {
      tirnakta = true;
      i += 1;
      continue;
    }
    if (c === ',') {
      alaniBitir();
      i += 1;
      continue;
    }
    if (c === '\r' || c === '\n') {
      kaydiBitir();
      if (c === '\r' && girdi[i + 1] === '\n') i += 1;
      i += 1;
      satir += 1;
      kayitBasi = satir;
      continue;
    }
    alan += c;
    i += 1;
  }
  if (tirnakta) throw new Error(`Kapanmamış çift tırnak (satır ${kayitBasi}'den başlıyor).`);
  if (alan !== '' || alanlar.length > 0) kaydiBitir();
  return kayitlar;
}

/** Bir değeri CSV alanı olarak yazar (gerekiyorsa çift tırnakla). */
export function csvAlani(deger: string): string {
  return /[",\r\n]/.test(deger) ? `"${deger.replace(/"/g, '""')}"` : deger;
}

/** Satırları başlıkla birlikte CSV metnine çevirir (`aracCsvOku`'nun tersi). */
export function aracCsvYaz(satirlar: Satir[]): string {
  const govde = satirlar.map((s) => SUTUNLAR.map((c) => csvAlani(s[c])).join(','));
  return [SUTUNLAR.join(','), ...govde].join('\n') + '\n';
}

/**
 * CSV metnini satırlara çevirir. Başlık `SUTUNLAR` ile birebir aynı değilse
 * ya da bir satırda sütun sayısı tutmuyorsa bulgu üretir (satırı atlar).
 */
export function aracCsvOku(metin: string): { satirlar: OkunanSatir[]; bulgular: Bulgu[] } {
  const bulgular: Bulgu[] = [];
  const kayitlar = csvAyristir(metin);
  if (kayitlar.length === 0) {
    bulgular.push(hata(0, '', 'dosya', 'Dosya boş: en az başlık satırı olmalı.'));
    return { satirlar: [], bulgular };
  }

  const baslik = kayitlar[0].alanlar.map((a) => a.trim());
  const eksik = SUTUNLAR.filter((s) => !baslik.includes(s));
  const fazla = baslik.filter((b) => !(SUTUNLAR as readonly string[]).includes(b));
  const sirasiFarkli =
    eksik.length === 0 && fazla.length === 0 && baslik.some((b, i) => b !== SUTUNLAR[i]);
  if (eksik.length > 0 || fazla.length > 0 || sirasiFarkli) {
    const parcalar: string[] = [];
    if (eksik.length) parcalar.push(`eksik sütun: ${eksik.join(', ')}`);
    if (fazla.length) parcalar.push(`tanınmayan sütun: ${fazla.join(', ')}`);
    if (sirasiFarkli) parcalar.push('sütun sırası şablondan farklı');
    bulgular.push(
      hata(
        1,
        '',
        'başlık',
        `Başlık şablonla uyuşmuyor (${parcalar.join('; ')}). Başlığı scripts/vehicleCatalogCsv.ts → SUTUNLAR ile aynı yap.`,
      ),
    );
    return { satirlar: [], bulgular };
  }

  const satirlar: OkunanSatir[] = [];
  for (const { satirNo, alanlar } of kayitlar.slice(1)) {
    if (alanlar.length !== SUTUNLAR.length) {
      bulgular.push(
        hata(
          satirNo,
          alanlar[0] ?? '',
          'satır',
          `${alanlar.length} alan var, ${SUTUNLAR.length} olmalı. Değerin içinde virgül varsa alanı çift tırnağa al.`,
        ),
      );
      continue;
    }
    const degerler = {} as Satir;
    SUTUNLAR.forEach((s, i) => {
      degerler[s] = alanlar[i].trim();
    });
    satirlar.push({ satirNo, degerler });
  }
  return { satirlar, bulgular };
}

// ---------------------------------------------------------------- doğrulama

function hata(satir: number, id: string, alan: string, mesaj: string): Bulgu {
  return { seviye: 'hata', satir, id, alan, mesaj };
}
function uyari(satir: number, id: string, alan: string, mesaj: string): Bulgu {
  return { seviye: 'uyari', satir, id, alan, mesaj };
}

/** Eşleştirme anahtarı: büyük/küçük harf (Türkçe kurallı) ve fazla boşluk farkını siler. */
export function sadelestir(s: string): string {
  return s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
}

const SAYI_DESENI = /^-?\d+(\.\d+)?$/;

/** Boşsa `null`; sayı değilse `undefined` (hata ayrıca yazılır). */
function sayiOku(deger: string): number | null | undefined {
  if (deger === '') return null;
  if (!SAYI_DESENI.test(deger)) return undefined;
  return Number(deger);
}

function tarihOku(deger: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deger)) return null;
  const d = new Date(`${deger}T00:00:00Z`);
  // 2026-02-31 gibi geçersiz günleri yakala: Date onları kaydırır.
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== deger ? null : d;
}

function adresMi(deger: string): boolean {
  return /^https?:\/\/\S+$/.test(deger);
}

/** "10:150;20:180;80:60" → [{soc, kw}] ya da hata mesajı. */
export function egriOku(deger: string): { soc: number; kw: number }[] | string {
  const noktalar = deger.split(';').map((p) => p.trim());
  if (noktalar.length < 2) return 'En az iki nokta olmalı ("10:150;80:60" biçiminde).';
  const sonuc: { soc: number; kw: number }[] = [];
  for (const nokta of noktalar) {
    const [y, k, ...fazla] = nokta.split(':').map((x) => x.trim());
    if (fazla.length > 0 || y === undefined || k === undefined) {
      return `"${nokta}" okunamadı; her nokta "yüzde:kW" biçiminde olmalı.`;
    }
    if (!SAYI_DESENI.test(y) || !SAYI_DESENI.test(k)) {
      return `"${nokta}" sayı değil (ondalık ayracı nokta olmalı).`;
    }
    const soc = Number(y);
    const kw = Number(k);
    if (soc < 0 || soc > 100) return `"${nokta}": yüzde 0–100 arasında olmalı.`;
    if (kw < 0 || kw > ARALIKLAR.dc_guc_kw.max) {
      return `"${nokta}": güç 0–${ARALIKLAR.dc_guc_kw.max} kW arasında olmalı.`;
    }
    const onceki = sonuc[sonuc.length - 1];
    if (onceki && soc <= onceki.soc) {
      return `Yüzdeler artan sırada olmalı ("${onceki.soc}" sonrası "${soc}" geldi).`;
    }
    sonuc.push({ soc, kw });
  }
  return sonuc;
}

/**
 * Bütün kuralları uygular (G-26). `bugun` dışarıdan veriliyor: testler
 * sabit bir günle çalışsın, "12 aydan eski" uyarısı saate bağlı olmasın.
 */
export function aracSatirlariniDogrula(satirlar: OkunanSatir[], bugun: Date): Bulgu[] {
  const bulgular: Bulgu[] = [];
  const idler = new Map<string, number>();
  const anahtarlar = new Map<string, number>();
  const enYeniYil = bugun.getUTCFullYear() + 1;
  const yasSiniri = new Date(bugun);
  yasSiniri.setUTCMonth(yasSiniri.getUTCMonth() - KONTROL_YASI_AY);

  for (const { satirNo, degerler: d } of satirlar) {
    const id = d.id;
    const h = (alan: string, mesaj: string) => bulgular.push(hata(satirNo, id, alan, mesaj));
    const u = (alan: string, mesaj: string) => bulgular.push(uyari(satirNo, id, alan, mesaj));

    // Zorunlu alanlar
    for (const alan of ZORUNLU) {
      if (d[alan] === '') h(alan, 'Zorunlu alan boş.');
    }

    // Kimlik: Firestore belge kimliğiyle aynı kural
    if (id !== '' && d.make !== '' && d.model !== '') {
      const beklenen = katalogKimligi(d.make, d.model);
      if (id !== beklenen) {
        h(
          'id',
          `"${beklenen}" olmalı (make + model'den türetilir, Firestore vehicleCatalog belge kimliğiyle aynı).`,
        );
      }
    }
    if (d.vehicleType !== '' && !(ARAC_TURLERI as readonly string[]).includes(d.vehicleType)) {
      h('vehicleType', `"${d.vehicleType}" geçersiz; ${ARAC_TURLERI.join(' ya da ')} olmalı.`);
    }
    if (d.status !== '' && !(DURUMLAR as readonly string[]).includes(d.status)) {
      h('status', `"${d.status}" geçersiz; ${DURUMLAR.join(', ')} olmalı.`);
    }
    if (d.status === 'şüpheli' && d.notes === '') {
      h('notes', 'Şüpheli satırda neden şüpheli olduğu notlara yazılmalı.');
    }

    // Yinelenen satır
    if (id !== '') {
      const onceki = idler.get(id);
      if (onceki !== undefined) h('id', `Aynı id satır ${onceki}'de de var.`);
      else idler.set(id, satirNo);
    }
    if (d.make && d.model && d.variant) {
      const anahtar = [d.make, d.model, d.variant, d.modelYearFrom].map(sadelestir).join('|');
      const onceki = anahtarlar.get(anahtar);
      if (onceki !== undefined) {
        h('variant', `Aynı make + model + variant + modelYearFrom satır ${onceki}'de de var.`);
      } else {
        anahtarlar.set(anahtar, satirNo);
      }
    }

    // Model yılları
    const yil = (alan: 'modelYearFrom' | 'modelYearTo') => {
      if (d[alan] === '') return null;
      const v = sayiOku(d[alan]);
      if (v === undefined || v === null || !Number.isInteger(v)) {
        h(alan, 'Tam sayı bir yıl olmalı (ör. 2025).');
        return null;
      }
      if (v < ARALIKLAR.model_yili_en_eski || v > enYeniYil) {
        h(alan, `${ARALIKLAR.model_yili_en_eski}–${enYeniYil} arasında olmalı.`);
        return null;
      }
      return v;
    };
    const yilBas = yil('modelYearFrom');
    const yilSon = yil('modelYearTo');
    if (yilBas !== null && yilSon !== null && yilSon < yilBas) {
      h('modelYearTo', `Bitiş yılı (${yilSon}) başlangıçtan (${yilBas}) önce olamaz.`);
    }

    // Kontrol tarihi
    if (d.checkedAt !== '') {
      const tarih = tarihOku(d.checkedAt);
      if (!tarih) {
        h('checkedAt', 'Tarih YYYY-AA-GG biçiminde olmalı (ör. 2026-10-16).');
      } else if (tarih > bugun) {
        h('checkedAt', 'Kontrol tarihi gelecekte olamaz.');
      } else if (tarih < yasSiniri) {
        u('checkedAt', `${KONTROL_YASI_AY} aydan eski; kaynağı yeniden kontrol et.`);
      }
    }

    // Değer ↔ kaynak
    for (const [degerAlani, kaynakAlani] of Object.entries(KAYNAK_SUTUNU) as [Sutun, Sutun][]) {
      const deger = d[degerAlani];
      const kaynak = d[kaynakAlani];
      if (deger !== '' && kaynak === '') {
        h(kaynakAlani, `${degerAlani} dolu ama kaynağı boş. Kaynağı yoksa değeri boş bırak.`);
      }
      if (kaynak !== '' && !adresMi(kaynak)) {
        h(kaynakAlani, 'Kaynak bir web adresi olmalı (http:// ya da https:// ile başlayan).');
      }
      if (deger === '' && kaynak !== '') {
        u(kaynakAlani, `Kaynak var ama ${degerAlani} boş.`);
      }
    }
    if (
      d.dcChargeSource !== '' &&
      d.dcChargeMinutes === '' &&
      (d.dcChargeFromPercent !== '' || d.dcChargeToPercent !== '')
    ) {
      h('dcChargeMinutes', 'Şarj aralığı var ama süre boş.');
    }

    // Sayılar ve aralıklar
    const sayi = (alan: Sutun, aralik?: { min: number; max: number }, birim = '') => {
      const v = sayiOku(d[alan]);
      if (v === undefined) {
        h(alan, `"${d[alan]}" sayı değil. Ondalık ayracı nokta olmalı (52.4, 52,4 değil).`);
        return null;
      }
      if (v !== null && aralik && (v < aralik.min || v > aralik.max)) {
        h(alan, `${v}${birim} makul aralığın dışında (${aralik.min}–${aralik.max}${birim}).`);
      }
      return v;
    };
    const brut = sayi('batteryCapacityKwh', ARALIKLAR.batarya_kwh, ' kWh');
    const net = sayi('usableBatteryKwh', ARALIKLAR.batarya_kwh, ' kWh');
    const tuketim = sayi('consumptionKwhPer100km', ARALIKLAR.tuketim_kwh_100km, ' kWh/100 km');
    const menzil = sayi('wltpRangeKm', ARALIKLAR.menzil_km, ' km');
    const dc = sayi('maxChargePowerKw', ARALIKLAR.dc_guc_kw, ' kW');
    const acHam = sayiOku(d.maxAcPowerKw);
    if (acHam === undefined) {
      h('maxAcPowerKw', `"${d.maxAcPowerKw}" sayı değil. Ondalık ayracı nokta olmalı.`);
    } else if (acHam !== null && acHam > ARALIKLAR.ac_guc_kw.max) {
      h('maxAcPowerKw', `AC güç ${acHam} kW: ${ARALIKLAR.ac_guc_kw.max} kW'tan büyük olamaz.`);
    } else if (acHam !== null && acHam < ARALIKLAR.ac_guc_kw.min) {
      h('maxAcPowerKw', `AC güç ${acHam} kW: en az ${ARALIKLAR.ac_guc_kw.min} kW olmalı.`);
    }
    sayi('dcChargeMinutes', ARALIKLAR.dc_sarj_suresi_dk, ' dk');
    const basla = sayi('dcChargeFromPercent', { min: 0, max: 100 }, ' %');
    const bitir = sayi('dcChargeToPercent', { min: 0, max: 100 }, ' %');

    if (d.dcChargeMinutes !== '' && (basla === null || bitir === null)) {
      h(
        'dcChargeFromPercent',
        'Şarj süresi var ama aralığı eksik: başlangıç ve bitiş yüzdesini yaz (ör. 10 → 80).',
      );
    }
    if (basla !== null && bitir !== null && basla >= bitir) {
      h('dcChargeToPercent', 'Bitiş yüzdesi başlangıçtan büyük olmalı.');
    }

    if (brut !== null && net !== null && net > brut) {
      h('usableBatteryKwh', `Net batarya (${net}) brütten (${brut}) büyük olamaz.`);
    }

    // Soketler
    const soketler =
      d.connectorTypes === '' ? [] : d.connectorTypes.split(';').map((s) => s.trim());
    for (const s of soketler) {
      if (!(SOKETLER as readonly string[]).includes(s)) {
        h('connectorTypes', `"${s}" tanınmıyor; şunlardan biri olmalı: ${SOKETLER.join(', ')}.`);
      }
    }
    if (new Set(soketler).size !== soketler.length) {
      h('connectorTypes', 'Aynı soket iki kez yazılmış.');
    }
    if (dc !== null && soketler.length > 0 && !soketler.some((s) => DC_SOKETLER.includes(s))) {
      h('connectorTypes', `DC güç var ama DC soket yok (${DC_SOKETLER.join(', ')}).`);
    }

    // Şarj eğrisi
    if (d.chargeCurve !== '') {
      const egri = egriOku(d.chargeCurve);
      if (typeof egri === 'string') h('chargeCurve', egri);
    }

    // Menzil tutarlılığı (uyarı)
    if (net !== null && tuketim !== null && menzil !== null && tuketim > 0) {
      const hesap = (net / tuketim) * 100;
      const fark = Math.abs(menzil - hesap) / hesap;
      if (fark > MENZIL_FARK_ESIGI) {
        u(
          'wltpRangeKm',
          `Menzil ${menzil} km, net batarya ÷ tüketim × 100 = ${hesap.toFixed(0)} km; fark %${(
            fark * 100
          ).toFixed(0)} (eşik %${MENZIL_FARK_ESIGI * 100}).`,
        );
      }
    }
  }
  return bulgular;
}

/**
 * Veri tabanına girebilecek satırlar (G-25): durumu `doğrulandı` ve hiç
 * hatası olmayanlar. Taslak, şüpheli ve hatalı satırlar ayrıca listelenir, girmez.
 */
export function yuklenebilirSatirlar(satirlar: OkunanSatir[], bulgular: Bulgu[]): OkunanSatir[] {
  const hatali = new Set(bulgular.filter((b) => b.seviye === 'hata').map((b) => b.satir));
  return satirlar.filter((s) => s.degerler.status === 'doğrulandı' && !hatali.has(s.satirNo));
}
