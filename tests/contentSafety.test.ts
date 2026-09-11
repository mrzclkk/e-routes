import { beforeEach, expect, test, vi } from 'vitest';
import { getDb } from '@/services/firebase';
import { blockUser, reportRatingAndBlock } from '@/services/contentSafety';

const firestore = vi.hoisted(() => {
  const batch = {
    set: vi.fn(),
    commit: vi.fn().mockResolvedValue(undefined),
  };
  return {
    batch,
    collection: vi.fn((...path: unknown[]) => ({ type: 'collection', path })),
    doc: vi.fn((...path: unknown[]) => ({ type: 'doc', path })),
    onSnapshot: vi.fn(),
    serverTimestamp: vi.fn(() => 'server-time'),
    setDoc: vi.fn().mockResolvedValue(undefined),
    writeBatch: vi.fn(() => batch),
  };
});

vi.mock('firebase/firestore', () => firestore);

beforeEach(() => {
  vi.clearAllMocks();
  firestore.batch.commit.mockResolvedValue(undefined);
  vi.mocked(getDb).mockReturnValue({} as never);
});

test('kullanıcı engeli sahibinin özel alt koleksiyonuna yazılır', async () => {
  await blockUser('owner', 'blocked');

  expect(firestore.doc).toHaveBeenCalledWith({}, 'users', 'owner', 'blockedUsers', 'blocked');
  expect(firestore.setDoc).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ blockedUserId: 'blocked', createdAt: 'server-time' }),
  );
});

test('şikâyet raporu ve kullanıcı engeli aynı batch içinde yazılır', async () => {
  await reportRatingAndBlock({
    reporterId: 'owner',
    reportedUserId: 'reported',
    stationId: 'tomtom:station',
    ratingId: 'reported',
    reason: 'inappropriate',
  });

  expect(firestore.collection).toHaveBeenCalledWith({}, 'contentReports');
  expect(firestore.batch.set).toHaveBeenCalledTimes(2);
  expect(firestore.batch.set).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      reporterId: 'owner',
      reportedUserId: 'reported',
      stationId: 'tomtom:station',
      status: 'open',
    }),
  );
  expect(firestore.batch.commit).toHaveBeenCalledOnce();
});

test('kullanıcı kendisini şikâyet edemez veya engelleyemez', async () => {
  await expect(blockUser('same', 'same')).rejects.toThrow('Geçersiz kullanıcı');
  await expect(
    reportRatingAndBlock({
      reporterId: 'same',
      reportedUserId: 'same',
      stationId: 'station',
      ratingId: 'same',
      reason: 'inappropriate',
    }),
  ).rejects.toThrow('Geçersiz içerik');
});
