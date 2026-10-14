import { View } from 'react-native';
import { makeStyles } from '@/theme/useTheme';

/** İşaretin çapı — arama kutusundaki "Konumunuz" halka ikonuyla aynı dil. */
export const BASLANGIC_BOYUTU = 18;

/**
 * Rotanın BAŞLADIĞI noktanın işareti: içi boş yeşil halka.
 *
 * Hem Rota hem Sürüş ekranı çiziyor; ikisinde aynı görünsün diye tek yerde
 * duruyor. Varış zaten damla pin ile gösteriliyor, başlangıç işaretsizdi ve
 * çizgi "boşlukta başlıyor" gibi duruyordu (kullanıcı geri bildirimi). Ayrıca
 * OSRM başlangıcı en yakın sürülebilir yola oturttuğu için seçilen nokta ile
 * çizginin başladığı yer arasında birkaç on metre olabiliyor — işaret bu farkı
 * görünür kılıyor (bkz. `kararlar.md` → "rota yoldan kaymış").
 *
 * `Marker`'a çapa olarak `{ x: 0.5, y: 0.5 }` verilmeli: damla değil, nokta —
 * merkezi koordinatı göstermeli.
 */
export default function RouteStartDot() {
  const styles = useStyles();
  return <View style={styles.nokta} />;
}

const useStyles = makeStyles((c) => ({
  nokta: {
    width: BASLANGIC_BOYUTU,
    height: BASLANGIC_BOYUTU,
    borderRadius: BASLANGIC_BOYUTU / 2,
    backgroundColor: c.surface,
    borderWidth: 4,
    borderColor: c.brand,
  },
}));
