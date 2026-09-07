import type { ConnectorType } from '@/types/vehicle';

/**
 * Türkiye'de satılan elektrikli araç modelleri — araç formundaki
 * marka/model seçicisi ve otomatik doldurma için statik referans.
 *
 * DEĞERLER ÖLÇÜLMEDİ — üreticilerin yayımladığı genel teknik verilerden
 * derlendi (batarya kapasitesi, azami DC şarj gücü, soket tipi). TomTom/OCM
 * kararlarının aksine burada "canlı API ile doğrulandı" diyemiyoruz; bir
 * modelin birden fazla donanım seviyesi (trim) farklı batarya/güç
 * kombinasyonuyla satılabiliyor ve zamanla model yılı güncellemeleri
 * değişebiliyor. Bu yüzden form bu değerleri yalnızca ÖN DOLGU olarak
 * kullanıyor — kullanıcı kaydetmeden önce hâlâ düzeltebiliyor
 * (`VehicleFormScreen`, alanlar seçim sonrası kilitlenmiyor).
 *
 * Listede olmayan bir araç için "Listede yok, elle gir" seçeneği formu
 * boş alanlarla açık bırakıyor — bu katalog kapsayıcı olma iddiasında değil.
 */
export interface VehicleModel {
  make: string;
  model: string;
  batteryCapacityKwh: number;
  maxChargePowerKw: number;
  connectorTypes: ConnectorType[];
}

/** Avrupa/Türkiye pazarındaki tipik kombinasyon: AC için Type 2, DC hızlı şarj için CCS2. */
const AC_DC_STANDART: ConnectorType[] = ['Type 2', 'CCS2'];

