import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
  type FirebaseOptions,
} from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import {
  getAuth,
  initializeAuth,
  type Auth,
  type Persistence,
  type ReactNativeAsyncStorage,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { env, requireEnv } from '@/config/env';

/**
 * Firebase'in tek kurulum noktası.
 *
 * Üç nesne var ve üçü de tembel (lazy) kuruluyor:
 *
 * - **App** — yapılandırmayı taşıyan kap. Diğer ikisi bunun üstüne biniyor.
 * - **Auth** — kimlik. Kim giriş yapmış, oturum açık mı.
 * - **Firestore** — veritabanı. `users`, `vehicles` belgeleri.
 *
 * Neden tembel: `requireEnv` eksik anahtarı fırlatıyor. Kurulum modül
 * yüklenirken yapılsaydı, `.env` boş olan bir makinede uygulama hiç
 * açılmazdı — oysa istediğimiz, hatanın yalnızca Firebase'e gerçekten
 * ihtiyaç duyan ekranda ve anlaşılır bir mesajla çıkması.
 * (Aynı gerekçe `src/config/env.ts` içinde de anlatılıyor.)
 */

/**
 * `getReactNativePersistence` React Native derlemesinde gerçekten VAR, ama
 * paketin tiplerinde görünmüyor: `@firebase/auth`ın `package.json`ında
 * `"types"` anahtarı `"react-native"` koşulundan ÖNCE geliyor, bu yüzden
 * TypeScript her koşulda web tiplerini okuyor. Metro çalışma zamanında doğru
 * derlemeyi seçtiği için fonksiyon yerinde; eksik olan yalnızca tip bildirimi.
 * Onu burada, tek yerde ve elle veriyoruz.
 */
const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (storage: ReactNativeAsyncStorage) => Persistence;
};

let cachedApp: FirebaseApp | undefined;
let cachedAuth: Auth | undefined;
let cachedDb: Firestore | undefined;

function firebaseOptions(): FirebaseOptions {
  const { firebase } = env;
  return {
    apiKey: requireEnv(firebase.apiKey, 'EXPO_PUBLIC_FIREBASE_API_KEY'),
    authDomain: requireEnv(firebase.authDomain, 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
    projectId: requireEnv(firebase.projectId, 'EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
    storageBucket: requireEnv(firebase.storageBucket, 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: requireEnv(
      firebase.messagingSenderId,
      'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    ),
    appId: requireEnv(firebase.appId, 'EXPO_PUBLIC_FIREBASE_APP_ID'),
  };
}

export function getFirebaseApp(): FirebaseApp {
  if (!cachedApp) {
    // getApps() kontrolü Fast Refresh içindir: kaydettiğinde modül yeniden
    // çalışabiliyor, aynı adla ikinci kez initializeApp çağırmak hata veriyor.
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseOptions());
  }
  return cachedApp;
}

/**
 * Auth, oturumu AsyncStorage'a yazacak şekilde kuruluyor.
 *
 * Varsayılan davranış tarayıcı için tasarlanmış; React Native'de yazacak yer
 * bulamadığı için oturumu yalnızca bellekte tutuyor ve uygulama kapanınca
 * kullanıcı çıkış yapmış oluyor. Kalıcılığı elle vermek zorundayız.
 */
export function getFirebaseAuth(): Auth {
  if (!cachedAuth) {
    const app = getFirebaseApp();
    try {
      cachedAuth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch (error) {
      // Fast Refresh sonrası aynı app için ikinci kez initializeAuth çağrılırsa
      // Firebase 'already-initialized' diyor; o durumda var olanı alıyoruz.
      // Başka bir hataysa yutmuyoruz.
      if ((error as { code?: string }).code !== 'auth/already-initialized') throw error;
      cachedAuth = getAuth(app);
    }
  }
  return cachedAuth;
}

/**
 * Firestore. Ek ayar vermiyoruz: SDK, React Native'de bağlantı yöntemini
 * (long polling) kendisi seçiyor.
 */
export function getDb(): Firestore {
  if (!cachedDb) {
    cachedDb = getFirestore(getFirebaseApp());
  }
  return cachedDb;
}

/**
 * `.env` dolu mu? Ekranların "Firebase yapılandırılmamış" durumunu, hata
 * fırlatmadan önce sorabilmesi için.
 */
export function isFirebaseConfigured(): boolean {
  const { firebase } = env;
  return Boolean(firebase.apiKey && firebase.projectId && firebase.appId);
}
