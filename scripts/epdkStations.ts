/**
 * EPDK Şarj@TR kaydı → uygulamanın `Station` tipi. Saf fonksiyonlar, I/O yok;
 * `syncEpdkStations.ts` ve Vitest kullanıyor.
 *
 * NEDEN EPDK: lisanslı istasyonların resmî kaydı, bütün Türkiye'yi tek listede
 * veriyor ve halka açık / özel ayrımını taşıyor.
 *
 * NEDEN `source: 'ocm'`: yayındaki sürüm (1.1.3) yalnız `tomtom`, `ocm` ve
 * `google` kaynaklarını tanıyor. Sağlayıcı ile lisans satırını da yalnız `ocm`
 * kayıtlarında gösteriyor. Bu biçim sayesinde o sürüm de istasyonun altında
 * "Veri sağlayıcısı: EPDK Şarj@TR" yazıyor. Gerçek kaynak `epdk:` kimliğinden belli.
 */
import { provinceForPoint, TURKEY_PROVINCES, type Province } from '../src/data/turkeyProvinces';
import type { CurrentType, Station, StationConnector } from '../src/types/station';

/** `license` boş bırakılırsa uygulama yanlışlıkla OCM'nin lisansını yazar. */
const EPDK_ATFI = {
  provider: 'EPDK Şarj@TR',
  providerUrl: null,
  license: 'resmî istasyon kaydı',
};

export interface EpdkSoket {
  soketTuru: string;
  soketGucu: string;
}

/**
 * Servisin döndürdüğü alanlardan kullandıklarımız. `sarjIstasyonuIsletmecisi`
 * bilerek yok: gerçek kişi adı içerebiliyor ve uygulamada gerekmiyor.
 */
export interface EpdkKaydi {
  sarjIstasyonuNo: string;
  sarjIstasyonuAdi: string;
  marka: string;
  adres: string;
  hizmetSekli: string;
  enlem: number;
  boylam: number;
  soketler: EpdkSoket[];
}

/** Ham yanıttaki bir satırı yalnız kullandığımız alanlara indirir. */
export function kaydiSadelestir(ham: EpdkKaydi): EpdkKaydi {
  return {
    sarjIstasyonuNo: ham.sarjIstasyonuNo,
    sarjIstasyonuAdi: ham.sarjIstasyonuAdi,
    marka: ham.marka,
    adres: ham.adres,
    hizmetSekli: ham.hizmetSekli,
    enlem: ham.enlem,
    boylam: ham.boylam,
    soketler: (ham.soketler ?? []).map(({ soketTuru, soketGucu }) => ({ soketTuru, soketGucu })),
  };
}

/** Aralık 2026 verisinde görülen üç soket türü. */
const SOKET_TIPI: Record<string, StationConnector['type']> = {
  AC_TYPE2: 'Type 2',
  DC_CCS: 'CCS2',
  DC_CHADEMO: 'CHAdeMO',
};

function soketleriGrupla(soketler: readonly EpdkSoket[]): StationConnector[] {
  // EPDK her fiziksel soketi ayrı satır veriyor; ekranda "CCS2 180 kW ×2" istiyoruz.
  const gruplar = new Map<string, StationConnector>();
  for (const { soketTuru, soketGucu } of soketler) {
    const type = SOKET_TIPI[soketTuru] ?? 'other';
    const guc = Number(soketGucu);
    const powerKw = Number.isFinite(guc) && guc > 0 ? guc : null;
    const anahtar = `${type}|${powerKw ?? '?'}`;
    const var_ = gruplar.get(anahtar);
    if (var_) var_.count += 1;
    else gruplar.set(anahtar, { type, powerKw, count: 1 });
  }
  return [...gruplar.values()].sort((a, b) => (b.powerKw ?? 0) - (a.powerKw ?? 0));
}

function akimTipi(connectors: readonly StationConnector[]): CurrentType {
  if (connectors.some((c) => c.type === 'CCS2' || c.type === 'CHAdeMO')) return 'dc';
  return connectors.some((c) => c.type === 'Type 2') ? 'ac' : 'unknown';
}

const tekBosluk = (metin: string) => metin.replace(/\s+/g, ' ').trim();
const kucuk = (metin: string) => tekBosluk(metin).toLocaleLowerCase('tr');

const IL_ADIYLA = new Map(TURKEY_PROVINCES.map((il) => [kucuk(il.name), il]));

/**
 * Adresin sonundaki "İlçe / İL" bölümünü çözer. İlçe yalnız `TURKEY_PROVINCES`
 * listesindeki adla birebir eşleşirse dönüyor: il/ilçe filtresi o adlarla
 * karşılaştırıyor. (Büyükşehirlerde EPDK bazen "Merkez" yazıyor; öyle bir ilçe
 * olmadığı için `null` kalıyor.)
 */
export function adresiCoz(adres: string): { il: Province | null; ilce: string | null } {
  const eslesme = tekBosluk(adres).match(/^(.*)\/\s*([^/]+)$/);
  const il = eslesme ? (IL_ADIYLA.get(kucuk(eslesme[2])) ?? null) : null;
  if (!eslesme || !il) return { il: null, ilce: null };
  const bas = ` ${kucuk(eslesme[1])}`;
  const ilce = il.districts.find((ad) => bas.endsWith(` ${kucuk(ad)}`)) ?? null;
  return { il, ilce };
}

