import { beforeEach, expect, test, vi } from 'vitest';
import { getDb } from '@/services/firebase';
import { deleteGuestUserData, deleteUserData } from '@/services/users';

const firestore = vi.hoisted(() => {
  const batch = {
    delete: vi.fn(),
    commit: vi.fn().mockResolvedValue(undefined),
  };
  return {
    batch,
    collection: vi.fn((...path: unknown[]) => ({ type: 'collection', path })),
    collectionGroup: vi.fn((...path: unknown[]) => ({ type: 'collectionGroup', path })),
    doc: vi.fn((...path: unknown[]) => ({ type: 'doc', path })),
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    onSnapshot: vi.fn(),
    query: vi.fn((...parts: unknown[]) => ({ type: 'query', parts })),
    runTransaction: vi.fn(),
    serverTimestamp: vi.fn(),
    updateDoc: vi.fn(),
    where: vi.fn((...parts: unknown[]) => ({ type: 'where', parts })),
    writeBatch: vi.fn(() => batch),
  };
});

vi.mock('firebase/firestore', () => firestore);

beforeEach(() => {
  vi.clearAllMocks();
  firestore.batch.commit.mockResolvedValue(undefined);
  vi.mocked(getDb).mockReturnValue({} as never);
});

test('misafir çıkış temizliği yalnız engelleri ve gönderdiği raporları siler', async () => {
  const blockedRef = { id: 'blocked' };
  const reportRef = { id: 'report' };
  firestore.getDocs
    .mockResolvedValueOnce({ docs: [{ ref: blockedRef }] })
    .mockResolvedValueOnce({ docs: [{ ref: reportRef }] });

  await deleteGuestUserData('guest-uid');

  expect(firestore.collection).toHaveBeenCalledWith({}, 'users', 'guest-uid', 'blockedUsers');
  expect(firestore.where).toHaveBeenCalledWith('reporterId', '==', 'guest-uid');
  expect(firestore.batch.delete).toHaveBeenCalledWith(blockedRef);
  expect(firestore.batch.delete).toHaveBeenCalledWith(reportRef);
  expect(firestore.batch.commit).toHaveBeenCalledOnce();
});

test('hesap silme profil, araç, engel, puan/yorum ve gönderilen raporları kapsar', async () => {
  const vehicleRef = { id: 'vehicle' };
  const blockedRef = { id: 'blocked' };
  const ratingRef = { id: 'rating' };
  const reportRef = { id: 'report' };
  firestore.getDocs
    .mockResolvedValueOnce({ docs: [{ ref: vehicleRef }] })
    .mockResolvedValueOnce({ docs: [{ ref: blockedRef }] })
    .mockResolvedValueOnce({ docs: [{ ref: ratingRef }] })
    .mockResolvedValueOnce({ docs: [{ ref: reportRef }] });

  await deleteUserData('owner-uid');

  expect(firestore.collection).toHaveBeenCalledWith({}, 'users', 'owner-uid', 'vehicles');
  expect(firestore.collection).toHaveBeenCalledWith({}, 'users', 'owner-uid', 'blockedUsers');
  expect(firestore.collectionGroup).toHaveBeenCalledWith({}, 'ratings');
  expect(firestore.where).toHaveBeenCalledWith('userId', '==', 'owner-uid');
  expect(firestore.where).toHaveBeenCalledWith('reporterId', '==', 'owner-uid');
  expect(firestore.batch.delete).toHaveBeenCalledWith(vehicleRef);
  expect(firestore.batch.delete).toHaveBeenCalledWith(blockedRef);
  expect(firestore.batch.delete).toHaveBeenCalledWith(ratingRef);
  expect(firestore.batch.delete).toHaveBeenCalledWith(reportRef);
  expect(firestore.batch.delete).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'doc', path: [{}, 'users', 'owner-uid'] }),
  );
  expect(firestore.batch.commit).toHaveBeenCalledOnce();
});

test('misafirin kişisel Firestore verisi yoksa silme no-op olur', async () => {
  firestore.getDocs.mockResolvedValue({ docs: [] });

  await deleteGuestUserData('guest-uid');

  expect(firestore.writeBatch).not.toHaveBeenCalled();
});
