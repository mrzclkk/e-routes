import { useEffect, useMemo, useState } from 'react';
import { fetchVehicleCatalog } from '@/services/vehicleCatalog';
import { VEHICLE_CATALOG, type VehicleModel } from '@/data/vehicleCatalog';

export interface UseVehicleCatalogResult {
  models: VehicleModel[];
  /** Katalogdaki markalar, alfabetik. */
  makes: string[];
  /** Bir markanın modelleri. */
  modelsForMake: (make: string) => VehicleModel[];
  loading: boolean;
  /**
   * Firestore okunamadı ve statik yedek gösteriliyor. Ekranı hata ile
   * doldurmuyoruz -- kullanıcının elinde yine de çalışan bir liste var.
   */
  usingFallback: boolean;
}

/**
 * Oturum boyunca tek okuma: katalog nadiren değişiyor ve seçici her
 * açıldığında yeniden çekmek gereksiz istek olurdu. `stationStore`'daki il
 * önbelleğiyle aynı fikir, ama tek bir küçük liste olduğu için Zustand
 * deposuna gerek yok -- modül seviyesinde bir söz (promise) yetiyor.
 */
let oturumSozu: Promise<VehicleModel[]> | null = null;

function katalogGetir(): Promise<VehicleModel[]> {
  oturumSozu ??= fetchVehicleCatalog().catch((hata) => {
    // Bir sonraki deneme yeniden istesin diye sözü bırakıyoruz; yoksa ilk
    // başarısızlık oturum boyunca kalıcı olurdu.
    oturumSozu = null;
    throw hata;
  });
  return oturumSozu;
}

/**
 * Araç kataloğu — Firestore'dan, ağ yoksa/koleksiyon boşsa statik listeden.
 *
 * Yedeğe düşme sessiz ve bilinçli: kullanıcı araç eklemeye çalışıyor, katalog
 * bir kolaylık; onu hata ekranıyla durdurmak yerine biraz eski bir listeyle
 * devam ettirmek daha iyi. Zaten "listede yok, elle gir" çıkışı hep duruyor.
 */
export function useVehicleCatalog(): UseVehicleCatalogResult {
  const [models, setModels] = useState<VehicleModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let iptal = false;

    katalogGetir()
      .then((gelen) => {
        if (iptal) return;
        // Koleksiyon boşsa (henüz tohumlanmamış) da yedeğe düşüyoruz --
        // boş bir seçici, eski bir listeden daha kötü.
        if (gelen.length === 0) {
          setModels([...VEHICLE_CATALOG]);
          setUsingFallback(true);
        } else {
          setModels(gelen);
          setUsingFallback(false);
        }
      })
      .catch(() => {
        if (iptal) return;
        setModels([...VEHICLE_CATALOG]);
        setUsingFallback(true);
      })
      .finally(() => {
        if (!iptal) setLoading(false);
      });

    return () => {
      iptal = true;
    };
  }, []);

  const makes = useMemo(() => [...new Set(models.map((m) => m.make))], [models]);

  const modelsForMake = useMemo(() => {
    const gruplar = new Map<string, VehicleModel[]>();
    for (const m of models) {
      const liste = gruplar.get(m.make);
      if (liste) liste.push(m);
      else gruplar.set(m.make, [m]);
    }
    return (make: string) => gruplar.get(make) ?? [];
  }, [models]);

  return { models, makes, modelsForMake, loading, usingFallback };
}
