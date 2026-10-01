import { useCallback, useEffect, useState } from 'react';
import {
  changePassword as authChangePassword,
  deleteCurrentUser,
  register as authRegister,
  signIn as authSignIn,
  signInAsGuest as authSignInAsGuest,
  signOut as authSignOut,
  sendPasswordReset as authSendPasswordReset,
  toAuthError,
  updateAuthDisplayName,
  verifyPassword,
  type AuthUser,
} from '@/services/auth';
import {
  deleteGuestUserData,
  deleteUserData,
  ensureUserProfile,
  updateUserProfile,
} from '@/services/users';
import { startAuthListener, useAuthStore, type AuthStatus } from '@/store/authStore';
import type { UserProfile, UserProfilePatch } from '@/types';

/**
 * Oturum için tek arayüz. Ekranlar Firebase'i hiç görmez, bunu çağırır.
 *
 * Yazma işlemleri `true`/`false` döndürüyor — hata fırlatmıyor. Böylece form
 * ekranları `try/catch` kurmadan şunu yazabiliyor:
 *
 * ```tsx
 * const { signIn, busy, error } = useAuth();
 * const onSubmit = async () => {
 *   if (await signIn(email, password)) navigation.replace('Tabs');
 * };
 * ```
 *
 * Başarısızlıkta hata mesajı `error` alanına düşüyor; ekranın yapması gereken
 * tek şey onu göstermek.
 */
export interface UseAuthResult {
  status: AuthStatus;
  user: AuthUser | null;
  profile: UserProfile | null;
  /** Gösterilebilir Türkçe hata mesajı. */
  error: string | null;
  /**
   * Uygulama açılırken Firebase'in "bu cihazda kayıtlı oturum var mı"
   * sorusuna cevabı henüz gelmedi. `busy` ile karıştırma: bu, oturumun ilk
   * kez çözülmesi; `busy` ise kullanıcının başlattığı bir işlem. Ayrı
   * olmalılar, yoksa uygulama her açılışta bir an giriş ekranını gösterip
   * sonra ana ekrana atlıyor.
   */
  initializing: boolean;
  isSignedIn: boolean;
  /**
   * Misafir oturumu mu? Misafirin profili ve aracı yok; harita, istasyon
   * listesi ve rota gibi hesap gerektirmeyen çekirdek özellikleri kullanır.
   */
  isGuest: boolean;
  /** Bir işlem sürüyor: butonu kilitle, göstergeyi çevir. */
  busy: boolean;

