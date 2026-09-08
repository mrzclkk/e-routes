import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Badge from '@/components/Badge';
import { formatDuration, type Route } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  route: Route;
  selected: boolean;
  /** Listedeki ilk rota — Google'ın en hızlı bulduğu. */
  fastest: boolean;
  onPress: (routeId: string) => void;
  /**
   * Kartın altında gösterilecek eylemler (yol tarifi butonları).
   * Yalnızca SEÇİLİ karta veriliyor: seçili olmayan rotanın navigasyonunu
   * başlatmak anlamsız olurdu.
   */
  actions?: ReactNode;
};

/**
 * Bir rota alternatifi.
 *
 * Süre en büyük yazı: kullanıcı rotalar arasında önce süreye bakıyor,
 * mesafe ikincil. Seçili kart kenarlıkla belli oluyor — gölge yok, çünkü
 * tasarım kuralımız kartlarda gölge kullanmıyor (kararlar.md, Faz 1).
 */
export default function RouteCard({ route, selected, fastest, onPress, actions }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${formatDuration(route.durationSeconds)}, ${formatDistance(route.distanceMeters)}${fastest ? ', en hızlı' : ''}`}
      onPress={() => onPress(route.id)}
      style={({ pressed }) => [
        styles.kart,
        selected && styles.secili,
        pressed && !selected && styles.basili,
      ]}
    >
      {/* Sol: süre/mesafe. Sağ: eylemler (alt alta). Yan yana dizmek kartı
          alçaltıyor -- eylemler altta olsaydı kart uzayıp haritadan yer
          çalardı. */}
      <View style={styles.bilgi}>
        <Text style={styles.sure}>{formatDuration(route.durationSeconds)}</Text>
        <Text style={typeScale.small}>{formatDistance(route.distanceMeters)}</Text>
        {fastest ? <Badge label="En hızlı" /> : null}
      </View>
      {/* İç içe Pressable'da dokunmayı içteki alıyor, yani butona basmak
          kartı yeniden seçmiyor. */}
      {actions ? <View style={styles.eylemler}>{actions}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kart: {
    minWidth: 132,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  secili: { borderColor: colors.brand, borderWidth: 2 },
  bilgi: { gap: spacing.xs },
  // Butonlar alt alta; kart yatayda büyüyor, dikeyde değil.
  eylemler: { width: 150 },
  basili: { backgroundColor: colors.surfaceSunken },
  sure: { ...typeScale.data, fontSize: 22, lineHeight: 26 },
});
