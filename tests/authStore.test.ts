import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { observeAuthState, type AuthUser } from '@/services/auth';
import { ensureUserProfile, subscribeToUserProfile } from '@/services/users';
import { resetAuthStore, startAuthListener, useAuthStore } from '@/store/authStore';
import type { UserProfile } from '@/types';

vi.mock('@/services/auth', () => ({
  observeAuthState: vi.fn(),
  toAuthError: (hata: unknown) => ({
    code: 'test',
    message: hata instanceof Error ? hata.message : 'hata',
  }),
}));
vi.mock('@/services/users', () => ({
  ensureUserProfile: vi.fn(),
  subscribeToUserProfile: vi.fn(),
}));
vi.mock('@/store/vehicleStore', () => ({
  startVehiclesListener: vi.fn(),
  stopVehiclesListener: vi.fn(),
}));

const kullanici: AuthUser = {
  uid: 'u1',
  email: 'a@b.co',
  displayName: 'Selim',
  emailVerified: true,
  isAnonymous: false,
};

const profil: UserProfile = {
  uid: 'u1',
  email: 'a@b.co',
  displayName: 'Selim',
  preferredSort: 'distance',
  defaultVehicleId: 'arac-1',
  createdAt: 0,
  updatedAt: 0,
};

/** Dinleyiciyi kurar; Firebase'in oturum bildirimini taklit eden fonksiyonu döndürür. */
function oturumDinleyicisi(): (user: AuthUser | null) => void {
  let bildir: (user: AuthUser | null) => void = () => undefined;
  vi.mocked(observeAuthState).mockImplementation((onChange) => {
    bildir = onChange;
    return () => undefined;
  });
  startAuthListener();
  return (user) => bildir(user);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(subscribeToUserProfile).mockReturnValue(() => undefined);
});

afterEach(() => {
  resetAuthStore();
  vi.useRealTimers();
});

test('profil hazırlığı patlarsa yeniden denenir; başarınca profil gelir ve hata silinir', async () => {
  vi.mocked(ensureUserProfile)
    .mockRejectedValueOnce(new Error('çevrimdışı'))
    .mockResolvedValueOnce(profil);
  const bildir = oturumDinleyicisi();

  bildir(kullanici);
  await vi.advanceTimersByTimeAsync(0);
  expect(useAuthStore.getState().profile).toBeNull();
  expect(useAuthStore.getState().error).toBe('çevrimdışı');
  expect(subscribeToUserProfile).not.toHaveBeenCalled();

  await vi.advanceTimersByTimeAsync(10_000);
  expect(ensureUserProfile).toHaveBeenCalledTimes(2);
  expect(useAuthStore.getState().profile).toEqual(profil);
  expect(useAuthStore.getState().error).toBeNull();
  expect(subscribeToUserProfile).toHaveBeenCalledTimes(1);
});

test('yeniden deneme beklerken çıkış yapılırsa deneme düşer', async () => {
  vi.mocked(ensureUserProfile).mockRejectedValue(new Error('çevrimdışı'));
  const bildir = oturumDinleyicisi();

  bildir(kullanici);
  await vi.advanceTimersByTimeAsync(0);
  bildir(null);
  await vi.advanceTimersByTimeAsync(60_000);

  expect(ensureUserProfile).toHaveBeenCalledTimes(1);
  expect(useAuthStore.getState().status).toBe('signedOut');
});

test('başarılı deneme, araya giren başka bir işlemin hatasını silmez', async () => {
  vi.mocked(ensureUserProfile)
    .mockRejectedValueOnce(new Error('çevrimdışı'))
    .mockResolvedValueOnce(profil);
  const bildir = oturumDinleyicisi();

  bildir(kullanici);
  await vi.advanceTimersByTimeAsync(0);
  useAuthStore.getState().setError('Şifre hatalı.');
  await vi.advanceTimersByTimeAsync(10_000);

  expect(useAuthStore.getState().profile).toEqual(profil);
  expect(useAuthStore.getState().error).toBe('Şifre hatalı.');
});
