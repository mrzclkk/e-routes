import { useEffect, useRef, useState } from 'react';
import { fetchCopyrightCaption } from '@/services';

/**
 * İstasyon verisinin TomTom atfı (Madde 17.3, bkz. kararlar.md → "S7").
 * Sabit "© TomTom" ile başlar; `fetchCopyrightCaption` (kendi 1 saatlik
 * önbelleği var) başarılı dönerse TomTom'un güncel metnine güncellenir.
 * İstek başarısız olursa (çevrimdışı, kota) sabit metin kalır — atıf hâlâ
 * doğru, yalnızca olası bölgesel ek not eksik.
 */
export function useTomTomAttribution(): string {
  const [caption, setCaption] = useState('© TomTom');
  const generation = useRef(0);

  useEffect(() => {
    const request = ++generation.current;
    fetchCopyrightCaption()
      .then((text) => {
        if (request === generation.current) setCaption(text);
      })
      .catch(() => {});
    return () => {
      generation.current += 1;
    };
  }, []);

  return caption;
}
