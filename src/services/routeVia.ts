import type { RouteStep } from '@/types';

/**
 * Alternatif rotaları birbirinden ayıran yol adı: "O-4 + O-1", "D100".
 *
 * İzmit → İstanbul gibi uzun yolda 4 rota geliyordu ve hepsi "Alternatif"
 * diye etiketliydi (2026-10-08, kullanıcı: "hangisi hangi yol anlamakta zorlandım").
 * Etiket OSRM'in adımlarındaki yol adı/numarasından (`name`, `ref`) çıkıyor.
 *
 * Mantık, rota başına:
 * 1. En çok yol alınan "önemli" yol temel olur. Sıra: numaralı yol (`O-4`,
 *    `D100`) → otoyol/köprü/tünel adı → diğer adlar; aynı sınıfta uzun olan önce.
 * 2. Başka bir rotayla AYNI etiketi taşıyorsa, o rotayı ötekilerden ayıran bir yol
 *    eklenir ("O-4" → "O-4 + O-1"); ayıran yoksa sıradaki numaralı yol. Etiketler
 *    benzersiz olana ya da üç yola varana dek tekrarlanır.
 *
 * Saf: ağ yok; `computeRoutes` sıralamadan sonra bir kez çağırır.
 */

/** Etiketteki en çok yol sayısı. */
const AZAMI_YOL = 3;
/** Bir yolun "o rotada gerçekten yer tutması" için alt sınır (metre). */
const EN_AZ_METRE = 300;
/** …ve rota uzunluğuna oranı: 100 km'lik rotada 1,5 km. */
const EN_AZ_ORAN = 0.015;
/** Bir rotayı ötekilerden "ayırıyor" saymak için gereken fark (metre). */
const AYIRAN_FARK_METRE = 500;

interface Yol {
  anahtar: string;
  metre: number;
  /** 0: numaralı yol, 1: otoyol/köprü/tünel adı, 2: diğer adlar. */
  sinif: 0 | 1 | 2;
  /** Yazılışlar ve yol uzunlukları: görüntü adı TÜM rotalara bakılarak seçilir. */
  refler: Map<string, number>;
  adlar: Map<string, number>;
}

type Girdi = {
  distanceMeters: number;
  steps: Pick<RouteStep, 'name' | 'ref' | 'distanceMeters'>[];
};

const NUMARA_AYIRICI = /[^A-Z0-9]/g;
const ONEMLI_AD = /otoyol|tünel|tunel|köprü|kopru|viyadük|viyaduk/i;

/** `"D-100"` ile `"D100"` aynı yol: anahtar harf/rakamdan oluşuyor. */
const refAnahtari = (ref: string) => `r:${ref.toLocaleUpperCase('tr').replace(NUMARA_AYIRICI, '')}`;
const adAnahtari = (ad: string) => `n:${ad.trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ')}`;

/** En çok yol alınan yazılışı seç: aynı yol "D100" ve "D-100" diye iki yazılabiliyor. */
function enCokKullanilan(sayac: Map<string, number>): string {
  let en = '';
  let enMetre = -1;
  for (const [yazi, metre] of sayac) {
    if (metre > enMetre) {
      en = yazi;
      enMetre = metre;
    }
  }
  return en;
}

function yollariTopla(rota: Girdi): Yol[] {
  const toplam = new Map<
    string,
    { metre: number; refler: Map<string, number>; adlar: Map<string, number> }
  >();
  for (const adim of rota.steps) {
    // OSRM bazen birden çok numara verir: "E80;D100" → ilki.
    const ref = (adim.ref ?? '').split(';')[0].trim();
    const ad = adim.name.trim();
    if (!ref && !ad) continue;
    const anahtar = ref ? refAnahtari(ref) : adAnahtari(ad);
    const kayit = toplam.get(anahtar) ?? { metre: 0, refler: new Map(), adlar: new Map() };
    kayit.metre += adim.distanceMeters;
    if (ref) kayit.refler.set(ref, (kayit.refler.get(ref) ?? 0) + adim.distanceMeters);
    if (ad) kayit.adlar.set(ad, (kayit.adlar.get(ad) ?? 0) + adim.distanceMeters);
    toplam.set(anahtar, kayit);
  }
  return [...toplam].map(([anahtar, k]) => {
    const ad = enCokKullanilan(k.adlar);
    return {
      anahtar,
      metre: k.metre,
      sinif: k.refler.size > 0 ? 0 : ONEMLI_AD.test(ad) ? 1 : 2,
      refler: k.refler,
      adlar: k.adlar,
    };
  });
}

