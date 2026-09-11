import {
  createUserWithEmailAndPassword,
  deleteUser as firebaseDeleteUser,
  EmailAuthProvider,
  signInAnonymously,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword as firebaseUpdatePassword,
  updateProfile as firebaseUpdateAuthProfile,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/services/firebase';
import { validateDisplayName } from '@/types';

/**
 * Kimlik doğrulama işlemleri.
 *
 * Bu dosya SADECE Firebase Auth ile konuşuyor — kullanıcının adı, tercihleri,
 * araçları burada değil, Firestore'da (`users.ts`). Ayrı durmalarının nedeni:
 * Auth'un bildiği tek şey "bu e-posta/şifre bu uid'ye ait". Profil bilgisi
 * bizim kendi verimiz ve şekli zamanla değişecek; kimlik katmanını her
 * seferinde ellememek için ayrıldı.
 */

/** Auth'un bildiği kadarıyla kullanıcı. Profil için `UserProfile`'a bak. */
export interface AuthUser {
  uid: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  /**
   * Misafir oturumu mu?
   *
   * Firebase'in anonim girişiyle açılan oturumların da gerçek bir uid'si var
   * — yani kural katmanı açısından "giriş yapmış" sayılıyorlar. Ama
   * e-postaları yok, profil belgeleri yok ve araç kaydedemiyorlar. Ayrımı
   * burada taşımazsak bu farkı her yerde `email === ''` gibi dolaylı
   * işaretlerden çıkarmak gerekirdi.
   */
  isAnonymous: boolean;
}

/**
 * Firebase hataları koda göre ayırt edilsin diye kendi hata tipimiz.
 *
 * `message` doğrudan kullanıcıya gösterilebilir (Türkçe ve suçlayıcı değil);
 * `code` günlüğe/hata ayıklamaya bakan bizim içindir.
 */
export class AuthError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

/**
 * Firebase'in hata kodları → Türkçe, ne yapılacağını söyleyen mesajlar.
 *
 * Firebase varsayılan olarak İngilizce ve teknik konuşuyor
 * ("auth/invalid-credential"). Kullanıcıya bunu göstermek yerine burada
 * çeviriyoruz; listede olmayan bir kod gelirse genel bir mesaja düşüyoruz.
 *
 * Not: `auth/invalid-credential`, Firebase'in yeni davranışı gereği hem
 * "kullanıcı yok" hem "şifre yanlış" durumunu kapsıyor — hangisi olduğunu
 * söylemiyor, çünkü söylemek bir e-postanın kayıtlı olup olmadığını sızdırır.
 */
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'E-posta adresi geçerli görünmüyor.',
  'auth/missing-password': 'Şifre alanı boş.',
  'auth/email-already-in-use': 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.',
  'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
  'auth/invalid-credential': 'E-posta veya şifre hatalı.',
  'auth/user-not-found': 'E-posta veya şifre hatalı.',
  'auth/wrong-password': 'E-posta veya şifre hatalı.',
  'auth/user-disabled': 'Bu hesap devre dışı bırakılmış.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Bir süre bekleyip tekrar dene.',
  'auth/network-request-failed': 'İnternet bağlantısı kurulamadı. Bağlantını kontrol et.',
  'auth/operation-not-allowed':
    'Bu giriş yöntemi Firebase konsolunda açık değil. Authentication → Sign-in method bölümünden etkinleştir (e-posta/şifre ve misafir girişi için Anonymous).',
  'auth/admin-restricted-operation':
    'Misafir girişi Firebase konsolunda kapalı. Authentication → Sign-in method → Anonymous bölümünden aç.',
  // `changePassword` reauth adımı başarısız olup Firebase oturumu iptal
  // ederse (nadiren) düşülen genel kod — normalde reauth kendi hatasını
  // (invalid-credential/wrong-password) veriyor, bu yalnız yedek.
  'auth/requires-recent-login': 'Bu işlem için tekrar giriş yapman gerekiyor.',
};

/**
 * Yakalanan her şeyi gösterilebilir bir `AuthError`'a çevirir.
 *
 * `.env` eksikse `requireEnv` düz bir `Error` fırlatıyor; onun mesajı zaten
 * anlaşılır olduğu için olduğu gibi geçiriliyor.
 */
export function toAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) return error;

  const code = (error as { code?: string })?.code;
  if (typeof code === 'string') {
    return new AuthError(code, AUTH_ERROR_MESSAGES[code] ?? 'Bir şeyler ters gitti. Tekrar dene.');
  }

  const message = error instanceof Error ? error.message : 'Bir şeyler ters gitti. Tekrar dene.';
  return new AuthError('auth/unknown', message);
}

/** Firebase'in `User` nesnesinden yalnızca ihtiyacımız olan alanları alır. */
export function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    // E-posta/şifre ile açılmış her hesapta e-posta dolu; tip yine de
    // null'a izin verdiği için (anonim/telefon girişleri) boşa düşürüyoruz.
    email: user.email ?? '',
    displayName: user.displayName,
    emailVerified: user.emailVerified,
    isAnonymous: user.isAnonymous,
  };
}

