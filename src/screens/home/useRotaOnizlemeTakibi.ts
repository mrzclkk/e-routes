import { useCallback, useEffect, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useHome } from '@/screens/home/HomeContext';
import {
  BOS_TAKIP_DURUMU,
  rotaTakibiAdimi,
  type RotaTakipDurumu,
} from '@/screens/home/rotaOnizlemeTakibi';
import type { Route } from '@/types';

/**
 * Rota önizlemesinde (Yol Tarifi paneli) kullanıcı ilerlemeye başlayınca
 * kamerayı canlı konuma bağlar — konum tuşuna basılmış gibi (`follow` modu +
 * yakınlaşarak odaklanma). Karar `rotaTakibiAdimi`'nda (saf, testli); burası
 * yalnız konumu ve ana ekranın önde olup olmadığını ona besleyen kabuk.
 *
 * `rota`: seçili rota (`planner.selected`). `konumdan`: rota "Konumunuz"dan
 * mı başlıyor (`planner.origin === null`).
 *
 * Dönen `kaydirildi`: kullanıcı haritayı elle kaydırdı — bu rota için bir daha
 * kendiliğinden takip açılmaz.
 */
export function useRotaOnizlemeTakibi(rota: Route | null, konumdan: boolean) {
  const { location, trackingMode, setTrackingMode, focusCoords } = useHome();
  const odakta = useIsFocused();
  const durumRef = useRef<RotaTakipDurumu>(BOS_TAKIP_DURUMU);

  // Yalnız GERÇEK GPS okuması: önbellekteki bayat konum, ilk canlı okumayla
  // "hareket" gibi görünüp takibi yersiz açardı (`UseLocationResult.live`).
  const lat = location.live ? location.coords?.latitude : undefined;
  const lon = location.live ? location.coords?.longitude : undefined;

  useEffect(() => {
    const konum = lat === undefined || lon === undefined ? null : { latitude: lat, longitude: lon };
    const { durum, ac } = rotaTakibiAdimi(durumRef.current, {
      rota,
      konumdan,
      odakta,
      mod: trackingMode,
      konum,
    });
    durumRef.current = durum;
    if (!ac || !konum) return undefined;
    // `setTimeout`: effect gövdesinde senkron setState yok (React Compiler kuralı).
    // Zamanlayıcı temizlenmiyor: `durum.bitti` zaten kapandı, temizlenirse (bir
    // sonraki okuma effect'i yeniden çalıştırırsa) karar bir daha verilmez.
    setTimeout(() => {
      setTrackingMode('follow');
      focusCoords(konum);
    }, 0);
    return undefined;
  }, [rota, konumdan, odakta, trackingMode, lat, lon, setTrackingMode, focusCoords]);

  const kaydirildi = useCallback(() => {
    durumRef.current = { ...durumRef.current, bitti: true };
  }, []);

  return { kaydirildi };
}
