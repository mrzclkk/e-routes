/**
 * react-native-maps 1.27.2 Android yaması — `npm install` sonrası (`postinstall`) çalışır.
 *
 * Sorun: `MapView.safeAddFeature` çocuğu `features.set(index, …)` ile listeye YERLEŞTİRİYOR.
 * Fabric ise çocukları `zIndex`e göre sıralayıp araya `index`te EKLİYOR ve sonrakileri
 * kaydırıyor. Araya eklenen her çocuk, aynı sıradaki eski çocuğun listedeki yerini eziyor:
 * o çocuk haritada kalıyor ama listeden düştüğü için bir daha silinemiyor (Fabric
 * `getChildAt(index)` ile bulamayınca silmeyi atlıyor). Sonuç: yol tarifi kapanınca rota
 * çizgisi ekranda KALIYORDU (Android; bkz. kararlar.md, "2026-10-18 — Android, iOS ile
 * eşitlendi"). Yama `set` yerine `add(index, …)` kullanıyor, yani Fabric'le aynı anlamda ekliyor.
 *
 * Bağımlılık eklemiyoruz (patch-package yok): iki satırlık değişiklik, düz metin
 * değiştirme. Yeniden çalıştırmak zararsız (idempotent). `tests/reactNativeMapsYamasi.test.ts`
 * yamanın uygulandığını denetler; paket sürümü değişir ve metin bulunamazsa uyarır.
 */
const fs = require('node:fs');
const path = require('node:path');

// npm betikleri paket kökünde çalışır (postinstall, vitest): yol `process.cwd()`e göre.
const HEDEF = path.join(
  process.cwd(),
  'node_modules',
  'react-native-maps',
  'android',
  'src',
  'main',
  'java',
  'com',
  'rnmaps',
  'maps',
  'MapView.java',
);

const ESKI = `        // Ensure the list is large enough to set at the given index
        while(features.size() <= index){
            features.add(null);
        }
        features.set(index, mapFeature);
    }`;

const YENI = `        // E-Route yaması (scripts/yamaReactNativeMaps.js): Fabric çocuğu \`index\`te ARAYA ekler
        // ve sonrakileri kaydırır (çocuklar zIndex'e göre sıralı); \`set\` aynı sıradaki eski
        // çocuğu eziyor, o da bir daha silinemiyordu (haritada yetim kalan çizgi/işaretçi).
        while(features.size() < index){
            features.add(null);
        }
        features.add(index, mapFeature);
    }`;

/**
 * `MapView.java` kaynağına yamayı uygular.
 * @param {string} kaynak
 * @returns {{ durum: 'yamalandi' | 'uygulanmis' | 'bulunamadi', kaynak: string }}
 */
function yamala(kaynak) {
  if (kaynak.includes(YENI)) return { durum: 'uygulanmis', kaynak };
  if (!kaynak.includes(ESKI)) return { durum: 'bulunamadi', kaynak };
  return { durum: 'yamalandi', kaynak: kaynak.replace(ESKI, YENI) };
}

function calistir() {
  if (!fs.existsSync(HEDEF)) {
    console.log('[yama] react-native-maps Android kaynağı yok, atlandı.');
    return;
  }
  const sonuc = yamala(fs.readFileSync(HEDEF, 'utf8'));
  if (sonuc.durum === 'yamalandi') {
    fs.writeFileSync(HEDEF, sonuc.kaynak);
    console.log('[yama] react-native-maps MapView.java yamalandı (safeAddFeature: set -> add).');
  } else if (sonuc.durum === 'bulunamadi') {
    console.warn(
      '[yama] UYARI: react-native-maps MapView.java beklenen metni içermiyor. Paket sürümü ' +
        'değişmiş olabilir; Android rota çizgisi silinme hatası (kararlar.md) yeniden doğrulanmalı.',
    );
  }
}

module.exports = { HEDEF, ESKI, YENI, yamala };

if (require.main === module) calistir();
