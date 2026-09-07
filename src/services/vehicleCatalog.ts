import { collection, getDocs } from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import type { VehicleModel } from '@/data/vehicleCatalog';
import { CONNECTOR_TYPES } from '@/types/vehicle';

/** Firestore koleksiyon adı — `scripts/seedVehicleCatalog.ts` ile aynı olmalı. */
export const VEHICLE_CATALOG_COLLECTION = 'vehicleCatalog';

/**
 * Araç kataloğu — `vehicleCatalog/{modelId}` (her model bir belge).
 *
 * NEDEN FIRESTORE: katalog eskiden yalnızca `src/data/vehicleCatalog.ts`
 * içinde statik duruyordu; yeni bir model çıktığında (ör. BYD Atto 2) listeye
 * girmesi için kod değişikliği + yeni uygulama sürümü gerekiyordu. Artık
 * Firebase Console'dan bir belge eklemek yetiyor.
 *
 * Model başına AYRI BELGE, tek belge içinde dizi değil: Console'da "Add
 * document" ile beş alan doldurmak, iç içe bir dizinin içine map eklemekten
 * çok daha kolay. Katalog küçük (~40 kayıt) olduğu için oturum başına bir kez
 * okunuyor, maliyeti önemsiz.
 *
 * Statik liste silinmedi: ağ yokken/koleksiyon boşken yedek olarak duruyor
 * (bkz. `useVehicleCatalog`) ve tohumlama script'inin kaynağı o.
 */
export async function fetchVehicleCatalog(): Promise<VehicleModel[]> {
  const snapshot = await getDocs(collection(getDb(), VEHICLE_CATALOG_COLLECTION));

  // Bozuk bir belge tüm seçiciyi boşaltmasın: elle girilen tek bir hatalı
  // kayıt yüzünden kullanıcı hiçbir aracı seçemez hâle gelmemeli, o kayıt
  // atlanıp geri kalan liste gösteriliyor.
  const modeller: VehicleModel[] = [];
  for (const belge of snapshot.docs) {
    const model = gecerliModel(belge.data());
    if (model) modeller.push(model);
  }

  return modeller.sort(
    (a, b) => a.make.localeCompare(b.make, 'tr') || a.model.localeCompare(b.model, 'tr'),
  );
}

function gecerliModel(data: unknown): VehicleModel | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;

  if (typeof d.make !== 'string' || d.make.trim() === '') return null;
  if (typeof d.model !== 'string' || d.model.trim() === '') return null;
  if (typeof d.batteryCapacityKwh !== 'number' || !Number.isFinite(d.batteryCapacityKwh)) {
    return null;
  }
  if (typeof d.maxChargePowerKw !== 'number' || !Number.isFinite(d.maxChargePowerKw)) return null;
  if (!Array.isArray(d.connectorTypes) || d.connectorTypes.length === 0) return null;

  const soketler = d.connectorTypes.filter(
    (s): s is (typeof CONNECTOR_TYPES)[number] =>
      typeof s === 'string' && (CONNECTOR_TYPES as readonly string[]).includes(s),
  );
  if (soketler.length === 0) return null;

  return {
    make: d.make.trim(),
    model: d.model.trim(),
    batteryCapacityKwh: d.batteryCapacityKwh,
    maxChargePowerKw: d.maxChargePowerKw,
    connectorTypes: soketler,
  };
}
