import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// Android'de `Alert.alert` varsayılanı geri tuşuyla kapanmıyor. Tüm kutular
// `uyariGoster`'den (src/utils/uyari.ts) açılmalı; çıplak çağrı eski davranışı
// geri getirir ve CI'da sessizce kaçardı.
it('kaynakta çıplak Alert.alert / Alert.prompt yok (uyariGoster kullan)', () => {
  const kok = join(__dirname, '..', 'src');
  const ihlaller: string[] = [];
  for (const goreli of readdirSync(kok, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(ts|tsx)$/.test(goreli)) continue;
    if (goreli.replaceAll('\\', '/') === 'utils/uyari.ts') continue;
    const metin = readFileSync(join(kok, goreli), 'utf8');
    if (/\bAlert\.(alert|prompt)\s*\(/.test(metin)) ihlaller.push(goreli);
  }
  expect(ihlaller).toEqual([]);
});
