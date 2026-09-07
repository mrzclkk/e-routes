import { useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { searchProvince } from '@/services/regionSearch';
import { TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

/** Bir il seçimi. Boş `districts` = ilin tamamı. */
export type ProvinceSelection = { province: string; districts: string[] } | null;

const NO_STATIONS: Station[] = [];

/**
 * Seçilen ilin istasyonları.
 *
 * `useRouteStations`ın izlediği desen: sonuç, ait olduğu ilin adıyla birlikte
 * saklanıyor, il değişince eskisi yanıp sönmesin diye okurken kimlik
 * karşılaştırılıyor. `loading` de aynı sebeple ayrı bir state değil — son
 * deneme hangi il için SONUÇLANDI (başarı ya da hata) diye ayrı tutulan
 * `sonuclananIl` ile türetiliyor. Yalnızca `snapshot`a bakılsaydı, istek
 * başarısız olunca `loading` sonsuza kadar `true` kalırdı (Faz 10 gözden
 * geçirmesinde üç hook'ta bağımsız bulunan hatanın aynısı).
 */
export function useProvinceStations(selection: ProvinceSelection): {
  stations: Station[];
  loading: boolean;
  error: string | null;
} {
  const provinceName = selection?.province ?? null;
  const [snapshot, setSnapshot] = useState<{ provinceName: string; list: Station[] } | null>(null);
  const [fault, setFault] = useState<{ provinceName: string; message: string } | null>(null);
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
          setFault(null);
        }
      } catch (hata) {
        if (canli && kusak === kusakRef.current) {
          setFault({ provinceName, message: toUserMessage(hata) });
          setSnapshot({ provinceName, list: [] });
        }
      } finally {
        if (canli && kusak === kusakRef.current) setSonuclananIl(provinceName);
      }
    })();

    return () => {
      canli = false;
    };
  }, [provinceName]);

  return {
    stations: snapshot?.provinceName === provinceName ? snapshot.list : NO_STATIONS,
    loading:
      provinceName !== null &&
      TURKEY_PROVINCES.some((p) => p.name === provinceName) &&
      sonuclananIl !== provinceName,
    error: fault?.provinceName === provinceName ? fault.message : null,
  };
}
