import type { Unsubscribe } from 'firebase/firestore';
import { create } from 'zustand';
import { observeAuthState, toAuthError, type AuthUser } from '@/services/auth';
import { ensureUserProfile, subscribeToUserProfile } from '@/services/users';
import { startVehiclesListener, stopVehiclesListener } from '@/store/vehicleStore';
import type { UserProfile } from '@/types';

/**
 * Oturum durumu — uygulamanın tek kaynağı.
 *
 * Neden Zustand da React Context değil: oturumu neredeyse her ekran okuyacak.
 * Context ile bunun için uygulamanın en tepesine bir `<AuthProvider>` sarmak
 * gerekirdi; o dosya (`App.tsx`, `RootNavigator`) arayüz tarafına ait ve
 * servis katmanının oraya dokunması bölüşümü bozardı. Zustand'ın sarmalayıcıya
 * ihtiyacı yok: mağaza modülün kendisi, `useAuthStore()` diyen her bileşen
 * doğrudan bağlanıyor.
 *
 * Durumun üç hâli var ve üçü de gerçek:
 *
 * - `loading`  — Firebase, AsyncStorage'daki oturumu geri yüklüyor. Kısa ama
 *                sıfır değil; bu aralıkta giriş ekranını göstermek, zaten
 *                girmiş kullanıcıya bir anlığına login ekranı çaktırmak olur.
 * - `signedIn` — oturum açık. `user` dolu, `profile` birkaç yüz ms sonra dolar.
 * - `signedOut`— oturum yok (ya da hiç kurulamadı, `.env` boşsa `error` dolu).
 */
export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  profile: UserProfile | null;
  /** Gösterilebilir Türkçe hata. Oturum dinleyicisi veya bir işlem doldurur. */
  error: string | null;

  setProfile: (profile: UserProfile | null) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  profile: null,
  error: null,

  setProfile: (profile) => set({ profile }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
}));

/**
 * Dinleyiciler modül seviyesinde, mağazanın dışında tutuluyor: bunlar durum
 * değil, kaynak. Durumun içine koyulsaydı her render'da yeniden okunacak bir
 * fonksiyon referansı olurlardı.
 */
let stopAuthListener: (() => void) | null = null;
let stopProfileListener: Unsubscribe | null = null;
let profileGeneration = 0;

/**
 * Profil hazırlığı patlarsa (çoğunlukla ağ yok: `ensureUserProfile` bir
 * transaction, çevrimdışı çalışmaz) bu aralıkla yeniden denenir. Eskiden hata
 * tek seferlikti: dinleyici hiç kurulmuyor, bağlantı geri gelse de `profile`
 * uygulama yeniden başlatılana kadar `null` kalıyordu — varsayılan araç yok
 * sayılıyor, "aracıma uygun" eşleşmeleri sessizce kapanıyordu.
 */
const PROFILE_RETRY_MS = 10_000;
let profileRetryTimer: ReturnType<typeof setTimeout> | null = null;
/** Profil hazırlığının yazdığı hata; başarılı denemede yalnız O silinir. */
let profileFault: string | null = null;

function stopWatchingProfile() {
  profileGeneration += 1;
  if (profileRetryTimer) {
    clearTimeout(profileRetryTimer);
    profileRetryTimer = null;
  }
  stopProfileListener?.();
  stopProfileListener = null;
}

/**
 * Oturum açan kullanıcının profilini hazırlar ve canlı dinlemeye alır.
 *
 * `ensureUserProfile` güvenlik ağı: kayıt sırasında Auth kaydı oluşup Firestore
 * yazması yarıda kaldıysa (bağlantı koptu, uygulama kapandı) kullanıcı
 * profilsiz kalırdı. Burada bir sonraki açılışta eksik profil tamamlanıyor.
 *
 * `uid` karşılaştırması yarış durumu (race condition) içindir: profil
 * hazırlanırken kullanıcı çıkış yapıp başka bir hesapla girerse, geciken bu
 * cevabın yeni kullanıcının profilinin üstüne yazmasını istemiyoruz.
 */