/** Sınıf (küçük önce), sonra yol uzunluğu (büyük önce). */
const temelSirasi = (a: Yol, b: Yol) => a.sinif - b.sinif || b.metre - a.metre;

/**
 * Rota başına ayırt edici yol adı; yol adı hiç yoksa o rota için `undefined`.
 * Dizi, girdiyle aynı sırada.
 */
export function yolEtiketleri(rotalar: readonly Girdi[]): (string | undefined)[] {
  const yollar = rotalar.map(yollariTopla);

  // Aynı yol iki rotada farklı yazılabiliyor ("D100" / "D-100"): görüntü adı,
  // yolun TÜM rotalardaki en çok kullanılan yazılışı — etiketler tutarlı olsun.
  const refToplam = new Map<string, Map<string, number>>();
  const adToplam = new Map<string, Map<string, number>>();
  const ekle = (
    hedef: Map<string, Map<string, number>>,
    anahtar: string,
    kaynak: Map<string, number>,
  ) => {
    const sayac = hedef.get(anahtar) ?? new Map<string, number>();
    for (const [yazi, metre] of kaynak) sayac.set(yazi, (sayac.get(yazi) ?? 0) + metre);
    hedef.set(anahtar, sayac);
  };
  for (const liste of yollar) {
    for (const y of liste) {
      ekle(refToplam, y.anahtar, y.refler);
      ekle(adToplam, y.anahtar, y.adlar);
    }
  }
  const goruntu = (y: Yol) =>
    enCokKullanilan(refToplam.get(y.anahtar) ?? new Map()) ||
    enCokKullanilan(adToplam.get(y.anahtar) ?? new Map());
  const metreOf = (i: number, anahtar: string) =>
    yollar[i].find((y) => y.anahtar === anahtar)?.metre ?? 0;

  // Rotada "yer tutan" yollar, temel sırayla.
  const adaylar = rotalar.map((r, i) => {
    const alt = Math.max(EN_AZ_METRE, r.distanceMeters * EN_AZ_ORAN);
    return yollar[i].filter((y) => y.metre >= alt).sort(temelSirasi);
  });

  const secilen: Yol[][] = adaylar.map((a) => (a.length > 0 ? [a[0]] : []));
  const etiket = (i: number) => secilen[i].map(goruntu).join(' + ');

  for (let tur = 1; tur < AZAMI_YOL; tur++) {
    // Tekrarlar turun BAŞINDA belirlenir: biri etiketini uzatınca öbürü "artık
    // benzersizim" sanıp kalmasın, aynı gruptaki herkes kendi ayıran yolunu eklesin.
    const tekrar = rotalar.map(
      (_, i) =>
        secilen[i].length > 0 &&
        secilen[i].length <= tur &&
        rotalar.some((__, j) => j !== i && secilen[j].length > 0 && etiket(j) === etiket(i)),
    );
    let degisti = false;
    for (let i = 0; i < rotalar.length; i++) {
      if (!tekrar[i]) continue;
      const kullanilan = new Set(secilen[i].map((y) => y.anahtar));
      const bos = adaylar[i].filter((y) => !kullanilan.has(y.anahtar));
      // Eklenecek yol: önce numaralı yollar ve köprü/tünel adları arasında bu rotayı
      // ötekilerden AYIRAN, sonra ayırmasa da numaralı yol; en son ayıran sokak adı.
      // (Ayıran ama "Süreyya İlmen Paşa Caddesi" gibi şehir içi bir sokak, 100 km'lik
      // rotada "D100"den daha az şey anlatıyor.)
      const ayiran = bos
        .map((y) => {
          const fark =
            y.metre - Math.max(0, ...rotalar.map((_, j) => (j === i ? 0 : metreOf(j, y.anahtar))));
          const ayirir = fark >= AYIRAN_FARK_METRE;
          const oncelik = ayirir
            ? y.sinif === 0
              ? 0
              : y.sinif === 1
                ? 1
                : 3
            : y.sinif === 0
              ? 2
              : 4;
          return { y, fark, oncelik };
        })
        .sort((a, b) => a.oncelik - b.oncelik || b.fark - a.fark || b.y.metre - a.y.metre)[0]?.y;
      const eklenecek = ayiran;
      if (!eklenecek) continue;
      secilen[i] = [...secilen[i], eklenecek];
      degisti = true;
    }
    if (!degisti) break;
  }

  return rotalar.map((_, i) => (secilen[i].length > 0 ? etiket(i) : undefined));
}
