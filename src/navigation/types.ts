import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Route, Station } from '@/types';
import type { PlaceResult } from '@/services';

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

/**
 * @deprecated V2'de sekme çubuğu yok (kayıtlı değil). Yalnız v1 ekran dosyaları
 * (MapScreen, RouteScreen, StationsScreen) B10'da silinene kadar derlensin
 * diye duruyor — yeni kodda KULLANMA.
 */
export type TabParamList = {
  /**
   * İstasyonlar listesinden "Haritada göster" ile gelindiğinde odaklanılacak
   * istasyon. `MapScreen` bunu görünce haritayı oraya götürüp kartını açıyor
   * -- kullanıcı listedeki istasyonu haritada elle aramak zorunda kalmıyor.
   */
  Map: { focusStation?: Station } | undefined;
  Stations: undefined;
  /**
   * Harita ekranındaki istasyon aramasından "rota oluştur" ile gelindiğinde
   * varış noktası burada taşınıyor. `RouteScreen` bunu görünce arama
   * kutusunu doldurup rotayı kendisi hesaplıyor — kullanıcı Rota sekmesine
   * geçtiğinde ikinci kez arama yapmak zorunda kalmıyor.
   */
  Route: { destination?: PlaceResult } | undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  /** Oturum açılmamışken gösterilen ekranlar. */
  Login: undefined;
  Register: undefined;

  /** Oturum açıldıktan sonraki ekranlar. */
  /** @deprecated V2'de kayıtlı değil — bkz. `TabParamList`. Yeni kodda `Home`. */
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
  /** Araç ekleme/düzenleme. `vehicleId` varsa düzenleme, yoksa ekleme. */
  VehicleForm: { vehicleId?: string };
  /** Hesap ayarları (ad, şifre değiştir). Yalnız oturum açmış kullanıcı. */
  Settings: undefined;
  /** Sessiz canlı rehber (Spec 2B). Seçili rota parametre olarak taşınır. */
  Navigation: { route: Route };

  /** V2 tek ana ekran: harita + MapSheet. (B2'de `Tabs`'ın yerini alır.) */
  Home: undefined;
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