export async function register(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthUser> {
  const displayNameError = validateDisplayName(displayName);
  if (displayNameError) throw new AuthError('auth/invalid-display-name', displayNameError);
  try {
    const auth = getFirebaseAuth();
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    // Adı Auth tarafına da yazıyoruz: Firestore'a ulaşamadığımız anlarda bile
    // (ör. çevrimdışı ilk açılış) kullanıcıya ismiyle hitap edebilelim.
    await firebaseUpdateAuthProfile(user, { displayName: displayName.trim() });
    return toAuthUser(user);
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  try {
    const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
    return toAuthUser(user);
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Misafir olarak giriş yapar (Firebase anonim kimlik doğrulama).
 *
 * Neden hesapsız kullanmak yerine misafir OTURUMU: uygulamanın veri katmanı
 * "her isteğin bir uid'si var" varsayımı üzerine kurulu — güvenlik kuralları
 * `request.auth.uid` ile çalışıyor. Girişsiz bir mod, o varsayımı her yerde
 * delmek demekti. Anonim oturum gerçek bir uid veriyor, böylece harita
 * çalışıyor ama kullanıcıdan hiçbir bilgi istenmiyor.
 *
 * Misafirin Firestore'da profili YOK: `firestore.rules` anonim oturumların
 * `users/` altına yazmasını engelliyor. Bu bilinçli — isimsiz, e-postasız
 * belgeler birikmesin.
 */
export async function signInAsGuest(): Promise<AuthUser> {
  try {
    const { user } = await signInAnonymously(getFirebaseAuth());
    return toAuthUser(user);
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function signOut(): Promise<void> {
  try {
    await firebaseSignOut(getFirebaseAuth());
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Şifre sıfırlama e-postası gönderir.
 *
 * Adres kayıtlı değilse Firebase yine de başarı döndürüyor (kimin kayıtlı
 * olduğunu sızdırmamak için). Ekranda "eğer bu adres kayıtlıysa e-posta
 * gönderildi" demek doğru olur.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Firebase, hassas işlemleri (şifre değiştirme, hesap silme) "yakın zamanda
 * giriş yapılmış" bir oturumla sınırlıyor (`auth/requires-recent-login`) — bir
 * ayarlar ekranında kaç saattir açık kalmış bir oturumda bu neredeyse hep
 * başarısız olur. Her iki işlem de aynı şekilde ÖNCE mevcut şifreyle yeniden
 * kimlik doğrulaması istiyor; kullanıcı zaten "mevcut şifre" alanını
 * dolduruyor, ekstra bir adım değil.
 *
 * Kullanıcı e-posta/şifreyle girmemişse (misafir oturumu, `isAnonymous`)
 * `currentUser.email` boş olur; bu durumda çağrı `auth/no-current-user` ile
 * başarısız olur — ekran bu butonları misafire zaten göstermemeli.
 */
async function reauthenticate(currentPassword: string): Promise<User> {
  const user = getFirebaseAuth().currentUser;
  if (!user?.email) {
    throw new AuthError('auth/no-current-user', 'Bu işlem için giriş yapmış olman gerekiyor.');
  }
  const kimlik = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, kimlik);
  return user;
}

/** Oturum açıkken şifreyi değiştirir. Bkz. `reauthenticate` üstündeki not. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  try {
    const user = await reauthenticate(currentPassword);
    await firebaseUpdatePassword(user, newPassword);
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Hesap silme akışının İLK adımı: şifreyi doğrular (bu sırada Firebase'in
 * "yakın geçmişte giriş" şartı da tazelenmiş olur). Bilerek Firestore verisini
 * silmeden ÖNCE, ayrı bir çağrı olarak duruyor — yanlış şifre yüzünden geri
 * dönüşü olmayan bir silmeye başlayıp sonra hata almak istemiyoruz. Sıralama:
 * `verifyPassword` → `deleteUserData` (`src/services/users.ts`) →
 * `deleteCurrentUser`, orkestrasyon `useAuth.ts`'te.
 */
export async function verifyPassword(currentPassword: string): Promise<void> {
  try {
    await reauthenticate(currentPassword);
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Firebase Auth hesabını kalıcı olarak siler. Yalnız `verifyPassword`
 * çağrısından hemen sonra çağrılmalı — o çağrı hem şifreyi doğrulamış hem
 * oturumu "taze" hâle getirmiş oluyor, bu yüzden burada şifre tekrar
 * istenmiyor. Firestore verisi (`deleteUserData`) bu çağrıdan ÖNCE silinmeli:
 * Auth kaydı silinince oturum de facto kapanıyor, o andan sonra Firestore'a
 * "bu kullanıcı" olarak yazılan hiçbir istek güvenlik kurallarından geçmez.
 */
export async function deleteCurrentUser(): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user) {
    throw new AuthError('auth/no-current-user', 'Bu işlem için giriş yapmış olman gerekiyor.');
  }
  try {
    await firebaseDeleteUser(user);
  } catch (error) {
    throw toAuthError(error);
  }
}

/** Auth tarafındaki görünen adı günceller (Firestore profili ayrı yazılır). */
export async function updateAuthDisplayName(displayName: string): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user) return;
  try {
    await firebaseUpdateAuthProfile(user, { displayName: displayName.trim() });
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Oturum durumunu dinler. Geriye aboneliği kapatan fonksiyon döner.
 *
 * Uygulama açıldığında Firebase, AsyncStorage'daki oturumu geri yüklemeye
 * çalışıyor ve bu bir tık sürüyor. Bu yüzden ilk çağrı hemen gelmeyebilir —
 * çağıran taraf o aralıkta "yükleniyor" göstermeli (bkz. `authStore`).
 */
export function observeAuthState(
  onChange: (user: AuthUser | null) => void,
  onError?: (error: AuthError) => void,
): () => void {
  return onAuthStateChanged(
    getFirebaseAuth(),
    (user) => onChange(user ? toAuthUser(user) : null),
    (error) => onError?.(toAuthError(error)),
  );
}