/** İl kutuları kaba; sınırdaki istasyonları yanlışlıkla elememek için pay (~11 km). */
const IL_PAYI_DERECE = 0.1;

function ilinIcinde(il: Province, enlem: number, boylam: number): boolean {
  const { north, south, east, west } = il.boundingBox;
  return (
    enlem <= north + IL_PAYI_DERECE &&
    enlem >= south - IL_PAYI_DERECE &&
    boylam <= east + IL_PAYI_DERECE &&
    boylam >= west - IL_PAYI_DERECE
  );
}

/**
 * `ŞRJ/7918` → `epdk:7918`. Puanlar `stations/{id}/ratings` altında duruyor ve
 * Firestore belge kimliğinde `/` olamaz; ham numara `sourceId`'de kalıyor.
 */
export function istasyonKimligi(no: string): string {
  return `epdk:${no.replace(/^ŞRJ\//, '').replaceAll('/', '-')}`;
}

export type ElenmeNedeni = 'eksik-kayit' | 'konum-adres-celiskisi' | 'turkiye-disi';

export type CeviriSonucu = { station: Station } | { elendi: ElenmeNedeni };

/**
 * Tek kaydı çevirir.
 *
 * Adresteki il ile koordinat uyuşmuyorsa istasyon ELENİYOR: ikisinden hangisinin
 * yanlış olduğunu bilemeyiz ve sürücüyü başka bir şehre göndermek, bir istasyonu
 * eksik göstermekten çok daha kötü. (Aralık 2026: 17.408 kayıtta 59 tane.)
 */
export function istasyonaCevir(kayit: EpdkKaydi): CeviriSonucu {
  const no = kayit.sarjIstasyonuNo?.trim();
  const { enlem, boylam } = kayit;
  if (!no || !Number.isFinite(enlem) || !Number.isFinite(boylam)) return { elendi: 'eksik-kayit' };

  const coords = { latitude: enlem, longitude: boylam };
  const { il, ilce } = adresiCoz(kayit.adres ?? '');
  if (il && !ilinIcinde(il, enlem, boylam)) return { elendi: 'konum-adres-celiskisi' };
  const province = il?.name ?? provinceForPoint(coords);
  if (!province) return { elendi: 'turkiye-disi' };

  const connectors = soketleriGrupla(kayit.soketler ?? []);
  const gucler = connectors.map((c) => c.powerKw).filter((g): g is number => g !== null);
  const marka = tekBosluk(kayit.marka ?? '');

  return {
    station: {
      id: istasyonKimligi(no),
      source: 'ocm',
      attribution: EPDK_ATFI,
      sourceId: no,
      name: tekBosluk(kayit.sarjIstasyonuAdi ?? '') || marka || 'Şarj istasyonu',
      coords,
      connectors,
      connectorCount: connectors.reduce((toplam, c) => toplam + c.count, 0),
      maxPowerKw: gucler.length > 0 ? Math.max(...gucler) : null,
      currentType: akimTipi(connectors),
      operator: marka || null,
      // EPDK bu serviste fiyat vermiyor; tarife operatör tablosundan geliyor.
      price: null,
      access:
        kayit.hizmetSekli === 'HALKA_ACIK'
          ? 'public'
          : kayit.hizmetSekli === 'OZEL'
            ? 'restricted'
            : 'unknown',
      // Kırsal adreslerde sonda boş kadastro alanları geliyor: "( Ada: - , Pafta: - …)".
      address: tekBosluk((kayit.adres ?? '').replace(/\(\s*Ada:[^)]*\)/g, '')) || null,
      town: ilce,
      province,
      // EPDK canlı doluluk vermiyor.
      availability: 'unknown',
      availabilityId: null,
    },
  };
}

export interface IllereAyrilmis {
  iller: Map<string, Station[]>;
  elenen: Record<ElenmeNedeni, number>;
  toplam: number;
}

/** Bütün listeyi çevirip il adına göre gruplar. Aynı istasyon numarası bir kez alınır. */
export function illereAyir(kayitlar: readonly EpdkKaydi[]): IllereAyrilmis {
  const iller = new Map<string, Station[]>();
  const elenen: Record<ElenmeNedeni, number> = {
    'eksik-kayit': 0,
    'konum-adres-celiskisi': 0,
    'turkiye-disi': 0,
  };
  const gorulen = new Set<string>();
  let toplam = 0;
  for (const kayit of kayitlar) {
    const sonuc = istasyonaCevir(kayit);
    if ('elendi' in sonuc) {
      elenen[sonuc.elendi] += 1;
      continue;
    }
    const { station } = sonuc;
    if (gorulen.has(station.id)) continue;
    gorulen.add(station.id);
    toplam += 1;
    const liste = iller.get(station.province!);
    if (liste) liste.push(station);
    else iller.set(station.province!, [station]);
  }
  return { iller, elenen, toplam };
}
