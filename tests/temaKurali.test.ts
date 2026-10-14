import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Koyu tema kuralı: arayüz dosyaları rengi/tipografiyi MODÜL DÜZEYİNDE
 * (`colors`, `type`) değil `useTheme`/`makeStyles`/`useColors` ile alır. Statik
 * `colors` açık palettedir; koyu temada kalıp tek başına yanlış renk çizer ve
 * bunu yalnızca elle gezerek fark etmek gerekir.
 *
 * İzinli istisnalar bilerek statik açık palet kullanır (gerekçe dosyalarında).
 */
const KOK = join(__dirname, '..');
const TARANAN = ['src/screens', 'src/components', 'src/navigation'];
const TEK_DOSYALAR = ['App.tsx'];
const IZINLI = new Set([
  // Açılış animasyonu native (açık) splash ile aynı zeminde, her temada açık.
  'src/components/AcilisAnimasyonu.tsx',
  // Uydu/Hibrit karoları her temada açık yeşil: ikon rengi sabit koyu.
  'src/screens/MapModesScreen.tsx',
]);

function dosyalar(dizin: string): string[] {
  return readdirSync(join(KOK, dizin)).flatMap((ad) => {
    const yol = join(dizin, ad);
    return statSync(join(KOK, yol)).isDirectory() ? dosyalar(yol) : [yol];
  });
}

const kaynaklar = [...TARANAN.flatMap(dosyalar), ...TEK_DOSYALAR].filter((d) => d.endsWith('.tsx'));

// `import { colors, spacing } from '@/theme'` ya da `type as typeScale` gibi.
function statikTemaIcerenIcerik(kod: string): string[] {
  const bulunan: string[] = [];
  for (const m of kod.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@\/theme'/g)) {
    for (const parca of m[1].split(',').map((p) => p.trim())) {
      if (parca === 'colors' || parca === 'type' || /^type as /.test(parca)) bulunan.push(parca);
    }
  }
  return bulunan;
}

describe('tema kuralı', () => {
  it('tarama gerçekten dosya buluyor', () => {
    expect(kaynaklar.length).toBeGreaterThan(40);
  });

  it('arayüz dosyaları statik `colors`/`type` almaz (izinli istisnalar hariç)', () => {
    const ihlaller = kaynaklar
      .filter((d) => !IZINLI.has(relative('.', d)))
      .map((d) => ({ d, bulunan: statikTemaIcerenIcerik(readFileSync(join(KOK, d), 'utf8')) }))
      .filter((x) => x.bulunan.length > 0)
      .map((x) => `${x.d}: ${x.bulunan.join(', ')}`);
    expect(ihlaller).toEqual([]);
  });

  it('modül düzeyinde `StyleSheet.create` yok (izinli istisnalar hariç)', () => {
    const ihlaller = kaynaklar
      .filter((d) => !IZINLI.has(relative('.', d)))
      .filter((d) => /^const \w+ = StyleSheet\.create\(/m.test(readFileSync(join(KOK, d), 'utf8')));
    expect(ihlaller).toEqual([]);
  });
});
