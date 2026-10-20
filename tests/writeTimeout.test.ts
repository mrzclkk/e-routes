import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { toUserMessage } from '@/services/errors';
import { getDb } from '@/services/firebase';
import { submitRating } from '@/services/ratings';
import { WRITE_TIMEOUT_MS, withWriteTimeout } from '@/services/writeTimeout';

const firestore = vi.hoisted(() => ({
  collection: vi.fn((...path: unknown[]) => ({ type: 'collection', path })),
  deleteDoc: vi.fn(),
  doc: vi.fn((...path: unknown[]) => ({ type: 'doc', path })),
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  serverTimestamp: vi.fn(() => 'server-time'),
  setDoc: vi.fn(),
}));

vi.mock('firebase/firestore', () => firestore);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.mocked(getDb).mockReturnValue({} as never);
});

afterEach(() => {
  vi.useRealTimers();
});

test('süre dolmadan biten yazma olduğu gibi döner', async () => {
  await expect(withWriteTimeout(Promise.resolve('tamam'))).resolves.toBe('tamam');
});

test('yazma hatası aynen iletilir', async () => {
  const hata = new Error('permission-denied');
  await expect(withWriteTimeout(Promise.reject(hata))).rejects.toBe(hata);
});

test('askıda kalan yazma süre dolunca deadline-exceeded ile reddedilir', async () => {
  const askida = withWriteTimeout(new Promise<void>(() => {}), 1000);
  const sonuc = expect(askida).rejects.toMatchObject({ code: 'deadline-exceeded' });
  await vi.advanceTimersByTimeAsync(1000);
  await sonuc;
});

test('süre dolmadan önce reddedilmez', async () => {
  const askida = withWriteTimeout(new Promise<void>(() => {}), 1000);
  const durum = vi.fn();
  askida.catch(durum);
  await vi.advanceTimersByTimeAsync(999);
  expect(durum).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(durum).toHaveBeenCalledTimes(1);
});

test('çevrimdışı puan gönderme sonsuza dek dönmez, kullanıcı bağlantı mesajını görür', async () => {
  firestore.setDoc.mockReturnValue(new Promise<void>(() => {}));

  const gonderim = submitRating({
    stationId: 'tomtom:abc',
    userId: 'u1',
    score: 5,
    comment: 'Temizdi.',
    authorName: 'Ali',
  });
  const hata = gonderim.then(
    () => null,
    (e: unknown) => e,
  );
  await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS);

  expect(toUserMessage(await hata)).toBe(
    'İnternete ulaşılamıyor. Bağlantını kontrol edip tekrar dene.',
  );
});

test('bağlantı varken puan gönderme normal biter', async () => {
  firestore.setDoc.mockResolvedValue(undefined);

  await expect(
    submitRating({
      stationId: 'tomtom:abc',
      userId: 'u1',
      score: 4,
      comment: null,
      authorName: null,
    }),
  ).resolves.toBeUndefined();
  expect(firestore.setDoc).toHaveBeenCalledTimes(1);
});
