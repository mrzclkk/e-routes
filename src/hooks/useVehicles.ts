import { useCallback, useEffect, useMemo, useState } from 'react';
import { toAuthError } from '@/services/auth';
import { updateUserProfile } from '@/services/users';
import {
  addVehicle as addVehicleDoc,
  deleteVehicle as deleteVehicleDoc,
  subscribeToVehicles,
  updateVehicle as updateVehicleDoc,
} from '@/services/vehicles';
import { useAuthStore } from '@/store/authStore';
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

/** Sabit boş liste: her render'da yeni dizi üretmek gereksiz render tetikler. */
const NO_VEHICLES: Vehicle[] = [];

export function useVehicles(): UseVehiclesResult {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const defaultVehicleId = useAuthStore((state) => state.profile?.defaultVehicleId ?? null);

  /**
   * Liste ve hata, ait oldukları kullanıcıyla birlikte saklanıyor.
   *
   * Neden böyle: kullanıcı çıkış yapıp başkası girdiğinde bir öncekinin
   * araçlarını temizlemek gerekiyor. Bunu bir effect'in içinde `setState` ile
   * yapmak, React'i gereksiz bir tur daha render etmeye zorluyor (ESLint de
   * `react-hooks/set-state-in-effect` ile uyarıyor). Onun yerine veriyi
   * sahibinin uid'siyle etiketleyip okurken karşılaştırıyoruz: uid uyuşmuyorsa
   * o veri zaten görünmüyor, silmeye gerek kalmıyor.
   */
  const [snapshot, setSnapshot] = useState<{ uid: string; vehicles: Vehicle[] } | null>(null);
  const [fault, setFault] = useState<{ uid: string | null; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!uid) return;

    const unsubscribe = subscribeToVehicles(
      uid,
      (next) => setSnapshot({ uid, vehicles: next }),
      (caught) => setFault({ uid, message: toAuthError(caught).message }),
    );

    // Ekran kapanınca ya da kullanıcı değişince aboneliği bırakıyoruz.
    // Bırakılmazsa dinleyici arka planda çalışmaya ve kota harcamaya devam eder.
    return unsubscribe;
  }, [uid]);

  const vehicles = snapshot?.uid === uid ? snapshot.vehicles : NO_VEHICLES;
  const loading = uid !== null && snapshot?.uid !== uid;
  const error = fault && fault.uid === uid ? fault.message : null;

  const run = useCallback(
    async (operation: (currentUid: string) => Promise<void>): Promise<boolean> => {
      const currentUid = useAuthStore.getState().user?.uid ?? null;
      if (!currentUid) {
        setFault({ uid: currentUid, message: 'Bu işlem için giriş yapmış olman gerekiyor.' });
        return false;
      }

      setBusy(true);
      setFault(null);
      try {
        await operation(currentUid);
        return true;
      } catch (caught) {
        setFault({ uid: currentUid, message: toAuthError(caught).message });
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

  const clearError = useCallback(() => setFault(null), []);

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
