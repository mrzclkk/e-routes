import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/theme';
import type { Station } from '@/types';

/** İstasyon pin'i (damla ikonu) boyutu. */
export const PIN_BOYUTU = 36;

/**
 * Seçili pin bu oranda büyüyor. Fark, kalabalık bir haritada gözün seçili
 * olanı bulmasına yetecek kadar; komşularını ezecek kadar değil.
 */
const SECILI_OLCEK = 1.35;

/**
 * Haritadaki istasyon pin'i: damla + içinde beyaz daireye oturan şimşek.
 *
 * Hem Harita hem Rota ekranı kullanıyor; ikisinde de aynı görünmesi için tek
 * yerde duruyor. Renk kodu uygulamanın geri kalanıyla aynı: turuncu DC,
 * teal AC (bkz. `src/theme/index.ts` — turuncu "yüksek gerilim" demek).
 *
 * `Marker`'a çapa olarak `{ x: 0.5, y: 1 }` verilmeli: damlanın ucu koordinatı
 * göstermeli, merkezi değil.
 *
 * DİKKAT — `secili` değişince pin kendiliğinden büyümez: react-native-maps
 * özel marker görünümünü native tarafta bitmap olarak önbelleklediği için
 * çocuk yeniden çizilse de haritadaki görüntü eskisi kalıyor. Çağıran taraf
 * `Marker`'ın `key`ine seçili durumunu katmalı (bkz. `MapScreen`), böylece
 * marker yeniden kuruluyor ve yeni bitmap üretiliyor.
 */
export default function StationPin({
  currentType,
  secili = false,
}: {
  currentType: Station['currentType'];
  /** Seçili istasyonun pin'i büyük çiziliyor. */
  secili?: boolean;
}) {
  const renk = currentType === 'dc' ? colors.dc : colors.ac;
  const boyut = secili ? PIN_BOYUTU * SECILI_OLCEK : PIN_BOYUTU;

  // Stiller boyuta bağlı olduğu için `StyleSheet.create` yerine satır içi:
  // seçili/seçili değil iki farklı ölçek var, sabit bir sayfa yetmiyor.
  return (
    <View style={{ width: boyut, height: boyut, alignItems: 'center' }}>
      <MaterialCommunityIcons name="map-marker" size={boyut} color={renk} />
      {/* `map-marker` ikonunun yuvarlak gövdesi (damlanın sivri ucu hariç)
          üst ~%55'inde oturuyor -- iç daire onun ortasına, oranla hizalı. */}
      <View
        style={{
          position: 'absolute',
          top: boyut * 0.16,
          width: boyut * 0.5,
          height: boyut * 0.5,
          borderRadius: boyut * 0.25,
          backgroundColor: colors.paper,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialCommunityIcons
          name="lightning-bolt"
          size={Math.round(boyut * 0.31)}
          color={renk}
        />
      </View>
    </View>
  );
}
