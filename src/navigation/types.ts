import type { Coords, Route, Station } from '@/types';

/**
 * Navigasyonun tip sözleşmesi.
 *
 * Her ekranın adı ve aldığı parametreler burada tanımlı. Böylece
 * `navigation.navigate('StationDetail', { stationId })` yazarken TypeScript
 * ekran adını ve parametrelerin şeklini denetliyor — yanlış ad veya eksik
 * parametre derlemede yakalanıyor.
 *
 * NOT: Bunlar navigasyon tipleri, veri tipleri değil. `Station`, `Vehicle`
 * gibi alan tipleri `src/types/` altında ve onları Mirza tanımlıyor; burada
 * yalnızca kullanılıyorlar.
 *
 * V2: sekme çubuğu yok (spec K4) — `TabParamList`/`Tabs` B10'da kaldırıldı.
 * `Home` tek ana ekran; v1'in dört sekmesinin işlevi onun panellerinde.
 */
export type NavWaypoint = { id: string; coords: Coords };

export type RootStackParamList = {
  /** Oturum açılmamışken gösterilen ekranlar. */
  Login: undefined;
  Register: undefined;

  /** V2 tek ana ekran: harita + MapSheet. */
  Home: undefined;
  /**
   * İstasyon detayı.
   *
   * Kimlik değil, istasyonun KENDİSİ taşınıyor. Detaya gidilen her yerde
   * (harita pini, liste kartı) nesne zaten elde; kimlik geçirip ekranda
   * yeniden çekmek hem gereksiz bir sağlayıcı isteği hem de bir yükleme
   * durumu demekti. `Station` düz veri, yani navigasyon parametresi olarak
   * taşınabilir.
   */
  StationDetail: { station: Station };
  /** Araç ekleme/düzenleme. `vehicleId` varsa düzenleme, yoksa ekleme. */
  VehicleForm: { vehicleId?: string };
  /** Hesap ayarları (ad, şifre değiştir). Yalnız oturum açmış kullanıcı. */
  Settings: undefined;
  /**
   * Sessiz canlı rehber (Spec 2B). Seçili rota parametre olarak taşınır.
   * `waypoints`: planlayıcıda eklenen ara duraklar — rota geometrisi onları
   * zaten içeriyor ama yeniden hesaplama bilmezse düşürüyordu. Kimlikler
   * (istasyonsa istasyon kimliği) çekmecede "eklendi" işareti ve varışı
   * rota-üstü listeden ayıklamak için.
   */
  Navigation: {
    route: Route;
    waypoints?: NavWaypoint[];
    destinationId?: string;
    /**
     * Rota kullanıcının kendi konumundan mı başlıyor? Verilmezse `true` (eski
     * çağıranlar). `false`: kullanıcı rotaya oturana kadar "Rotaya git",
     * yeniden hesap yok (`useNavGuide`).
     */
    konumdan?: boolean;
  };

  /** V2 formSheet'leri (native iOS sayfası). */
  Account: undefined;
  Vehicles: undefined;
  Preferences: undefined;
  MapModes: undefined;
  StationFilters: undefined;
  RateStation: { station: Station };
};

declare global {
  namespace ReactNavigation {
    // Bu bildirim sayesinde useNavigation() her yerde tipli çalışıyor,
    // her dosyada tekrar tip parametresi vermeye gerek kalmıyor.
    // Gövdesi boş olmalı: React Navigation'ın kendi RootParamList'ini
    // bizimkiyle birleştirmesinin (declaration merging) yolu bu.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