  signUp: (email: string, password: string, displayName: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  /** Hesap açmadan çekirdek harita/istasyon/rota özelliklerine giriş. */
  signInAsGuest: () => Promise<boolean>;
  /** Normal hesabı oturumdan çıkarır; misafir hesabını verileriyle kalıcı siler. */
  signOut: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  /** Oturum açıkken şifre değiştirir — önce mevcut şifreyle yeniden kimlik
   *  doğrulaması yapar (bkz. `@/services/auth`), sonra günceller. */
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  /**
   * Hesabı KALICI olarak siler: şifreyi doğrular, Firestore verisini
   * (profil + araç listesi) kaldırır, sonra Auth kaydını siler. Geri dönüşü
   * yok — ekran bir onay adımı olmadan çağırmamalı.
   */
  deleteAccount: (currentPassword: string) => Promise<boolean>;
  updateProfile: (patch: UserProfilePatch) => Promise<boolean>;
  clearError: () => void;
}

export function useAuth(): UseAuthResult {
  // Alanları tek tek seçiyoruz. Tek seferde nesne döndüren bir seçici
  // (`(s) => ({ user, profile })`) her render'da yeni nesne üretir ve Zustand
  // bunu "değişti" sayıp sonsuz render'a girer.
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const error = useAuthStore((state) => state.error);
  const setError = useAuthStore((state) => state.setError);
  const clearError = useAuthStore((state) => state.clearError);

  const [busy, setBusy] = useState(false);

  // Dinleyici bir kez kuruluyor; sonraki çağrılar hemen dönüyor.
  useEffect(() => {
    startAuthListener();
  }, []);

  /**
   * Ortak sarmalayıcı: meşgul bayrağını çevirir, hatayı yakalayıp Türkçeye
   * çevirir, sonucu `true`/`false` olarak döndürür. Her işlemde aynı beş satırı
   * tekrar yazmamak için.
   */
  const run = useCallback(
    async (operation: () => Promise<void>): Promise<boolean> => {
      setBusy(true);
      setError(null);
      try {
        await operation();
        return true;
      } catch (caught) {
        setError(toAuthError(caught).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [setError],
  );

  const signUp = useCallback(
    (email: string, password: string, displayName: string) =>
      run(async () => {
        const created = await authRegister(email, password, displayName);
        const name = displayName.trim();

        // Kayıt iki adım: önce Auth hesabı, sonra Firestore profili.
        // Oturum dinleyicisi hesap açılır açılmaz tetiklenip profili KENDİSİ
        // oluşturmuş olabilir — ama o an görünen ad henüz yazılmamıştı, yani
        // profil isimsiz kalmış olabilir. Aşağıdaki kontrol o boşluğu kapatıyor.
        const profileAfterCreate = await ensureUserProfile(created.uid, {
          email: created.email,
          displayName: name,
        });
        if (profileAfterCreate.displayName !== name) {
          await updateUserProfile(created.uid, { displayName: name });
        }
      }),
    [run],
  );

  const signIn = useCallback(
    (email: string, password: string) =>
      run(async () => {
        await authSignIn(email, password);
      }),
    [run],
  );

  const signInAsGuest = useCallback(
    () =>
      run(async () => {
        await authSignInAsGuest();
      }),
    [run],
  );

  const signOut = useCallback(() => {
    return run(async () => {
      const currentUser = useAuthStore.getState().user;
      if (currentUser?.isAnonymous) {
        // Anonim giriş de Firebase'de gerçek bir hesap oluşturur. Apple'ın
        // hesap silme kuralı otomatik açılan misafir hesaplarını da kapsar;
        // bu yüzden "çıkış" misafirde oturumu bırakmakla yetinmez.
        await deleteGuestUserData(currentUser.uid);
        try {
          await deleteCurrentUser();
        } catch (hata) {
          // Firebase hesap silmeyi "yakın zamanda giriş yapılmış" oturuma
          // bağlıyor. Hesaplı kullanıcı şifresiyle yeniden doğrulanıyor; anonim
          // kullanıcının doğrulayacak bir şeyi yok — günler önce açılmış bir
          // misafir oturumu bu hatayla HİÇ çıkamıyor, giriş ekranına
          // ulaşamıyordu. Veri yukarıda silindi; oturumu kapatıp bırakıyoruz
          // (geriye yalnız boş anonim Auth kaydı kalır).
          if (toAuthError(hata).code !== 'auth/requires-recent-login') throw hata;
          await authSignOut();
        }
        return;
      }
      await authSignOut();
    });
  }, [run]);

  const sendPasswordReset = useCallback(
    (email: string) =>
      run(async () => {
        await authSendPasswordReset(email);
      }),
    [run],
  );

  const changePassword = useCallback(
    (currentPassword: string, newPassword: string) =>
      run(async () => {
        await authChangePassword(currentPassword, newPassword);
      }),
    [run],
  );

  const deleteAccount = useCallback(
    (currentPassword: string) =>
      run(async () => {
        const uid = useAuthStore.getState().user?.uid;
        if (!uid) throw new Error('Bu işlem için giriş yapmış olman gerekiyor.');

        // Sıra önemli: şifre önce doğrulanıyor (yanlışsa hiçbir veri
        // silinmeden burada duruyor), Firestore verisi Auth kaydından ÖNCE
        // siliniyor (bkz. `deleteCurrentUser`'ın doc-comment'i, @/services/auth).
        await verifyPassword(currentPassword);
        await deleteUserData(uid);
        try {
          await deleteCurrentUser();
        } catch {
          // Firestore verisi zaten gitti; bu noktadan sonraki bir hata "yarım
          // silinmiş" bir hesap bırakıyor (bkz. kararlar.md → "İstisna —
          // Ayarlar ekranı"). İki adım da yeniden çağrıldığında güvenli
          // (`deleteUserData` zaten boş bir koleksiyonda no-op, `verifyPassword`
          // + `deleteCurrentUser` tek başına yeterli) — kullanıcıya bunu
          // söylüyoruz, jenerik bir hata değil.
          throw new Error(
            'Verilerin silindi ama hesabın hâlâ duruyor. Şifreni tekrar girip "Hesabı sil"e bas.',
          );
        }
      }),
    [run],
  );

  const updateProfile = useCallback(
    (patch: UserProfilePatch) =>
      run(async () => {
        const uid = useAuthStore.getState().user?.uid;
        if (!uid) throw new Error('Bu işlem için giriş yapmış olman gerekiyor.');

        await updateUserProfile(uid, patch);
        // Ad iki yerde duruyor (Auth + Firestore); ikisini birlikte güncelliyoruz
        // ki çevrimdışı açılışta gösterilen ad eskimiş olmasın.
        if (patch.displayName !== undefined) {
          await updateAuthDisplayName(patch.displayName);
        }
      }),
    [run],
  );

  return {
    status,
    user,
    profile,
    error,
    initializing: status === 'loading',
    isSignedIn: status === 'signedIn',
    isGuest: user?.isAnonymous === true,
    busy,
    signUp,
    signIn,
    signInAsGuest,
    signOut,
    sendPasswordReset,
    changePassword,
    deleteAccount,
    updateProfile,
    clearError,
  };
}
