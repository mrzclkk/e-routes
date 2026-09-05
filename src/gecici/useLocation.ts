import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';

/**
 * ══════════════════════════════════════════════════════════════════════════
 *  GEÇİCİ — Faz 3 konum sözleşmesi. Bu dosya silinecek.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Görev bölüşümünde konum izni akışı ve `useLocation` hook'u Mirza'da. Harita
 * ekranının beklemeden yazılabilmesi için beklenen şekil burada tanımlandı ve
 * içi geçici olarak dolduruldu.
 *
 * MİRZA İÇİN: aynı imzayla `src/hooks/useLocation.ts` yaz, ekrandaki
 * `@/gecici/useLocation` import'unu `@/hooks` yap, bu dosyayı sil.
 * İmzayı değiştirmek istersen haber ver — harita ekranı buna göre yazıldı.
 */

export type Coords = { latitude: number; longitude: number };

export type LocationStatus =
  /** İzin durumu henüz sorulmadı / cevap bekleniyor. */
  | 'checking'
  /** İzin var, konum akıyor. */
  | 'granted'
  /** Kullanıcı reddetti. Ayarlardan açması gerekiyor. */
  | 'denied';

export type UseLocation = {
  status: LocationStatus;
  /** Son bilinen konum. İzin verilse bile ilk sabit gelene kadar null. */
  coords: Coords | null;
  /** Gösterilebilir Türkçe hata (konum servisi kapalı, sinyal yok vb.). */
  error: string | null;
  /** İzni (yeniden) iste. Reddedilmiş durumdan çıkmak için ekran çağırıyor. */
  request: () => Promise<void>;
};

export function useLocation(): UseLocation {
  const [status, setStatus] = useState<LocationStatus>('checking');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [error, setError] = useState<string | null>(null);
  const aboneRef = useRef<Location.LocationSubscription | null>(null);

  /**
   * Konumu dinlemeye başla.
   *
   * `watchPositionAsync` tek seferlik okuma değil, abonelik: cihaz hareket
   * ettikçe geri çağrı tetikleniyor. `distanceInterval` ile "10 metreden az
   * hareket ettiyse haber verme" diyoruz — yoksa GPS'in doğal gürültüsü
   * yüzünden kullanıcı dururken bile sürekli güncelleme gelir.
   * (Faz 9'da bu eşik ve debounce mantığı Mirza tarafından ele alınacak.)
   */
  const dinlemeyeBasla = useCallback(async () => {
    aboneRef.current?.remove();
    aboneRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 10 },
      (konum) => {
        setCoords({
          latitude: konum.coords.latitude,
          longitude: konum.coords.longitude,
        });
      },
    );
  }, []);

  const request = useCallback(async () => {
    setError(null);
    try {
      const { status: izin } = await Location.requestForegroundPermissionsAsync();
      if (izin !== 'granted') {
        setStatus('denied');
        return;
      }
      setStatus('granted');
      await dinlemeyeBasla();
    } catch {
      setStatus('denied');
      setError('Konum alınamadı. Cihazının konum servisi açık mı?');
    }
  }, [dinlemeyeBasla]);

  /**
   * İzin daha önce verilmiş mi diye bak; verilmişse dinlemeye başla.
   * İzin İSTEMEZ -- sadece mevcut durumu okur.
   */
  const izniKontrolEt = useCallback(async () => {
    const { status: izin } = await Location.getForegroundPermissionsAsync();
    if (izin === 'granted') {
      setStatus('granted');
      await dinlemeyeBasla();
    } else {
      setStatus('denied');
    }
  }, [dinlemeyeBasla]);

  useEffect(() => {
    let iptal = false;

    // Açılışta izni İSTEMİYORUZ, sadece daha önce verilmiş mi diye bakıyoruz.
    // Uygulama açılır açılmaz izin penceresi çıkarmak, kullanıcı neden
    // sorulduğunu anlamadan reddetmesine yol açıyor -- ve iOS aynı pencereyi
    // bir daha göstermiyor.
    void (async () => {
      if (iptal) return;
      await izniKontrolEt();
    })();

    // Kullanıcı Ayarlar'a gidip izni oradan açabilir. Geri döndüğünde durumu
    // yeniden okumazsak ekran "izin gerekli" de takılı kalır ve "Ayarları aç"
    // butonu çıkmaz sokağa dönüşür.
    const abone = AppState.addEventListener('change', (durum) => {
      if (durum === 'active' && !iptal) void izniKontrolEt();
    });

    return () => {
      iptal = true;
      abone.remove();
      aboneRef.current?.remove();
      aboneRef.current = null;
    };
  }, [izniKontrolEt]);

  return { status, coords, error, request };
}