async function watchProfile(user: AuthUser) {
  stopWatchingProfile();
  const generation = profileGeneration;

  try {
    const profile = await ensureUserProfile(user.uid, {
      email: user.email,
      displayName: user.displayName ?? '',
    });

    if (generation !== profileGeneration || useAuthStore.getState().user?.uid !== user.uid) return;
    // Önceki başarısız denemenin mesajı ekranda kalmasın — ama araya başka bir
    // işlemin hatası girdiyse ona dokunmuyoruz.
    const oncekiHata = profileFault;
    profileFault = null;
    useAuthStore.setState((state) => ({
      profile,
      error: oncekiHata !== null && state.error === oncekiHata ? null : state.error,
    }));

    stopProfileListener = subscribeToUserProfile(
      user.uid,
      (next) => {
        if (generation !== profileGeneration || useAuthStore.getState().user?.uid !== user.uid)
          return;
        useAuthStore.setState({ profile: next });
      },
      (error) => {
        if (generation === profileGeneration)
          useAuthStore.setState({ error: toAuthError(error).message });
      },
    );
  } catch (error) {
    if (generation !== profileGeneration || useAuthStore.getState().user?.uid !== user.uid) return;
    // Profil okunamadı ama oturum açık. Kullanıcıyı dışarı atmıyoruz; ekran
    // adı olmadan da çalışabilir. Arka planda yeniden deniyoruz (bkz.
    // `PROFILE_RETRY_MS`); kuşak sayacı çıkış/hesap değişiminde denemeyi düşürür.
    profileFault = toAuthError(error).message;
    useAuthStore.setState({ error: profileFault });
    profileRetryTimer = setTimeout(() => {
      profileRetryTimer = null;
      if (generation === profileGeneration && useAuthStore.getState().user?.uid === user.uid) {
        void watchProfile(user);
      }
    }, PROFILE_RETRY_MS);
  }
}

/**
 * Oturum dinleyicisini bir kez başlatır.
 *
 * `useAuth()` her çağrıldığında buraya uğruyor ama iş yalnızca ilk seferinde
 * yapılıyor. Dinleyici bilerek hiç kapatılmıyor: ömrü uygulamanın ömrü kadar.
 * Ekran bazlı açıp kapatmak, sekme değiştirdikçe oturumu yeniden çözmek
 * anlamına gelirdi.
 */
export function startAuthListener(): void {
  if (stopAuthListener) return;

  try {
    stopAuthListener = observeAuthState(
      (user) => {
        if (!user) {
          stopWatchingProfile();
          stopVehiclesListener();
          useAuthStore.setState({ status: 'signedOut', user: null, profile: null });
          return;
        }

        useAuthStore.setState({ status: 'signedIn', user, profile: null, error: null });

        // Misafir oturumunda Firestore'a hiç dokunmuyoruz: profil belgesi
        // yaratmak `firestore.rules` tarafından zaten engelleniyor (e-postası
        // yok), araç listesi de her zaman boş dönecekti. Dinleyicileri boşuna
        // kurmak kota harcamaktan başka bir işe yaramazdı.
        if (user.isAnonymous) {
          stopWatchingProfile();
          stopVehiclesListener();
          return;
        }

        // Araç dinleyicisi de oturumla birlikte başlıyor: ekranlar açıldığında
        // liste hazır olsun diye (bkz. vehicleStore'daki açıklama).
        startVehiclesListener(user.uid);
        void watchProfile(user);
      },
      (error) => {
        stopWatchingProfile();
        stopVehiclesListener();
        useAuthStore.setState({
          status: 'signedOut',
          user: null,
          profile: null,
          error: error.message,
        });
      },
    );
  } catch (error) {
    // Buraya en çok `.env` boşken düşülüyor: Firebase hiç kurulamıyor.
    // Uygulamayı çökertmek yerine "oturum yok + açıklayıcı hata" diyoruz,
    // giriş ekranı mesajı gösterebilsin.
    stopAuthListener = null;
    useAuthStore.setState({ status: 'signedOut', error: toAuthError(error).message });
  }
}

/** Testler ve hata ayıklama için: dinleyicileri kapatıp durumu sıfırlar. */
export function resetAuthStore(): void {
  stopAuthListener?.();
  stopAuthListener = null;
  stopWatchingProfile();
  profileFault = null;
  stopVehiclesListener();
  useAuthStore.setState({ status: 'loading', user: null, profile: null, error: null });
}
