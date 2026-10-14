import { Text, View } from 'react-native';
import type { ChargeTier } from '@/types';
import { spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

const AD: Record<ChargeTier, string> = { ac: 'AC', dc: 'DC', hpc: 'HPC' };

/**
 * İstasyonun barındırdığı şarj türleri — küçük renkli etiketler (2026-10-01,
 * kullanıcı istedi). Liste satırında tek ikon (turuncu/teal şimşek) yalnız
 * BASKIN türü söylüyor: HPC listesi DC listesinden ayırt edilemiyordu, hem
 * AC hem DC'si olan istasyon da tek türmüş gibi görünüyordu.
 *
 * Renkler üstteki hızlı filtre çipleriyle aynı anlamda: AC teal, DC turuncu,
 * HPC marka yeşili. Türleri çağıran verir (`stationTiers`) — bileşen depoya
 * bağlanmıyor. Boş listede hiçbir şey çizmez.
 */
export default function TurEtiketleri({ tiers }: { tiers: readonly ChargeTier[] }) {
  const styles = useStyles();
  if (tiers.length === 0) return null;
  return (
    <View style={styles.sira}>
      {tiers.map((tur) => (
        <View key={tur} style={[styles.etiket, styles[`zemin_${tur}`]]}>
          {/* Sabit yükseklikte kutu: büyük yazı boyutunda taşmasın (bkz. Chip, denetim D10). */}
          <Text style={[styles.yazi, styles[`yazi_${tur}`]]} maxFontSizeMultiplier={1.2}>
            {AD[tur]}
          </Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  sira: { flexDirection: 'row', gap: spacing.xs },
  etiket: {
    height: 18,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderCurve: 'continuous',
    justifyContent: 'center',
  },
  yazi: {
    ...t.footnote,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  zemin_ac: { backgroundColor: c.acSoft },
  zemin_dc: { backgroundColor: c.dcSoft },
  zemin_hpc: { backgroundColor: c.brandSoft },

  yazi_ac: { color: c.ac },
  yazi_dc: { color: c.dc },
  yazi_hpc: { color: c.brand },
}));
