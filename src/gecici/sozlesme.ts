/**
 * ══════════════════════════════════════════════════════════════════════════
 *  GEÇİCİ — Faz 2 arayüz/servis sözleşmesi önerisi
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Bu klasörün tamamı silinecek. Var olma sebebi:
 *
 * Faz 2'de Selim ekranları, Mirza da Firebase/Auth/Firestore tarafını
 * yazıyor. Ekranların çalışabilmesi için hook'ların ŞEKLİNİ bilmesi gerek,
 * ama hook'lar henüz yok. Beklemek yerine burada bekleneni tanımlayıp
 * ekranları ona göre kurduk; Mirza'nın gerçek hook'ları gelince tek yapılacak
 * iş import'ları çevirip bu klasörü silmek.
 *
 * MİRZA İÇİN:
 *   1. Aşağıdaki `Vehicle` ve `AppUser` tiplerini `src/types/` altına taşı
 *      (orası senin). Alanları değiştirmek istersen değiştir — ama önce
 *      haber ver, çünkü formlar bu alanlara göre yazıldı.
 *   2. `useAuth` ve `useVehicles` hook'larını `src/hooks/` altında aşağıdaki
 *      imzalarla yaz.
 *   3. Ekranlardaki `@/gecici/...` import'larını `@/hooks/...` yap ve bu
 *      klasörü sil.
 *
 * Gerekçeler ve tartışma: kararlar.md → "Faz 2 arayüz/servis sözleşmesi".
 */

/** Soket tipleri. Türkiye'de yaygın olan dördü. */
export const SOKET_TIPLERI = ['Type 2', 'CCS', 'CHAdeMO', 'Type 1'] as const;
export type SoketTipi = (typeof SOKET_TIPLERI)[number];

export type AppUser = {
  id: string;
  email: string;
  /** Kullanıcının görünen adı. Kayıt formunda alınıyor. */
  displayName: string;
};

export type Vehicle = {
  id: string;
  /** Sahibi. Firestore'da `vehicles` koleksiyonunu kullanıcıya bağlayan alan. */
  userId: string;
  marka: string;
  model: string;
  /** Batarya kapasitesi, kWh. */
  bataryaKwh: number;
  /** Aracın desteklediği soket tipleri. En az bir tane. */
  soketTipleri: SoketTipi[];
  /** Aracın kabul ettiği maksimum şarj gücü, kW. */
  maksSarjGucuKw: number;
};

/** Yeni araç eklerken/düzenlerken formun ürettiği veri (id ve userId hariç). */
export type VehicleInput = Omit<Vehicle, 'id' | 'userId'>;

/**
 * `useAuth()` — oturum durumu ve kimlik işlemleri.
 *
 * `initializing`, uygulama açılırken Firebase'in "bu cihazda kayıtlı oturum
 * var mı" sorusunu cevaplamasını beklediğimiz an. Bu ayrım olmazsa uygulama
 * her açılışta bir an login ekranını gösterip sonra ana ekrana atlar.
 */
export type UseAuth = {
  user: AppUser | null;
  initializing: boolean;
  signIn(email: string, sifre: string): Promise<void>;
  signUp(email: string, sifre: string, displayName: string): Promise<void>;
  signOut(): Promise<void>;
};

/**
 * `useVehicles()` — oturum açmış kullanıcının araçları.
 *
 * Roadmap "birden fazla araç desteklenebilir şekilde tasarla" diyor, o yüzden
 * tekil değil liste.
 */
export type UseVehicles = {
  vehicles: Vehicle[];
  loading: boolean;
  add(input: VehicleInput): Promise<void>;
  update(id: string, input: VehicleInput): Promise<void>;
  remove(id: string): Promise<void>;
};

/**
 * Hataların ekrana nasıl taşınacağı.
 *
 * Firebase kendi hata kodlarını fırlatıyor (`auth/wrong-password` gibi).
 * Ekranlar bunları kullanıcıya olduğu gibi gösteremez. Anlaşma: hook'lar
 * hatayı `AuthError`a çevirip fırlatır, ekran `mesaj` alanını gösterir.
 */
export class AuthError extends Error {
  constructor(
    /** Kullanıcıya gösterilecek, Türkçe, ne yapacağını söyleyen metin. */
    public readonly mesaj: string,
    /** Loglama/hata ayıklama için ham kod (ör. "auth/wrong-password"). */
    public readonly kod?: string,
  ) {
    super(mesaj);
    this.name = 'AuthError';
  }
}
