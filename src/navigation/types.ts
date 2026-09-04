import type { NavigatorScreenParams } from '@react-navigation/native';

/**
 * Navigasyonun tip sözleşmesi.
 *
 * Her ekranın adı ve aldığı parametreler burada tanımlı. Böylece
 * `navigation.navigate('StationDetail', { stationId })` yazarken TypeScript
 * ekran adını ve parametrelerin şeklini denetliyor — yanlış ad veya eksik
 * parametre derlemede yakalanıyor.
 *
 * NOT: Bunlar navigasyon tipleri, veri tipleri değil. `Station`, `Vehicle`
 * gibi alan tipleri `src/types/` altında ve onları Mirza tanımlıyor.
 * Buradaki `stationId: string` geçici — Faz 4'te gerçek tip gelince
 * ona bağlanacak.
 */

export type TabParamList = {
  Map: undefined;
  Stations: undefined;
  Route: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  /** Oturum açılmamışken gösterilen ekranlar. */
  Login: undefined;
  Register: undefined;

  /** Oturum açıldıktan sonraki ekranlar. */
  Tabs: NavigatorScreenParams<TabParamList>;
  /** İstasyon detayı — Faz 6'da dolacak. */
  StationDetail: { stationId: string };
  /** Alternatif rotalardan seçim — Faz 7'de dolacak. */
  RouteSelect: undefined;
  /** Araç ekleme/düzenleme. `vehicleId` varsa düzenleme, yoksa ekleme. */
  VehicleForm: { vehicleId?: string };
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
