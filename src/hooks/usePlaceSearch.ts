import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPlaces, type PlaceResult } from '@/services';
import type { Coords } from '@/types';

/** Kullanıcı yazmayı bıraktıktan sonra kaç ms bekleyip arayacağız. */
const ARAMA_GECIKMESI_MS = 350;

/** Bu uzunluğun altında arama yapılmıyor — tek harf tüm Türkiye'yi döndürür. */
const EN_AZ_HARF = 3;

export interface UsePlaceSearchResult {
  /** Kutuda yazan metin. */
  query: string;
  /** Kullanıcı yazdıkça çağrılır; seçili yeri de geçersiz kılar. */
  setQuery: (next: string) => void;
  results: PlaceResult[];
  loading: boolean;
  error: string | null;
  /** Seçilen yer; hiçbiri seçilmemişse `null`. */
  selected: PlaceResult | null;
  /** Sonuca dokunulduğunda: aramayı durdur, kutuya adı yaz, listeyi kapat. */
  select: (place: PlaceResult) => void;
  /** Kutuyu ve seçimi tamamen boşaltır. */
  reset: () => void;
}

/**
 * Yer araması yapan tek bir arama kutusunun durumu.
 *
 * Rota ekranında iki kutu var (başlangıç ve varış) ve ikisi de aynı davranışı
 * istiyor: geciktirilmiş arama, yarış koşulu koruması, seçim sonrası susma.
 * Ekranda iki kez yazmak yerine burada bir kez duruyor.
 *
 * Arama geciktiriliyor: her harfte istek atmak hem TomTom kotasını yakar hem
 * de geç dönen eski cevap yenisinin üstüne yazabilir. Kuşak sayacı ikinci
 * sorunu çözüyor — yalnızca en son isteğin cevabı duruma yazılıyor.
 */
export function usePlaceSearch(near?: Coords | null): UsePlaceSearchResult {
  const [query, setQueryDurum] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PlaceResult | null>(null);

  const kusakRef = useRef(0);

  useEffect(() => {
    const metin = query.trim();
    // Kısa sorgu ya da seçilmiş yer: arama yapmıyoruz. Listeyi BURADA
    // temizlemiyoruz — effect gövdesinde senkron setState zincirleme render
    // tetikliyor; temizlik yazma anında, `setQuery` içinde yapılıyor.
    if (selected || metin.length < EN_AZ_HARF) return;

    const kusak = ++kusakRef.current;
    const zamanlayici = setTimeout(async () => {
      setLoading(true);
      try {
        const bulunan = await searchPlaces(metin, near ?? undefined);
        if (kusak === kusakRef.current) {
          setResults(bulunan);
          setError(null);
        }
      } catch {
        if (kusak === kusakRef.current) {
          setResults([]);
          setError('Arama yapılamadı. İnternet bağlantını kontrol et.');
        }
      } finally {
        if (kusak === kusakRef.current) setLoading(false);
      }
    }, ARAMA_GECIKMESI_MS);

    return () => {
      kusakRef.current += 1;
      clearTimeout(zamanlayici);
    };
  }, [query, selected, near]);

  const setQuery = useCallback((next: string) => {
    kusakRef.current += 1;
    setLoading(false);
    setQueryDurum(next);
    setError(null);
    // Sorgu arama eşiğinin altına düştüyse eski sonuçlar ekranda kalmasın;
    // bu temizliği effect değil, yazma olayı yapıyor.
    if (next.trim().length < EN_AZ_HARF) setResults([]);
    // Kullanıcı yazmaya devam ediyorsa seçili yer artık geçersiz.
    setSelected(null);
  }, []);

  const select = useCallback((place: PlaceResult) => {
    kusakRef.current += 1;
    setLoading(false);
    setSelected(place);
    setQueryDurum(place.name);
    setResults([]);
    setError(null);
  }, []);

  const reset = useCallback(() => {
    kusakRef.current += 1;
    setLoading(false);
    setSelected(null);
    setQueryDurum('');
    setResults([]);
    setError(null);
  }, []);

  return { query, setQuery, results, loading, error, selected, select, reset };
}
