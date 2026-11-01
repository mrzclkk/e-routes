import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getCurrentCoords,
  getLastKnownCoords,
  getPermission,
  getQuickCoords,
  locationErrorMessage,
  requestPermission,
  servicesEnabled,
  servicesOffMessage,
  watchCoords,
} from '@/services/location';
import type { Coords, LocationPermission } from '@/types';

/**
 * Canlı cihaz konumu ve izin akışı.
 *
 * Ekran Firebase'i nasıl görmüyorsa `expo-location`ı da görmüyor; her şey
 * buradan geçiyor.
 *
 * Akışın sırası bilinçli: uygulama açılır açılmaz izin İSTEMİYORUZ, yalnızca
 * daha önce verilmiş mi diye bakıyoruz. Hemen sormak, kullanıcının neden
 * sorulduğunu anlamadan reddetmesine yol açıyor — ve iOS aynı pencereyi bir
 * daha açmıyor, yani tek bir aceleci "İzin Verme" kalıcı oluyor. Önce ekran
 * nedenini anlatıyor, sonra kullanıcı butona basıyor, sonra soruyoruz.
 */
export type LocationStatus =
  /** İzin durumu henüz okunmadı. */
  | 'checking'
  /** İzin var, konum akıyor. */
  | 'granted'
  /** Konum alınamıyor: izin yok ya da cihazın konum servisi kapalı. */
  | 'denied';

export interface UseLocationResult {
  status: LocationStatus;
  /** Son bilinen konum. İzin verilse bile ilk sabit gelene kadar `null`. */
  coords: Coords | null;
  /**
   * `coords` gerçek bir GPS okumasından mı geliyor?
   *
   * İlk değer genelde `false`'tur: hız için cihazın ÖNBELLEĞİNDEKİ son konum
   * kullanılıyor (aşağıya bak), o konum GÜNCEL olmayabilir — kullanıcı son
   * açılıştan beri yer değiştirmiş olabilir. Kamerayı bu değere kilitleyen
   * bir ekran (`MapScreen`'deki "ilk konumda bir kez odaklan" gibi) `live`
   * `true` olana kadar beklemeli, yoksa harita gerçek konum yerine bayat
   * önbellekte takılı kalır.
   */
  live: boolean;
  /** Gidiş yönü, derece (0 = kuzey). Cihaz vermiyorsa `null` (Spec 2B). */
  heading: number | null;
  /** Yer hızı, m/s. Cihaz vermiyorsa `null` (Spec 2B). */
  speed: number | null;
  /** Gösterilebilir Türkçe hata; yoksa `null`. */
  error: string | null;
  /**
   * Sistem izin penceresi bir daha açılabilir mi?
   *
   * `false` ise `request()` çağırmanın hiçbir etkisi olmaz — ekran "İzin ver"
   * yerine "Ayarları aç" göstermeli.
   */
  canAskAgain: boolean;
  /**
   * Konum hassas mı, yaklaşık mı (Android "Tam konumu kullan" kapalı, iOS
   * "Tam Konum" kapalı)? Yaklaşıkta konum yine akıyor ama ~1–3 km kayık; ekran bunu
   * belli eder ve sürüşten önce hassas konum ister. İzin durumu okunana kadar
   * `true` — açılışta uyarı yanıp sönmesin.
   */
  precise: boolean;
  /** İzni iste. Ekrandaki "Konum iznini ver" butonu bunu çağırıyor. */
  request: () => Promise<void>;
  /**
   * İzni yeniden ister; sonunda konum hassas mı döner.
   *
   * Android 12+'da yaklaşık izin varken bu istek sistemin "hassasa yükselt"
   * penceresini açıyor. Pencere iki kez reddedilince sistem bir daha açmıyor
   * (ve `canAskAgain` yine `true` — önceden bilinemiyor); iOS'ta uygulama
   * içinden yükseltme yok. İkisinde de `false` döner → çağıran Ayarlar'a
   * yönlendirir. Başka bir istek sürerken `false` döner, pencere açmaz.
   */
  requestPrecise: () => Promise<boolean>;
  /**
   * Taze, tek seferlik okuma. Dinleyici zaten güncelliyor; bu elle tazeleme.
   * Sonucu da döndürür (`null` = başarısız) — "canlı konuma dön" gibi bir
   * dokunuşun SONUCA hemen ihtiyacı varsa `state.coords` güncellenmesini
   * beklemeden kullanabilir.
   */
  refresh: () => Promise<Coords | null>;
}

