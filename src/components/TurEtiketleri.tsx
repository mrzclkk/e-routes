import { StyleSheet, Text, View } from 'react-native';
import type { ChargeTier } from '@/types';
import { colors, spacing, type as typeScale } from '@/theme';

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

const styles = StyleSheet.create({
  sira: { flexDirection: 'row', gap: spacing.xs },
  etiket: {
    height: 18,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderCurve: 'continuous',
    justifyContent: 'center',
  },
  yazi: {
    ...typeScale.footnote,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  zemin_ac: { backgroundColor: colors.acSoft },
  zemin_dc: { backgroundColor: colors.dcSoft },
  zemin_hpc: { backgroundColor: colors.brandSoft },

  yazi_ac: { color: colors.ac },
  yazi_dc: { color: colors.dc },
  yazi_hpc: { color: colors.brand },
});
