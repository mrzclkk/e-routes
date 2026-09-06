import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Station } from '@/types';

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
