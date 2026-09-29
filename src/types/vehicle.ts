/**
 * Araç profili — Firestore'daki `users/{uid}/vehicles/{id}` belgesi.
 *
 * Neden kullanıcının ALTINDA bir alt koleksiyon (subcollection) da, ayrı bir
 * kök koleksiyon değil: bir araç her zaman tek bir kullanıcıya ait. Yolun
 * kendisi sahipliği söylediği için güvenlik kuralı tek satır oluyor ve
 * "bu kullanıcının araçları" sorgusu ek dizin (index) istemiyor.
 */

/**
 * Soket tipleri. Türkiye'de yaygın olanlarla sınırlı tutuldu; Faz 4'te Open
 * Charge Map verisi bu kümeye eşlenecek (OCM'in kendi sayısal kodları var).
 */
export type ConnectorType = 'Type 1' | 'Type 2' | 'CCS2' | 'CHAdeMO' | 'Tesla';

/**
 * Sıra ekranda göründüğü sıra: en yaygın olan başta.
 *
 * Değerler boşluklu ("Type 2"), çünkü hem Firestore'a yazılan veri hem de
 * kullanıcının çipte/rozette gördüğü metin bunlar. Ayrı bir etiket sözlüğü
 * tutmak, `ChipSelect` gibi seçeneği doğrudan basan bileşenlere fazladan
 * eşleme parametresi eklemeyi gerektirirdi.
 */
export const CONNECTOR_TYPES: readonly ConnectorType[] = [
  'Type 2',
  'CCS2',
  'CHAdeMO',
  'Tesla',
  'Type 1',
] as const;

/**
 * Soketin uzun açıklaması ve akım tipi. Kısa ad zaten değerin kendisi.
 *
 * `current` alanı tema ile birlikte çalışıyor: `Badge` bileşeninin `dc`
 * varyantı (turuncu) yalnızca yüksek gerilim anlamına geliyor, dekorasyon
 * değil — bkz. kararlar.md.
 */
export const CONNECTOR_INFO: Record<ConnectorType, { description: string; current: 'ac' | 'dc' }> =
  {
    // Açıklama BAŞLIĞI tekrar etmez: araç formunda başlığın altında alt yazı
    // olarak çıkıyor ("Type 2" / "Type 2 (Mennekes) — …", denetim D13).
    'Type 1': { description: 'J1772 — tek fazlı AC', current: 'ac' },
    'Type 2': { description: 'Mennekes — Avrupa AC standardı', current: 'ac' },
    CCS2: { description: 'CCS Combo 2 — Türkiye’deki yaygın DC soketi', current: 'dc' },
    CHAdeMO: { description: 'Çoğunlukla Japon üreticiler', current: 'dc' },
    Tesla: { description: 'Supercharger ağı', current: 'dc' },
  };

export interface Vehicle {
  /** Firestore'un ürettiği belge kimliği. */
  id: string;
  /** Sahibinin uid'si. Yol zaten söylüyor ama okurken elde olsun diye tutuluyor. */
  ownerId: string;
  make: string;
  model: string;
  /** Batarya kapasitesi, kWh. */
  batteryCapacityKwh: number;
  /** Aracın kabul ettiği soketler. En az bir tane olmalı. */
  connectorTypes: ConnectorType[];
  /** Aracın çekebildiği en yüksek şarj gücü, kW. İstasyon 350 kW verse de araç bu kadarını alır. */
  maxChargePowerKw: number;
  createdAt: number;
  updatedAt: number;
}

/** Formdan gelen alanlar. Kimlik ve zaman damgalarını servis koyuyor. */
export type VehicleInput = Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

/** Düzenlemede kısmi güncelleme yapılabilir. */
export type VehiclePatch = Partial<VehicleInput>;

/** Formu doğrulamak için sınırlar — UI ve servis aynı sayıya baksın diye burada. */
export const VEHICLE_LIMITS = {
  batteryCapacityKwh: { min: 5, max: 250 },
  maxChargePowerKw: { min: 1, max: 400 },
} as const;

/**
 * Araç kaydını doğrular. Alan adına karşılık Türkçe hata mesajı döner; hata
 * yoksa boş nesne.
 *
 * Aynı işlevi hem form (anında geri bildirim) hem servis (yazmadan önce son
 * kontrol) kullanıyor — iki ayrı yerde iki farklı kural olmasın diye.
 */
export function validateVehicle(input: VehicleInput): Partial<Record<keyof VehicleInput, string>> {
  const errors: Partial<Record<keyof VehicleInput, string>> = {};

  if (!input.make.trim()) errors.make = 'Marka gerekli.';
  else if (input.make.trim().length > 60) errors.make = 'Marka en fazla 60 karakter olabilir.';
  if (!input.model.trim()) errors.model = 'Model gerekli.';
  else if (input.model.trim().length > 60) errors.model = 'Model en fazla 60 karakter olabilir.';

  const { batteryCapacityKwh: battery, maxChargePowerKw: power } = VEHICLE_LIMITS;
  if (!Number.isFinite(input.batteryCapacityKwh)) {
    errors.batteryCapacityKwh = 'Batarya kapasitesi sayı olmalı.';
  } else if (input.batteryCapacityKwh < battery.min || input.batteryCapacityKwh > battery.max) {
    errors.batteryCapacityKwh = `Batarya kapasitesi ${battery.min}-${battery.max} kWh arasında olmalı.`;
  }

  if (!Number.isFinite(input.maxChargePowerKw)) {
    errors.maxChargePowerKw = 'Maksimum şarj gücü sayı olmalı.';
  } else if (input.maxChargePowerKw < power.min || input.maxChargePowerKw > power.max) {
    errors.maxChargePowerKw = `Maksimum şarj gücü ${power.min}-${power.max} kW arasında olmalı.`;
  }

  if (input.connectorTypes.length === 0) {
    errors.connectorTypes = 'En az bir soket tipi seç.';
  } else if (
    input.connectorTypes.length > 5 ||
    input.connectorTypes.some((type) => !CONNECTOR_TYPES.includes(type))
  ) {
    errors.connectorTypes = 'Geçerli soket tipleri seç.';
  }

  return errors;
}
