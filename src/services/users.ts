import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import { UserError } from '@/services/errors';
import { toMillis } from '@/services/timestamps';
import {
  validateDisplayName,
  type SortPreference,
  type UserProfile,
  type UserProfileInput,
  type UserProfilePatch,
} from '@/types';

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
  if (patch.displayName !== undefined) {
    const displayNameError = validateDisplayName(patch.displayName);
    if (displayNameError) throw new UserError(displayNameError);
    patch = { ...patch, displayName: patch.displayName.trim() };
  }
  // `updatedAt`i çağıranın göndermesine bırakmıyoruz; unutulmayacak tek yol bu.
  await updateDoc(userRef(uid), { ...patch, updatedAt: serverTimestamp() });
}

async function deleteRefsInBatches(refs: DocumentSnapshot<DocumentData>['ref'][]): Promise<void> {
  const batchLimit = 450;
  for (let start = 0; start < refs.length; start += batchLimit) {
    const batch = writeBatch(getDb());
    refs.slice(start, start + batchLimit).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

/**
 * Hesap silme: profil, araçlar, engel listesi, kullanıcının gönderdiği
 * moderasyon raporları ve TÜM istasyonlardaki puan/yorumlarını kaldırır.
 *
 * Puanlar istasyonların altında dağınık olduğu için `collectionGroup` sorgusu
 * kullanılıyor. Bu sorgunun `userId` collection-group indeksi
 * `firestore.indexes.json` ile yönetiliyor. Koleksiyon adları burada sabit:
 * ilgili servisleri import etmek döngüsel bağımlılık yaratırdı.
 *
 * Firestore bir batch'te en fazla 500 yazmaya izin veriyor. Normal kullanıcı
 * bunun çok altında kalır; yine de 450'lik dilimler çok içerik üretmiş bir
 * hesabın silinmesini de güvenli tutar. Sistemler arası son Auth silmesi yine
 * `useAuth` tarafından bu fonksiyondan sonra yapılır.
 */
export async function deleteUserData(uid: string): Promise<void> {
  const db = getDb();
  const [vehicles, blockedUsers, ratings, submittedReports] = await Promise.all([
    getDocs(collection(db, USERS_COLLECTION, uid, 'vehicles')),
    getDocs(collection(db, USERS_COLLECTION, uid, 'blockedUsers')),
    getDocs(query(collectionGroup(db, 'ratings'), where('userId', '==', uid))),
    getDocs(query(collection(db, 'contentReports'), where('reporterId', '==', uid))),
  ]);

  const refs = [
    ...vehicles.docs.map((item) => item.ref),
    ...blockedUsers.docs.map((item) => item.ref),
    ...ratings.docs.map((item) => item.ref),
    ...submittedReports.docs.map((item) => item.ref),
    // Profili en son sil: önceki bütün istekler kullanıcının sahiplik
    // bağlamında tamamlanmış olsun.
    userRef(uid),
  ];

  await deleteRefsInBatches(refs);
}

/**
 * Anonim Firebase hesabı silinmeden önce ürettiği kişisel veriyi kaldırır.
 * Misafir profil/araç/puan yazamaz; yalnız engel listesi ve şikâyet kaydı
 * oluşturabilir. Apple, otomatik oluşturulan misafir hesaplarında da uygulama
 * içinden hesap silme olanağı istediği için bu temizlik normal çıkıştan farklıdır.
 */
export async function deleteGuestUserData(uid: string): Promise<void> {
  const db = getDb();
  const [blockedUsers, submittedReports] = await Promise.all([
    getDocs(collection(db, USERS_COLLECTION, uid, 'blockedUsers')),
    getDocs(query(collection(db, 'contentReports'), where('reporterId', '==', uid))),
  ]);
  await deleteRefsInBatches([
    ...blockedUsers.docs.map((item) => item.ref),
    ...submittedReports.docs.map((item) => item.ref),
  ]);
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
