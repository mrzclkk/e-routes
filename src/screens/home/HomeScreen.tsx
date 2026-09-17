import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconCircle, ListRow, ListSection, LoadingOverlay, SheetHeader } from '@/components';
import { env } from '@/config/env';
import HomeMap from '@/screens/home/HomeMap';
import { HomeProvider, useHome } from '@/screens/home/HomeContext';
import { colors, spacing, type as typeScale } from '@/theme';

/**
 * V2 tek ana ekran (spec K4): tam ekran harita + yüzen kontroller + tek kalıcı
 * alt sayfa. v1'in Harita / İstasyonlar / Rota / Profil sekmelerinin bütün
 * işlevi bu ekranın sayfa panellerine ve modal sayfalara taşındı.
 */
export default function HomeScreen() {
  // Anahtar olmadan derlenmişse Google Maps SDK'sı binary'de yok; haritayı
  // yine de çizersek uygulama çöker. `.env` olmayan yeni klonda en sık durum.
  if (!env.googleMapsConfigured) return <HaritaYapilandirilmamis />;
  return (
    <HomeProvider>
      <HomeIcerik />
    </HomeProvider>
  );
}

function HomeIcerik() {
  const insets = useSafeAreaInsets();
  const { location } = useHome();

  // İzin durumu okunana kadar bekliyoruz: kart "izin gerekli" deyip sonra
  // kaybolmasın.
  if (location.status === 'checking') {
    return (
      <View style={styles.dolu}>
        <LoadingOverlay visible label="Konum kontrol ediliyor…" />
      </View>
    );
  }

  return (
    <View style={styles.dolu}>
      <HomeMap padding={{ top: insets.top, right: 0, bottom: insets.bottom, left: 0 }} />
    </View>
  );
}

function HaritaYapilandirilmamis() {
  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <View style={styles.govde}>
        <SheetHeader layout="large" title="Harita yapılandırılmamış" />
        <Text style={typeScale.bodySoft}>
          Google Maps anahtarı olmadan derlendiği için harita gösterilemiyor.
        </Text>
        <ListSection footer="Anahtar derleme zamanında okunuyor; sunucuyu yeniden başlatmak yetmez.">
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="1. .env.example dosyasını .env olarak kopyala"
            titleLines={2}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="2. GOOGLE_MAPS_API_KEY_IOS satırını doldur"
            titleLines={2}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="3. npm run ios ile yeniden derle"
            titleLines={2}
          />
        </ListSection>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.groupedBackground },
  govde: { paddingHorizontal: spacing.lg, gap: spacing.lg },
});