export const VEHICLE_CATALOG: readonly VehicleModel[] = [
  {
    make: 'Togg',
    model: 'T10X V1 RWD Standart Menzil',
    batteryCapacityKwh: 52.4,
    maxChargePowerKw: 88,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Togg',
    model: 'T10X V1 RWD Uzun Menzil',
    batteryCapacityKwh: 88.5,
    maxChargePowerKw: 180,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Togg',
    model: 'T10X V2 AWD Uzun Menzil',
    batteryCapacityKwh: 88.5,
    maxChargePowerKw: 180,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Tesla',
    model: 'Model 3 RWD',
    batteryCapacityKwh: 60,
    maxChargePowerKw: 170,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Tesla',
    model: 'Model 3 Long Range',
    batteryCapacityKwh: 79,
    maxChargePowerKw: 250,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Tesla',
    model: 'Model Y RWD',
    batteryCapacityKwh: 60,
    maxChargePowerKw: 170,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Tesla',
    model: 'Model Y Long Range',
    batteryCapacityKwh: 75,
    maxChargePowerKw: 250,
    connectorTypes: AC_DC_STANDART,
  },
  {
    // DEĞERLER DOĞRULANMALI: 2025 Avrupa lansmanı, dosyanın başındaki uyarı
    // burada bir kat daha geçerli. 45.1 kWh Blade (LFP) ve ~65 kW DC tepe güç
    // olarak biliniyor; daha büyük bataryalı bir sürüm de duyuruldu. BYD
    // Türkiye'nin teknik sayfasından teyit edilip düzeltilmeli.
    make: 'BYD',
    model: 'Atto 2',
    batteryCapacityKwh: 45.1,
    maxChargePowerKw: 65,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'BYD',
    model: 'Atto 3',
    batteryCapacityKwh: 60.5,
    maxChargePowerKw: 88,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'BYD',
    model: 'Dolphin',
    batteryCapacityKwh: 60.4,
    maxChargePowerKw: 88,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'BYD',
    model: 'Seal',
    batteryCapacityKwh: 82.5,
    maxChargePowerKw: 150,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Renault',
    model: 'Zoe',
    batteryCapacityKwh: 52,
    maxChargePowerKw: 50,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Renault',
    model: 'Megane E-Tech',
    batteryCapacityKwh: 60,
    maxChargePowerKw: 130,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Hyundai',
    model: 'Kona Electric',
    batteryCapacityKwh: 65.4,
    maxChargePowerKw: 102,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Hyundai',
    model: 'Ioniq 5',
    batteryCapacityKwh: 77.4,
    maxChargePowerKw: 220,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Hyundai',
    model: 'Ioniq 6',
    batteryCapacityKwh: 77.4,
    maxChargePowerKw: 220,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Kia',
    model: 'EV6',
    batteryCapacityKwh: 77.4,
    maxChargePowerKw: 240,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Kia',
    model: 'Niro EV',
    batteryCapacityKwh: 64.8,
    maxChargePowerKw: 85,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Volkswagen',
    model: 'ID.3',
    batteryCapacityKwh: 58,
    maxChargePowerKw: 120,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Volkswagen',
    model: 'ID.4',
    batteryCapacityKwh: 77,
    maxChargePowerKw: 135,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'MG',
    model: 'MG4 Electric',
    batteryCapacityKwh: 64,
    maxChargePowerKw: 144,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'MG',
    model: 'ZS EV',
    batteryCapacityKwh: 72.6,
    maxChargePowerKw: 92,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Fiat',
    model: '500e',
    batteryCapacityKwh: 42,
    maxChargePowerKw: 85,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Peugeot',
    model: 'e-208',
    batteryCapacityKwh: 51,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Peugeot',
    model: 'e-2008',
    batteryCapacityKwh: 54,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Skoda',
    model: 'Enyaq',
    batteryCapacityKwh: 77,
    maxChargePowerKw: 135,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Volvo',
    model: 'XC40 Recharge',
    batteryCapacityKwh: 78,
    maxChargePowerKw: 150,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Volvo',
    model: 'EX30',
    batteryCapacityKwh: 64,
    maxChargePowerKw: 153,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Mercedes-Benz',
    model: 'EQA',
    batteryCapacityKwh: 66.5,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Mercedes-Benz',
    model: 'EQB',
    batteryCapacityKwh: 66.5,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'BMW',
    model: 'iX1',
    batteryCapacityKwh: 64.7,
    maxChargePowerKw: 130,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'BMW',
    model: 'i4',
    batteryCapacityKwh: 83.9,
    maxChargePowerKw: 205,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Audi',
    model: 'Q4 e-tron',
    batteryCapacityKwh: 76.6,
    maxChargePowerKw: 135,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Nissan',
    model: 'Leaf',
    batteryCapacityKwh: 59,
    maxChargePowerKw: 100,
    // Nissan Leaf, listedeki tek istisna: DC hızlı şarjda CCS2 değil CHAdeMO
    // kullanıyor. Bu yüzden istasyon uyumluluğunu etkileyen gerçek bir fark.
    connectorTypes: ['Type 2', 'CHAdeMO'],
  },
  {
    make: 'Mini',
    model: 'Cooper SE',
    batteryCapacityKwh: 32.6,
    maxChargePowerKw: 50,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Opel',
    model: 'Corsa Electric',
    batteryCapacityKwh: 50,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Opel',
    model: 'Mokka Electric',
    batteryCapacityKwh: 50,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Cupra',
    model: 'Born',
    batteryCapacityKwh: 77,
    maxChargePowerKw: 135,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Jaguar',
    model: 'I-PACE',
    batteryCapacityKwh: 90,
    maxChargePowerKw: 100,
    connectorTypes: AC_DC_STANDART,
  },
  {
    make: 'Porsche',
    model: 'Taycan',
    batteryCapacityKwh: 93.4,
    maxChargePowerKw: 270,
    connectorTypes: AC_DC_STANDART,
  },
] as const;

/** Marka adları, katalogdaki sırayla, tekrarsız — seçici bu sırayı gösteriyor. */
export const VEHICLE_MAKES: readonly string[] = [...new Set(VEHICLE_CATALOG.map((v) => v.make))];

/** Bir markanın modelleri, katalogdaki sırayla. */
export function modelsForMake(make: string): VehicleModel[] {
  return VEHICLE_CATALOG.filter((v) => v.make === make);
}
