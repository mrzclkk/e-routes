import type { Unsubscribe } from 'firebase/firestore';
import { create } from 'zustand';
import { toAuthError } from '@/services/auth';
import { subscribeToVehicles } from '@/services/vehicles';
import type { Vehicle } from '@/types';

/**
 * Araç listesi — oturum gibi, tek merkezde.
 *
 * Neden mağazada da her ekranda ayrı ayrı dinlemiyoruz: `useVehicles()` kendi
 * içinde `onSnapshot` açsaydı, hook'u çağıran HER bileşen kendi aboneliğini
 * kurardı ve o abonelik boş bir listeyle başlardı. Bu, araç düzenleme
 * ekranında gerçek bir hataya yol açtı — form açıldığı anda liste henüz
 * boş olduğu için `useState(arac?.make ?? '')` boş değeri kilitliyor ve
 * kullanıcı dolu bir formu boş görüyordu.
 *
 * Dinleyici oturumla birlikte başlıyor (bkz. `authStore`), yani bir ekran
 * açıldığında liste çoktan hazır. Yan fayda: aynı sorgu için iki ayrı
 * dinleyici açılmıyor.
 */
interface VehicleState {
  vehicles: Vehicle[];
  /** İlk anlık görüntü henüz gelmedi. */
  loading: boolean;
  error: string | null;
}

export const useVehicleStore = create<VehicleState>(() => ({
  vehicles: [],
  loading: true,
  error: null,
}));

let stopVehicles: Unsubscribe | null = null;

/**
 * Verilen kullanıcının araçlarını dinlemeye başlar.
 *
 * Önce eski dinleyici kapatılıyor: kullanıcı hızlıca çıkıp başka bir hesapla
 * girerse, eski aboneliğin geciken anlık görüntüsü yeni kullanıcının
 * listesinin üstüne yazmasın. `unsubscribe` senkron çalıştığı için bundan
 * sonra o dinleyiciden tek bir geri çağrı daha gelmiyor.
 */
export function startVehiclesListener(uid: string): void {
  stopVehiclesListener();
  useVehicleStore.setState({ vehicles: [], loading: true, error: null });

  stopVehicles = subscribeToVehicles(
    uid,
    (vehicles) => useVehicleStore.setState({ vehicles, loading: false }),
    (error) => useVehicleStore.setState({ loading: false, error: toAuthError(error).message }),
  );
}

export function stopVehiclesListener(): void {
  stopVehicles?.();
  stopVehicles = null;
  useVehicleStore.setState({ vehicles: [], loading: false, error: null });
}

export function setVehicleError(error: string | null): void {
  useVehicleStore.setState({ error });
}
