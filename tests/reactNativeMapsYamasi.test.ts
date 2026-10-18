import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ESKI, HEDEF, YENI, yamala } from '../scripts/yamaReactNativeMaps';

/**
 * react-native-maps Android yaması (kararlar.md, "2026-10-18 — Android, iOS ile eşitlendi"):
 * `safeAddFeature` çocuğu araya EKLEMELİ (`add`), üzerine yazmamalı (`set`); yoksa Android'de
 * yol tarifi kapanınca rota çizgisi haritada kalıyor. Yama `postinstall`da uygulanır.
 */
describe('react-native-maps Android yaması', () => {
  test('eski metni yeniyle değiştirir ve tekrar uygulanınca değişmez', () => {
    const ilk = yamala(`önce\n${ESKI}\nsonra`);
    expect(ilk.durum).toBe('yamalandi');
    expect(ilk.kaynak).toContain('features.add(index, mapFeature);');
    expect(ilk.kaynak).not.toContain('features.set(index, mapFeature);');

    const ikinci = yamala(ilk.kaynak);
    expect(ikinci.durum).toBe('uygulanmis');
    expect(ikinci.kaynak).toBe(ilk.kaynak);
  });

  test('beklenen metin yoksa dokunmaz (paket sürümü değişmiş olabilir)', () => {
    const sonuc = yamala('class MapView {}');
    expect(sonuc.durum).toBe('bulunamadi');
    expect(sonuc.kaynak).toBe('class MapView {}');
  });

  test('yeni metin araya ekler: set yok, add var', () => {
    expect(YENI).toContain('features.add(index, mapFeature);');
    expect(YENI).not.toContain('features.set(');
  });

  // Kurulu pakette yama uygulanmış olmalı (`npm install` → postinstall). Android kaynağı
  // yoksa (örn. yalnız iOS kurulumu) atlanır.
  test.skipIf(!existsSync(HEDEF))('kurulu MapView.java yamalı', () => {
    const kaynak = readFileSync(HEDEF, 'utf8');
    expect(kaynak).toContain(YENI);
    expect(kaynak).not.toContain('features.set(index, mapFeature);');
  });
});
