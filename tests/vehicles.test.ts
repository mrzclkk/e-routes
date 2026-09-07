import { beforeEach, expect, test, vi } from 'vitest';
import type { VehicleInput } from '@/types';
import { addVehicle, deleteVehicle, updateVehicle } from '@/services/vehicles';
import { ensureUserProfile } from '@/services/users';

const transaction = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...parts: string[]) => parts.join('/'),
  doc: (_db: unknown, ...parts: string[]) => ({
    id: parts.at(-1) ?? 'generated',
    path: parts.length ? parts.join('/') : `${_db}/generated`,
  }),
  Timestamp: class {},
  serverTimestamp: () => 'server-time',
  runTransaction: async (_db: unknown, callback: (tx: typeof transaction) => Promise<unknown>) =>
    callback(transaction),
  getDoc: vi.fn(),
  onSnapshot: vi.fn(),
  updateDoc: vi.fn(),
  getDocs: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
}));

const input: VehicleInput = {
  make: 'Togg',
  model: 'T10X',
  batteryCapacityKwh: 58,
  maxChargePowerKw: 150,
  connectorTypes: ['CCS2'],
};
const snapshot = (data: object | null) => ({
  id: 'generated',
  exists: () => data !== null,
  data: () => data,
});
beforeEach(() => vi.clearAllMocks());

test('first vehicle and default selection are written in the same transaction', async () => {
  transaction.get.mockResolvedValue(snapshot({ defaultVehicleId: null }));
  const vehicle = await addVehicle('user', input);
  expect(vehicle.id).toBe('generated');
  expect(transaction.set).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/user/vehicles/generated' }),
    expect.objectContaining(input),
  );
  expect(transaction.update).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/user' }),
    expect.objectContaining({ defaultVehicleId: vehicle.id }),
  );
});

test('no vehicle is created when its profile is missing', async () => {
  transaction.get.mockResolvedValue(snapshot(null));
  await expect(addVehicle('user', input)).rejects.toThrow('Profil henüz hazır değil');
  expect(transaction.set).not.toHaveBeenCalled();
});

test('invalid partial vehicle edits are rejected before any update', async () => {
  transaction.get.mockResolvedValue(snapshot({ ...input, ownerId: 'user' }));
  await expect(updateVehicle('user', 'car', { batteryCapacityKwh: 4 })).rejects.toThrow('5-250');
  expect(transaction.update).not.toHaveBeenCalled();
});

test('deleting the default vehicle clears a missing replacement atomically', async () => {
  transaction.get
    .mockResolvedValueOnce(snapshot({ defaultVehicleId: 'car' }))
    .mockResolvedValueOnce(snapshot(null));
  await deleteVehicle('user', 'car', 'already-deleted');
  expect(transaction.delete).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/user/vehicles/car' }),
  );
  expect(transaction.update).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/user' }),
    expect.objectContaining({ defaultVehicleId: null }),
  );
});

test('ensuring an existing profile never resets its preferences', async () => {
  transaction.get.mockResolvedValue(
    snapshot({
      email: 'x@example.test',
      displayName: 'Existing',
      preferredSort: 'power',
      defaultVehicleId: 'car',
    }),
  );
  const profile = await ensureUserProfile('user', { email: 'x@example.test', displayName: '' });
  expect(profile.preferredSort).toBe('power');
  expect(profile.defaultVehicleId).toBe('car');
  expect(transaction.set).not.toHaveBeenCalled();
});