interface State {
  status: LocationStatus;
  coords: Coords | null;
  live: boolean;
  heading: number | null;
  speed: number | null;
  error: string | null;
  canAskAgain: boolean;
  precise: boolean;
}

const INITIAL: State = {
  status: 'checking',
  coords: null,
  live: false,
  heading: null,
  speed: null,
  error: null,
  canAskAgain: true,
  precise: true,
};

export function useLocation(): UseLocationResult {
  const [state, setState] = useState<State>(INITIAL);

  // Bileşen ekrandan kalktıktan sonra gelen geç cevapların durumu
  // güncellemesini engelliyor. Konum çağrıları saniyeler sürebiliyor, bu
  // aralıkta kullanıcı sekme değiştirmiş olabilir.
  const canlıRef = useRef(true);
  const durdurRef = useRef<(() => void) | null>(null);

  /**
   * Abonelik kuşağı. `watchCoords` bir söz döndürüyor ve çözülmesi zaman
   * alıyor; bu arada ikinci bir `dinlemeyeBasla()` çağrısı gelebiliyor
   * (uygulama öne geldiğinde `AppState` bunu tetikliyor). Sayaç olmadan
   * ikinci çağrı `durdurRef`i henüz boşken görüp bir şey kapatmıyor, sonra
   * iki abonelik de kuruluyor ve birincisi ortada kalıyor — yani GPS iki kat
   * çalışıyor. Her çağrı kendi kuşak numarasını alıyor; çözüldüğünde numara
   * eskimişse aboneliği hemen kapatıyor.
   */
  const kusakRef = useRef(0);
  const evaluationRef = useRef(0);
  const izinIstegiRef = useRef(false);

  const dinlemeyiDurdur = useCallback(() => {
    kusakRef.current += 1;
    durdurRef.current?.();
    durdurRef.current = null;
  }, []);

  const dinlemeyeBasla = useCallback(async () => {
    dinlemeyiDurdur();
    const kusak = ++kusakRef.current;

    // Önce cihazın önbelleğindeki son konum: anında geliyor ve haritayı
    // doğru yere alıyor. Gerçek sabit birkaç saniye sürebiliyor, o süre
    // boyunca harita Türkiye genelinde durmasın diye.
    //
    // Bu değer BAYAT olabilir — kullanıcı son açılıştan beri yer
    // değiştirmiş olabilir. `live: false` ile işaretliyoruz ki kamerayı
    // ilk konuma kilitleyen bir ekran bunu geçici bir tahmin olarak
    // görsün, gerçek GPS okuması gelince (aşağıda `live: true`) yeniden
    // odaklansın.
    const sonBilinen = await getLastKnownCoords().catch(() => null);
    if (!canlıRef.current || kusak !== kusakRef.current) return;
    if (canlıRef.current && kusak === kusakRef.current && sonBilinen) {
      setState((önceki) => (önceki.coords ? önceki : { ...önceki, coords: sonBilinen }));
    }

    // Son bilinen konum YOKSA (yeni kurulum, ilk açılış) GPS'in soğuk sabiti iç mekânda
    // dakikalar sürebiliyor; o sürece "Yakındaki İstasyonlar" boş kalıyor, uygulamadan çıkıp
    // girince (arada bir sabit önbelleğe düşmüş olunca) görünüyordu. Bu yüzden GPS'e bağlı
    // olmayan kaba/hızlı bir okuma da isteniyor. Beklenmiyor: izleme hemen kurulsun diye.
    // `live` yine false: bu da önizleme sayılır, gerçek GPS sabiti gelince harita bir kez
    // daha odaklanır; o gelmişse (`önceki.coords`) üstüne yazmıyoruz.
    if (!sonBilinen) {
      void getQuickCoords()
        .then((fix) => {
          if (!canlıRef.current || kusak !== kusakRef.current) return;
          const kaba = { latitude: fix.latitude, longitude: fix.longitude };
          setState((önceki) => (önceki.coords ? önceki : { ...önceki, coords: kaba }));
        })
        .catch(() => undefined);
    }

    const durdur = await watchCoords(
      (fix) => {
        if (canlıRef.current && kusak === kusakRef.current) {
          setState((önceki) => ({
            ...önceki,
            coords: { latitude: fix.latitude, longitude: fix.longitude },
            heading: fix.heading ?? önceki.heading,
            speed: fix.speed ?? önceki.speed,
            live: true,
            error: null,
          }));
        }
      },
      (hata) => {
        if (canlıRef.current && kusak === kusakRef.current) {
          setState((önceki) => ({ ...önceki, error: locationErrorMessage(hata) }));
        }
      },
    );

    // Abonelik kurulurken bileşen kalkmış ya da daha yeni bir çağrı başlamış
    // olabilir; ikisinde de bu aboneliği hemen kapatıyoruz, yoksa GPS arkada
    // çalışmaya devam eder.
    if (!canlıRef.current || kusak !== kusakRef.current) {
      durdur();
      return;
    }
    durdurRef.current = durdur;
  }, [dinlemeyiDurdur]);

  /**
   * İzin ve konum servisi durumunu değerlendirip duruma yansıtır.
   *
   * `sor` true ise sistem penceresi açılır; false ise yalnızca mevcut durum
   * okunur. Aynı fonksiyonun iki modu olmasının sebebi, iki yolun da tam
   * olarak aynı sonrasını çalıştırması gerekmesi.
   *
   * Sistemin verdiği izni döndürür (okunamadıysa `null`) — daha yeni bir
   * değerlendirme bu cevabı ekrana yansıtmasa bile cevap sistemin güncel
   * kararı; `requestPrecise` sonucu buradan okuyor.
   */
  const degerlendir = useCallback(
    async (sor: boolean): Promise<LocationPermission | null> => {
      const evaluation = ++evaluationRef.current;
      let izin: LocationPermission | null = null;
      try {
        izin = sor ? await requestPermission() : await getPermission();
        if (!canlıRef.current || evaluation !== evaluationRef.current) return izin;

        if (!izin.granted) {
          dinlemeyiDurdur();
          if (canlıRef.current) {
            setState({
              status: 'denied',
              coords: null,
              live: false,
              heading: null,
              speed: null,
              error: null,
              canAskAgain: izin.canAskAgain,
              precise: false,
            });
          }
          return izin;
        }

        // İzin ayrı, cihazın konum servisi ayrı: izin verilmiş olsa bile
        // servis kapalıysa hiçbir sabit gelmez ve ekran sonsuza kadar bekler.
        const enabled = await servicesEnabled();
        if (!canlıRef.current || evaluation !== evaluationRef.current) return izin;
        if (!enabled) {
          dinlemeyiDurdur();
          if (canlıRef.current) {
            setState({
              status: 'denied',
              coords: null,
              live: false,
              heading: null,
              speed: null,
              error: servicesOffMessage(),
              // İzin zaten var; tekrar sormak bu durumu düzeltmez.
              canAskAgain: false,
              precise: izin.precise,
            });
          }
          return izin;
        }

        if (!canlıRef.current) return izin;
        const { precise } = izin;
        setState((önceki) => ({
          ...önceki,
          status: 'granted',
          error: null,
          canAskAgain: true,
          precise,
        }));
        await dinlemeyeBasla();
        return izin;
      } catch (hata) {
        if (canlıRef.current && evaluation === evaluationRef.current) {
          setState((önceki) => ({
            ...önceki,
            status: önceki.status === 'checking' ? 'denied' : önceki.status,
            error: locationErrorMessage(hata),
          }));
        }
        return izin;
      }
    },
    [dinlemeyeBasla, dinlemeyiDurdur],
  );

  useEffect(() => {
    canlıRef.current = true;

    // Effect gövdesinde senkron `setState` yok: ilk okuma asenkron başlıyor,
    // durum ancak cevap gelince değişiyor.
    void degerlendir(false);

    // Kullanıcı Ayarlar'a gidip izni ya da konum servisini açabilir. Geri
    // döndüğünde yeniden okumazsak ekran "izin gerekli"de takılı kalır.
    const abone = AppState.addEventListener('change', (durum) => {
      // iOS izin penceresi kapanırken de `active` gönderiyor. O sırada pasif
      // kontrol başlatılırsa devam eden kullanıcı isteğini eski izin cevabıyla
      // geçersiz kılabiliyor; ilk dokunuş boşa gitmiş gibi görünüyor.
      if (durum === 'active' && !izinIstegiRef.current) void degerlendir(false);
    });

    return () => {
      canlıRef.current = false;
      evaluationRef.current += 1;
      kusakRef.current += 1;
      abone.remove();
      durdurRef.current?.();
      durdurRef.current = null;
    };
  }, [degerlendir]);

  /** Sistem penceresini açan istek; sürerken ikinci çağrı `null` döner. */
  const izinIste = useCallback(async (): Promise<LocationPermission | null> => {
    if (izinIstegiRef.current) return null;
    izinIstegiRef.current = true;
    try {
      return await degerlendir(true);
    } finally {
      izinIstegiRef.current = false;
    }
  }, [degerlendir]);

  const request = useCallback(async () => {
    await izinIste();
  }, [izinIste]);

  // `precise` izin yokken zaten `false` (bkz. `toPermission`).
  const requestPrecise = useCallback(async () => (await izinIste())?.precise ?? false, [izinIste]);

  /**
   * Tek seferlik taze okuma. Sonucu DÖNDÜRÜYOR (`Coords | null`) — "canlı
   * konuma dön" butonları `coords` henüz `null`ken (ilk GPS sabiti gelmeden
   * önce, uygulama yeni açılmışken birkaç saniye sürebiliyor) bunu senkron
   * bir alternatif olarak çağırıp SONUCUYLA doğrudan kamerayı taşıyabilsin —
   * `state.coords` güncellenmesini bekleyip ayrı bir effect'le yakalamaya
   * gerek kalmıyor (kullanıcı geri bildirimi: "ilk tıkladığında çalışmıyor",
   * 2026-09-10).
   *
   * Aboneliği yeniden kurmuyoruz — o, GPS'i baştan başlatmak demek olurdu.
   * İzin yoksa çağrı zaten hata veriyor ve mesajı kullanıcıya gösteriyoruz,
   * bu yüzden ayrıca durum kontrolü yapmaya gerek yok (kontrol koysaydık
   * `refresh` her durum değişiminde yeniden üretilirdi).
   */
  const refresh = useCallback(async () => {
    const generation = kusakRef.current;
    try {
      // Tek seferlik ama YİNE DE gerçek bir GPS okuması — önbellek değil.
      const fix = await getCurrentCoords();
      const yeniKonum = { latitude: fix.latitude, longitude: fix.longitude };
      if (canlıRef.current && generation === kusakRef.current) {
        setState((önceki) => ({
          ...önceki,
          coords: yeniKonum,
          heading: fix.heading ?? önceki.heading,
          speed: fix.speed ?? önceki.speed,
          live: true,
          error: null,
        }));
      }
      return yeniKonum;
    } catch (hata) {
      if (canlıRef.current && generation === kusakRef.current) {
        setState((önceki) => ({ ...önceki, error: locationErrorMessage(hata) }));
      }
      return null;
    }
  }, []);

  return {
    status: state.status,
    coords: state.coords,
    live: state.live,
    heading: state.heading,
    speed: state.speed,
    error: state.error,
    canAskAgain: state.canAskAgain,
    precise: state.precise,
    request,
    requestPrecise,
    refresh,
  };
}
