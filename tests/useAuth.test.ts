import { afterEach, expect, test, vi } from 'vitest';
import { act } from 'react-test-renderer';
import { renderHook } from './helpers';
import { deleteCurrentUser, signOut as authSignOut, type AuthUser } from '@/services/auth';
import { deleteGuestUserData } from '@/services/users';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/hooks/useAuth';

/** Servisin `AuthError`'ı gibi `code` taşıyan hata. */
function kodluHata(code: string): Error {
  return Object.assign(new Error(code), { code });
}

vi.mock('@/services/auth', () => ({
  changePassword: vi.fn(),
  deleteCurrentUser: vi.fn(),
  register: vi.fn(),
  signIn: vi.fn(),
  signInAsGuest: vi.fn(),
  signOut: vi.fn(),
  sendPasswordReset: vi.fn(),
  updateAuthDisplayName: vi.fn(),
  verifyPassword: vi.fn(),
  // Gerçeği gibi: kodlu hatayı olduğu gibi geçirir.
  toAuthError: (hata: unknown) => hata as { code: string; message: string },
}));
vi.mock('@/services/users', () => ({
  deleteGuestUserData: vi.fn(),
  deleteUserData: vi.fn(),
  ensureUserProfile: vi.fn(),
  updateUserProfile: vi.fn(),
}));
// Gerçek depo Firebase dinleyicilerini içeri alıyor; hook'un okuduğu kadarı yeter.
vi.mock('@/store/authStore', async () => {
  const { create } = await import('zustand');
  type Durum = {
    status: string;
    user: unknown;
    profile: unknown;
    error: string | null;
    setError: (error: string | null) => void;
    clearError: () => void;
  };
  const useAuthStore = create<Durum>((set) => ({
    status: 'signedIn',
    user: null,
    profile: null,
    error: null,
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
  }));
  return { useAuthStore, startAuthListener: vi.fn() };
});

const misafir: AuthUser = {
  uid: 'm1',
  email: '',
  displayName: null,
  emailVerified: false,
  isAnonymous: true,
};

afterEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState({ user: null, error: null });
});

async function misafirCikisi(): Promise<boolean> {
  useAuthStore.setState({ user: misafir });
  const hook = await renderHook(() => useAuth(), undefined);
  let sonuc = false;
  await act(async () => {
    sonuc = await hook.result.signOut();
  });
  return sonuc;
}

test('misafir çıkışı: veriyi ve anonim hesabı siler, ayrıca oturum kapatmaz', async () => {
  expect(await misafirCikisi()).toBe(true);
  expect(deleteGuestUserData).toHaveBeenCalledWith('m1');
  expect(deleteCurrentUser).toHaveBeenCalledTimes(1);
  expect(authSignOut).not.toHaveBeenCalled();
});

test('misafir çıkışı: hesap "yakın zamanda giriş" şartına takılırsa oturum yine kapanır', async () => {
  vi.mocked(deleteCurrentUser).mockRejectedValue(kodluHata('auth/requires-recent-login'));
  expect(await misafirCikisi()).toBe(true);
  expect(deleteGuestUserData).toHaveBeenCalledWith('m1');
  expect(authSignOut).toHaveBeenCalledTimes(1);
  expect(useAuthStore.getState().error).toBeNull();
});

test('misafir çıkışı: başka bir hata (ağ) oturumu kapatmaz, hata gösterilir', async () => {
  vi.mocked(deleteCurrentUser).mockRejectedValue(kodluHata('auth/network-request-failed'));
  expect(await misafirCikisi()).toBe(false);
  expect(authSignOut).not.toHaveBeenCalled();
  expect(useAuthStore.getState().error).toBe('auth/network-request-failed');
});
