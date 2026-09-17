import { doc, getDoc } from 'firebase/firestore';
import { getDb } from '@/services/firebase';

export type ProvinceStationCounts = Record<string, { all: number; public: number }>;

function sayiMi(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

/**
 * `meta/provinceStationCounts` — Türkiye görünümündeki il balonlarının
 * sayıları. `npm run province-counts` (Admin SDK) yazar; istemci yalnız okur.
 * 81 ili tek tek yüklemeden (≈15 bin istasyon) sayı gösterebilmek için.
 */
export async function loadProvinceStationCounts(): Promise<ProvinceStationCounts> {
  const snap = await getDoc(doc(getDb(), 'meta', 'provinceStationCounts'));
  const ham = snap.data()?.counts as
    Record<string, { all?: unknown; public?: unknown }> | undefined;
  const sonuc: ProvinceStationCounts = {};
  if (!ham || typeof ham !== 'object') return sonuc;
  for (const [il, deger] of Object.entries(ham)) {
    if (deger && sayiMi(deger.all) && sayiMi(deger.public)) {
      sonuc[il] = { all: deger.all, public: deger.public };
    }
  }
  return sonuc;
}
