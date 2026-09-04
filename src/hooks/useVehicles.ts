import { useCallback, useMemo, useState } from 'react';
import { toAuthError } from '@/services/auth';
import { updateUserProfile } from '@/services/users';
import {
  addVehicle as addVehicleDoc,
  deleteVehicle as deleteVehicleDoc,
  updateVehicle as updateVehicleDoc,
} from '@/services/vehicles';
import { useAuthStore } from '@/store/authStore';
import { setVehicleError, useVehicleStore } from '@/store/vehicleStore';
import type { Vehicle, VehicleInput, VehiclePatch } from '@/types';

/**
 * Kullanıcının araçları — canlı liste ve üzerinde yapılabilecek işlemler.
 *
 * Liste `onSnapshot` ile dinleniyor, tek seferlik okunmuyor. Farkı şu:
 * kullanıcı araç eklediğinde ekranı elle tazelemek gerekmiyor, Firestore
 * değişikliği kendisi haber veriyor. Üstelik yazma isteği sunucuya varmadan
 * önce yerel önbellekten bir bildirim geliyor, yani "Kaydet"e basınca araç
 * listede anında beliriyor.
 */
export interface UseVehiclesResult {
  vehicles: Vehicle[];
  /** İlk liste henüz gelmedi. */
  loading: boolean;
  error: string | null;
  /** Bir ekleme/güncelleme/silme sürüyor. */
  busy: boolean;
  /** Profildeki `defaultVehicleId`ye karşılık gelen araç; yoksa `null`. */
  defaultVehicle: Vehicle | null;

  addVehicle: (input: VehicleInput) => Promise<boolean>;
  updateVehicle: (vehicleId: string, patch: VehiclePatch) => Promise<boolean>;
  removeVehicle: (vehicleId: string) => Promise<boolean>;
  setDefaultVehicle: (vehicleId: string | null) => Promise<boolean>;
  clearError: () => void;
}

export function useVehicles(): UseVehiclesResult {
  const defaultVehicleId = useAuthStore((state) => state.profile?.defaultVehicleId ?? null);

  // Liste ve dinleyici mağazada: abonelik oturumla birlikte başlıyor, bu
  // hook'u çağıran her ekran hazır listeyi buluyor. Kendi `onSnapshot`umuzu
  // açsaydık ekran ilk render'da boş liste görürdü — araç düzenleme formunun
  // boş açılmasının sebebi tam olarak buydu.
  const vehicles = useVehicleStore((state) => state.vehicles);
  const loading = useVehicleStore((state) => state.loading);
  const error = useVehicleStore((state) => state.error);

  // `busy` yerel kalıyor: mağazadaki liste paylaşımlı ama "bu ekranda bir
  // kaydetme sürüyor" bilgisi o ekrana ait.
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (operation: (currentUid: string) => Promise<void>): Promise<boolean> => {
      const currentUid = useAuthStore.getState().user?.uid ?? null;
      if (!currentUid) {
        setVehicleError('Bu işlem için giriş yapmış olman gerekiyor.');
        return false;
      }

      setBusy(true);
      setVehicleError(null);
      try {
        await operation(currentUid);
        return true;
      } catch (caught) {
        setVehicleError(toAuthError(caught).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const addVehicle = useCallback(
    (input: VehicleInput) =>
      run(async (currentUid) => {
        const created = await addVehicleDoc(currentUid, input);
        // İlk araç kendiliğinden varsayılan olsun: kullanıcıya tek araçlıyken
        // "hangisi asıl aracın" diye sormanın anlamı yok.
        if (!useAuthStore.getState().profile?.defaultVehicleId) {
          await updateUserProfile(currentUid, { defaultVehicleId: created.id });
        }
      }),
    [run],
  );

  const updateVehicle = useCallback(
    (vehicleId: string, patch: VehiclePatch) =>
      run(async (currentUid) => {
        await updateVehicleDoc(currentUid, vehicleId, patch);
      }),
    [run],
  );

  const removeVehicle = useCallback(
    (vehicleId: string) =>
      run(async (currentUid) => {
        await deleteVehicleDoc(currentUid, vehicleId);

        // Silinen araç varsayılansa profildeki işaret ortada kalmasın:
        // kalan araçlardan ilkine geçiyoruz, hiç kalmadıysa boşaltıyoruz.
        if (useAuthStore.getState().profile?.defaultVehicleId === vehicleId) {
          const next = vehicles.find((vehicle) => vehicle.id !== vehicleId) ?? null;
          await updateUserProfile(currentUid, { defaultVehicleId: next?.id ?? null });
        }
      }),
    [run, vehicles],
  );

  const setDefaultVehicle = useCallback(
    (vehicleId: string | null) =>
      run(async (currentUid) => {
        await updateUserProfile(currentUid, { defaultVehicleId: vehicleId });
      }),
    [run],
  );

  const defaultVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === defaultVehicleId) ?? null,
    [vehicles, defaultVehicleId],
  );

  const clearError = useCallback(() => setVehicleError(null), []);

  return {
    vehicles,
    loading,
    error,
    busy,
    defaultVehicle,
    addVehicle,
    updateVehicle,
    removeVehicle,
    setDefaultVehicle,
    clearError,
  };
}

/**
 * Tek bir aracı seçer — düzenleme ekranı için.
 *
 * Ayrı bir Firestore okuması yapmıyor: liste zaten canlı dinleniyor, aynı
 * veriyi ikinci kez çekmek boşuna istek olurdu.
 */
export function useVehicle(vehicleId: string | null | undefined): Vehicle | null {
  const { vehicles } = useVehicles();
  return useMemo(
    () => vehicles.find((vehicle) => vehicle.id === vehicleId) ?? null,
    [vehicles, vehicleId],
  );
}
