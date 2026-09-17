import { beforeEach, expect, test, vi } from 'vitest';
import { getDb } from '@/services/firebase';
import { loadProvinceStationCounts } from '@/services/provinceStationCounts';

const firestore = vi.hoisted(() => ({
  doc: vi.fn((...path: unknown[]) => ({ type: 'doc', path })),
  getDoc: vi.fn(),
}));

vi.mock('firebase/firestore', () => firestore);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDb).mockReturnValue({} as never);
});

test('geçerli belgeyi aynen döner', async () => {
  firestore.getDoc.mockResolvedValue({
    data: () => ({ counts: { Sakarya: { all: 120, public: 101 } } }),
  });
  await expect(loadProvinceStationCounts()).resolves.toEqual({
    Sakarya: { all: 120, public: 101 },
  });
});

test('bozuk alanlı il atlanır, geçerliler kalır', async () => {
  firestore.getDoc.mockResolvedValue({
    data: () => ({
      counts: {
        Sakarya: { all: 120, public: 101 },
        Kocaeli: { all: 'x', public: 5 },
        Bolu: { all: -1, public: 0 },
      },
    }),
  });
  await expect(loadProvinceStationCounts()).resolves.toEqual({
    Sakarya: { all: 120, public: 101 },
  });
});

test('belge yoksa boş nesne döner', async () => {
  firestore.getDoc.mockResolvedValue({ data: () => undefined });
  await expect(loadProvinceStationCounts()).resolves.toEqual({});
});
