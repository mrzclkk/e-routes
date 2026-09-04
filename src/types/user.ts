/**
 * Kullanıcı profili — Firestore'daki `users/{uid}` belgesinin uygulama içindeki
 * karşılığı.
 *
 * Firebase Auth ile Firestore'u karıştırma: Auth yalnızca kimliği (uid, e-posta,
 * şifre) tutar, "kim olduğun" bilgisini değil. Ad, tercih gibi alanlar bizim
 * kendi belgemizde yaşıyor — Auth'ta böyle bir yer yok.
 */

/**
 * İstasyon listesinin varsayılan sıralaması (roadmap Faz 5).
 * Kullanıcı bir kez seçiyor, uygulama her açılışta hatırlıyor.
 */
export type SortPreference = 'distance' | 'price' | 'power';

export const SORT_PREFERENCES: readonly SortPreference[] = ['distance', 'price', 'power'] as const;

/** Türkçe etiketler — ekranlarda bu sözlük kullanılır, elle metin yazılmaz. */
export const SORT_PREFERENCE_LABELS: Record<SortPreference, string> = {
  distance: 'Mesafeye göre',
  price: 'Fiyata göre',
  power: 'Güce göre',
};

export interface UserProfile {
  /** Firebase Auth uid'si. Belge kimliği de bu — ayrı bir id üretmiyoruz. */
  uid: string;
  email: string;
  displayName: string;
  preferredSort: SortPreference;
  /**
   * Kullanıcının "asıl" aracı. Faz 4'ten itibaren istasyon filtreleri (soket
   * tipi, maksimum güç) varsayılan olarak bu araca göre kurulacak.
   * Henüz araç eklenmemişse `null`.
   */
  defaultVehicleId: string | null;
  /** Epoch milisaniye. Firestore `Timestamp`'ı sınırda sayıya çevriliyor. */
  createdAt: number;
  updatedAt: number;
}

/** Kayıt sırasında verilebilen alanlar; gerisini servis dolduruyor. */
export interface UserProfileInput {
  email: string;
  displayName: string;
  preferredSort?: SortPreference;
}

/** Profil güncellemede değiştirilmesine izin verilen alanlar. */
export type UserProfilePatch = Partial<
  Pick<UserProfile, 'displayName' | 'preferredSort' | 'defaultVehicleId'>
>;
