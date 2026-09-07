import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  runTransaction,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import { UserError } from '@/services/errors';
import { toMillis } from '@/services/timestamps';
import { USERS_COLLECTION } from '@/services/users';
import {
  CONNECTOR_TYPES,
  validateVehicle,
  type ConnectorType,
  type Vehicle,
  type VehicleInput,
  type VehiclePatch,
} from '@/types';

/**
 * Araç profilleri — `users/{uid}/vehicles/{id}` alt koleksiyonu.
 *
 * Kök seviyede tek bir `vehicles` koleksiyonu yerine kullanıcının altında
 * durmasının nedeni: bir araç her zaman tek bir kişinin. Yol sahipliği zaten
 * söylediği için güvenlik kuralı basitleşiyor ve "bana ait araçlar" sorgusu
 * bir `where` + bileşik dizin (composite index) gerektirmiyor.
 *
 * Bir kullanıcının birden fazla aracı olabilir (roadmap Faz 2, madde 4);
 * "asıl araç" bilgisi araçta değil, profilde tutuluyor
 * (`UserProfile.defaultVehicleId`) — böylece varsayılanı değiştirmek tek
 * belgeye yazmak demek, iki araç belgesini birden güncellemek değil.
 */

export const VEHICLES_COLLECTION = 'vehicles';

function vehiclesRef(uid: string) {
  return collection(getDb(), USERS_COLLECTION, uid, VEHICLES_COLLECTION);
}

function vehicleRef(uid: string, vehicleId: string) {
  return doc(getDb(), USERS_COLLECTION, uid, VEHICLES_COLLECTION, vehicleId);
}

function toConnectorTypes(value: unknown): ConnectorType[] {
  if (!Array.isArray(value)) return [];
  // Tanımadığımız soket adlarını atıyoruz: liste ileride büyüyebilir, eski bir
  // belge yüzünden ekranın boş bir rozet çizmesini istemiyoruz.
  return value.filter((item): item is ConnectorType =>
    CONNECTOR_TYPES.includes(item as ConnectorType),
  );
}

function toFiniteNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** Firestore belgesi → uygulamanın `Vehicle` tipi (bkz. `users.ts`/`fromDoc`). */
function fromDoc(snapshot: QueryDocumentSnapshot<DocumentData>, uid: string): Vehicle {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
    make: typeof data.make === 'string' ? data.make : '',
    model: typeof data.model === 'string' ? data.model : '',
    batteryCapacityKwh: toFiniteNumber(data.batteryCapacityKwh),
    connectorTypes: toConnectorTypes(data.connectorTypes),
    maxChargePowerKw: toFiniteNumber(data.maxChargePowerKw),
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

/** Sayı ve metin alanlarını yazmadan önce temizler. */
function normalize(input: VehicleInput) {
  return {
    make: input.make.trim(),
    model: input.model.trim(),
    batteryCapacityKwh: Number(input.batteryCapacityKwh),
    connectorTypes: toConnectorTypes(input.connectorTypes),
    maxChargePowerKw: Number(input.maxChargePowerKw),
  };
}

/**
 * Doğrulama servis tarafında da yapılıyor.
 *
 * Formda zaten kontrol ediliyor ama tek savunma hattı olarak forma güvenmek
 * yanlış: aynı servisi ileride başka bir ekran veya bir betik de çağırabilir.
 * Kurallar tek yerde (`validateVehicle`, `src/types/vehicle.ts`) yaşıyor ki
 * ikisi ayrışmasın.
 */
function assertValid(input: VehicleInput): void {
  const errors = validateVehicle(input);
  const messages = Object.values(errors);
  if (messages.length > 0) {
    throw new UserError(messages.join(' '));
  }
}

export async function addVehicle(uid: string, input: VehicleInput): Promise<Vehicle> {
  const normalized = normalize(input);
  assertValid(normalized);

  const created = doc(vehiclesRef(uid));
  const profileRef = doc(getDb(), USERS_COLLECTION, uid);
  await runTransaction(getDb(), async (transaction) => {
    const profile = await transaction.get(profileRef);
    if (!profile.exists())
      throw new UserError('Profil henüz hazır değil. Biraz bekleyip tekrar dene.');
    transaction.set(created, {
      ...normalized,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (!profile.data().defaultVehicleId) {
      transaction.update(profileRef, {
        defaultVehicleId: created.id,
        updatedAt: serverTimestamp(),
      });
    }
  });

  // Sunucudan geri okumak yerine yerel değerleri döndürüyoruz: çağıran taraf
  // zaten canlı dinleyiciye (subscribeToVehicles) bağlı ve gerçek zaman
  // damgaları bir sonraki anlık görüntüde geliyor. Bu, yeni aracın ekranda
  // beklemeden görünmesini sağlıyor.
  const now = Date.now();
  return { id: created.id, ownerId: uid, ...normalized, createdAt: now, updatedAt: now };
}

export async function updateVehicle(
  uid: string,
  vehicleId: string,
  patch: VehiclePatch,
): Promise<void> {
  const cleaned: Record<string, unknown> = {};
  if (patch.make !== undefined) cleaned.make = patch.make.trim();
  if (patch.model !== undefined) cleaned.model = patch.model.trim();
  if (patch.batteryCapacityKwh !== undefined) {
    cleaned.batteryCapacityKwh = Number(patch.batteryCapacityKwh);
  }
  if (patch.maxChargePowerKw !== undefined) {
    cleaned.maxChargePowerKw = Number(patch.maxChargePowerKw);
  }
  if (patch.connectorTypes !== undefined) {
    cleaned.connectorTypes = toConnectorTypes(patch.connectorTypes);
  }

  const ref = vehicleRef(uid, vehicleId);
  await runTransaction(getDb(), async (transaction) => {
    const existing = await transaction.get(ref);
    if (!existing.exists()) throw new UserError('Araç bulunamadı. Silinmiş olabilir.');
    assertValid({ ...fromDoc(existing, uid), ...cleaned });
    transaction.update(ref, { ...cleaned, updatedAt: serverTimestamp() });
  });
}

export async function deleteVehicle(
  uid: string,
  vehicleId: string,
  nextVehicleId: string | null = null,
): Promise<void> {
  const profileRef = doc(getDb(), USERS_COLLECTION, uid);
  await runTransaction(getDb(), async (transaction) => {
    const profile = await transaction.get(profileRef);
    const next = nextVehicleId ? await transaction.get(vehicleRef(uid, nextVehicleId)) : null;
    transaction.delete(vehicleRef(uid, vehicleId));
    if (profile.exists() && profile.data().defaultVehicleId === vehicleId) {
      transaction.update(profileRef, {
        defaultVehicleId: next?.exists() && nextVehicleId !== vehicleId ? nextVehicleId : null,
        updatedAt: serverTimestamp(),
      });
    }
  });
}

/** Tek seferlik okuma. Ekranlar genelde `subscribeToVehicles` kullanmalı. */
export async function listVehicles(uid: string): Promise<Vehicle[]> {
  const snapshot = await getDocs(query(vehiclesRef(uid), orderBy('createdAt', 'asc')));
  return snapshot.docs.map((item) => fromDoc(item, uid));
}

/**
 * Araç listesini canlı dinler; abonelik kapatma fonksiyonu döner.
 *
 * Eklenen araç, sunucudan onay gelmeden önce yerel önbellek üzerinden bir kez
 * bildiriliyor — kullanıcı "Kaydet"e bastığında liste anında güncelleniyor.
 * Sıralama ekleme sırasına göre; en eski araç üstte kalıyor ki liste her
 * düzenlemede yerinden oynamasın.
 */
export function subscribeToVehicles(
  uid: string,
  onChange: (vehicles: Vehicle[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(vehiclesRef(uid), orderBy('createdAt', 'asc')),
    (snapshot) => onChange(snapshot.docs.map((item) => fromDoc(item, uid))),
    (error) => onError?.(error),
  );
}
