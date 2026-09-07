/**
 * ══════════════════════════════════════════════════════════════════════════
 *  GEÇİCİ — İl/ilçe bazlı bölge araması sözleşmesi. Bu dosya silinecek.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * SORUN: `searchStations(center, radiusMeters)` `MAX_SEARCH_RADIUS_M` (25 km)
 * üstünde boş liste dönüyor — bilinçli bir sınır, TomTom'un 100 sonuç tavanı
 * ve kotayı korumak için (bkz. src/services/chargingStations.ts). Ama bir il
 * genelde 25 km'den çok daha geniş (bazıları 200+ km). Yani "kullanıcı
 * Türkiye'nin herhangi bir ilini seçebilsin" isteği, bugünkü yarıçap tabanlı
 * aramayla KARŞILANAMIYOR — bu bir arayüz eksikliği değil, servis katmanının
 * yeni bir yeteneğe ihtiyacı olduğu anlamına geliyor.
 *
 * BU DOSYANIN YAPTIĞI (geçici çözüm): il merkezinden büyük bir yarıçapla
 * `MAX_SEARCH_RADIUS_M` sınırını ATLAYARAK arıyor, sonra ilçeye göre süzüyor.
 * Faz 8'in rota koridoru gibi ızgaraya bölmüyor — o yüzden büyük illerde
 * (100+ km) kapsama eksik kalabilir ve tek istekte TomTom'un 100 sonuç
 * tavanına daha kolay çarpar. Kotayı da `chargingStations.ts`'in bütçe
 * sayacından bağımsız, kendi başına harcıyor.
 *
 * MİRZA İÇİN — üç seçenek var, hangisi seçilirse `kararlar.md`'ye yazılsın:
 *
 *   A) `searchStations`e bölge modu ekle: il merkezini ızgaraya böl (Faz 8'in
 *      `searchQuadrants`ı gibi, ama il boyutuna göre uyarlamalı — Rize ile
 *      Konya aynı ızgarayla taranamaz).
 *   B) TomTom'un kendi idari bölge sınırı sorgusunu kullan (varsa) — nokta +
 *      yarıçap yerine il/ilçe adını doğrudan sorguya vermek.
 *   C) İl bazlı bir önbellek/toplu-indirme: büyük illeri arka planda bir kez
 *      tarayıp sonucu önbellekte tut, kullanıcı seçtiğinde anında göster.
 *
 * Üçünün de kota etkisi farklı; kararı ve bütçe hesabını Mirza yapmalı.
 */

import { useEffect, useRef, useState } from 'react';
import { MAX_SEARCH_RADIUS_M, searchStations } from '@/services';
import { toUserMessage } from '@/services/errors';
import type { Station } from '@/types';
import { TURKEY_PROVINCES, type Province } from '@/data/turkeyProvinces';

/** Bir il seçimi. Boş `districts` = ilin tamamı. */
export type ProvinceSelection = { province: string; districts: string[] } | null;

/**
 * Bir ilin merkezinden, izin verilen en geniş yarıçapla (25 km) arar.
 *
 * `MAX_SEARCH_RADIUS_M`'nin üstüne çıkamıyoruz: `searchStations` o sınırın
 * üstünde boş dizi döndürüyor (bilinçli bir servis kararı). Yani il merkezine
 * yakın kısmı görüyoruz, ilin tamamını değil. Küçük iller (ör. Bilecik) için
 * makul, büyük iller (ör. Konya, Antalya) için eksik. Mirza'nın gerçek
 * çözümü (yukarıdaki A/B/C) bunu değiştirecek.
 */
export function searchProvince(province: Province): Promise<Station[]> {
  return searchStations(province.coords, MAX_SEARCH_RADIUS_M);
}

/**
 * Seçilen ilin istasyonları. `useRouteStations`ın izlediği desen: sonuç, ait
 * olduğu ilin adıyla birlikte saklanıyor, il değişince eskisi yanıp
 * sönmesin diye okurken kimlik karşılaştırılıyor. `loading` de aynı sebeple
 * ayrı bir state değil — anlık görüntünün kimliği güncel seçimle eşleşmiyorsa
 * hâlâ yükleniyor demektir. Effect gövdesinde senkron `setState` çağırmamak
 * için de bu yeterli (React'in "effect'te senkron setState" uyarısı).
 */
export function useProvinceStations(selection: ProvinceSelection): {
  stations: Station[];
  loading: boolean;
  error: string | null;
} {
  const provinceName = selection?.province ?? null;
  const [snapshot, setSnapshot] = useState<{ provinceName: string; list: Station[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  /**
   * Son deneme hangi il için SONUÇLANDI (başarı ya da hata) — `snapshot`tan
   * ayrı tutuluyor, çünkü istek başarısız olursa `snapshot` hiç güncellenmez.
   * O zaman yalnızca `snapshot`a bakarsak `loading` hata sonrasında da sonsuza
   * kadar `true` kalır ve ekran hata mesajını hiç göstermeden dönmeye devam
   * eden bir yükleniyor göstergesinde takılı kalır.
   */
  const [sonuclananIl, setSonuclananIl] = useState<string | null>(null);
  const kusakRef = useRef(0);

  useEffect(() => {
    if (!provinceName) return;
    const province = TURKEY_PROVINCES.find((p) => p.name === provinceName);
    if (!province) return;

    let canli = true;
    const kusak = ++kusakRef.current;
    void (async () => {
      try {
        const bulunan = await searchProvince(province);
        if (canli && kusak === kusakRef.current) {
          setSnapshot({ provinceName, list: bulunan });
          setError(null);
        }
      } catch (hata) {
        if (canli && kusak === kusakRef.current) {
          // Mirza'nın Faz 10'da merkezîleştirdiği çevirmen: her hook artık
          // aynı Türkçe cümleleri kullanıyor (ağ hatası, konum, Firebase...).
          // Kendi ad-hoc çevirimi kaldırdım ki bu ekran da tutarlı olsun.
          setError(toUserMessage(hata));
        }
      } finally {
        if (canli && kusak === kusakRef.current) setSonuclananIl(provinceName);
      }
    })();

    return () => {
      canli = false;
    };
  }, [provinceName]);

  const NO_STATIONS: Station[] = [];
  return {
    stations: snapshot?.provinceName === provinceName ? snapshot.list : NO_STATIONS,
    loading: provinceName !== null && sonuclananIl !== provinceName,
    error,
  };
}
