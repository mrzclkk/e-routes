import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  runTransaction,
  updateDoc,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import { toMillis } from '@/services/timestamps';
import type { SortPreference, UserProfile, UserProfileInput, UserProfilePatch } from '@/types';

/**
 * `users` koleksiyonu — kullanıcının kim olduğu ve neyi tercih ettiği.
 *
 * Belge kimliği olarak Auth'un uid'sini kullanıyoruz. Böylece "bu kullanıcının
 * profili" için sorgu yazmak gerekmiyor, yol doğrudan belli:
 * `users/{uid}`. Güvenlik kuralı da tek satıra iniyor (bkz. firestore.rules).
 */

export const USERS_COLLECTION = 'users';

const DEFAULT_SORT: SortPreference = 'distance';

function userRef(uid: string) {
  return doc(getDb(), USERS_COLLECTION, uid);
}

/**
 * Firestore belgesi → uygulamanın `UserProfile` tipi.
 *
 * Sınırda çeviri yapmanın nedeni: Firestore'dan `any` benzeri gevşek bir nesne
 * geliyor ve içinde `Timestamp` gibi Firebase'e özgü tipler var. Bunları
 * uygulamanın içine sızdırırsak her ekran Firebase'i tanımak zorunda kalır.
 * Eksik alanlar makul varsayılanlara düşürülüyor — eski bir belge yüzünden
 * ekran çökmesin diye.
 */
function fromDoc(snapshot: DocumentSnapshot<DocumentData>): UserProfile | null {
  const data = snapshot.data();
  if (!data) return null;

  return {
    uid: snapshot.id,
    email: typeof data.email === 'string' ? data.email : '',
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    preferredSort: isSortPreference(data.preferredSort) ? data.preferredSort : DEFAULT_SORT,
    defaultVehicleId: typeof data.defaultVehicleId === 'string' ? data.defaultVehicleId : null,
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

function isSortPreference(value: unknown): value is SortPreference {
  return value === 'distance' || value === 'price' || value === 'power';
}

/**
 * Profili oluşturur; zaten varsa dokunmaz.
 *
 * Kayıt akışında çağrılıyor, ama oturum dinleyicisi de bunu güvenlik ağı
 * olarak çağırıyor: Auth kaydı başarılı olup Firestore yazması başarısız
 * olursa (bağlantı koptu, kullanıcı uygulamayı kapattı) kullanıcı profilsiz
 * kalırdı. Bu fonksiyon o boşluğu bir sonraki açılışta kapatıyor.
 */
export async function ensureUserProfile(
  uid: string,
  input: UserProfileInput,
): Promise<UserProfile> {
  const ref = userRef(uid);
  return runTransaction(getDb(), async (transaction) => {
    const profile = fromDoc(await transaction.get(ref));
    if (profile) return profile;
    transaction.set(ref, {
      email: input.email.trim(),
      displayName: input.displayName.trim(),
      preferredSort: input.preferredSort ?? DEFAULT_SORT,
      defaultVehicleId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Kesin zaman damgaları canlı profil aboneliğiyle gelir.
    return fallbackProfile(uid, input);
  });
}

/** Sunucudan okuma başarısız olursa ekranı boş bırakmamak için son çare. */
function fallbackProfile(uid: string, input: UserProfileInput): UserProfile {
  const now = Date.now();
  return {
    uid,
    email: input.email.trim(),
    displayName: input.displayName.trim(),
    preferredSort: input.preferredSort ?? DEFAULT_SORT,
    defaultVehicleId: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  return fromDoc(await getDoc(userRef(uid)));
}

export async function updateUserProfile(uid: string, patch: UserProfilePatch): Promise<void> {
  // `updatedAt`i çağıranın göndermesine bırakmıyoruz; unutulmayacak tek yol bu.
  await updateDoc(userRef(uid), { ...patch, updatedAt: serverTimestamp() });
}

/**
 * Hesap silme: kullanıcının profilini ve araç listesini tek `WriteBatch` ile
 * kaldırır. Atomik olması önemli — yarıda kesilirse (bağlantı koptu) "araçlar
 * silindi ama profil kaldı" gibi yarım bir durum oluşmamalı.
 *
 * Alt koleksiyon adı (`'vehicles'`) burada sabit yazılı; `vehicles.ts`'teki
 * `VEHICLES_COLLECTION`'ı import etmiyoruz çünkü o dosya zaten
 * `USERS_COLLECTION`'ı buradan alıyor — çapraz import döngüsel olurdu.
 *
 * Puanlar (`stations/{stationId}/ratings/{uid}`) buraya DAHİL DEĞİL: hangi
 * istasyonlara puan verildiği hiçbir yerde global olarak indekslenmiyor,
 * client'tan bulmak bir collection-group sorgusu + ayrı bir güvenlik kuralı
 * gerektirir. Bilinçli kapsam dışı bırakıldı — bkz. kararlar.md →
 * "İstisna — Ayarlar ekranı".
 */
export async function deleteUserData(uid: string): Promise<void> {
  const vehicles = await getDocs(collection(getDb(), USERS_COLLECTION, uid, 'vehicles'));
  const batch = writeBatch(getDb());
  vehicles.docs.forEach((item) => batch.delete(item.ref));
  batch.delete(userRef(uid));
  await batch.commit();
}

/**
 * Profili canlı dinler.
 *
 * `getDoc` bir fotoğraf, `onSnapshot` bir video: kullanıcı profilini başka bir
 * cihazdan değiştirdiğinde ekran kendiliğinden güncelleniyor. Dönen fonksiyon
 * aboneliği kapatır — bileşen ekrandan kalkınca mutlaka çağrılmalı, yoksa
 * dinleyici arkada çalışmaya devam eder.
 */
export function subscribeToUserProfile(
  uid: string,
  onChange: (profile: UserProfile | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    userRef(uid),
    (snapshot) => onChange(fromDoc(snapshot)),
    (error) => onError?.(error),
  );
}
