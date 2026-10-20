import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  GlassSurface,
  Icon,
  MAP_CONTROL_ITEM_HEIGHT,
  MapControlStack,
  PressableScale,
  type MapControlItem,
} from '@/components';
import { useMapPreferences, useStationFilters } from '@/hooks';
import { aktifFiltreSayisi } from '@/store/stationFilters';
import { useHome } from '@/screens/home/HomeContext';
import { haritaCamiKoyu } from '@/utils/haritaCami';
import { takipGorunumunde } from '@/utils/takipGorunumu';
import { useSheet } from '@/screens/home/SheetContext';
import { radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

export type MapStatus = {
  text: string;
  tone: 'info' | 'loading' | 'danger';
  /** Verilirse çip dokunulabilir olur (D2, "tekrar dene" — bkz. uygulama denetimi 2026-09-28). */
  onPress?: () => void;
} | null;

/** Kontrol yığınının sayfanın üst kenarından yukarı boşluğu. */
const SAYFA_PAYI = spacing.md;
/**
 * Kapsüldeki tuş sayısı (harita modları, filtreler, konum). `yigin.length`
 * kullanılamıyor: konum tuşunun işleyicisi `mapRef`'e dokunduğu için React
 * Compiler diziyi render'da okumayı ref okuması sayıyor (`react-hooks/refs`).
 */
const YIGIN_TUS_SAYISI = 3;
/** Orta basamağın bu kadar üstünde kontroller tamamen solmuş olur (Apple). */
const SOLMA_BITIS = 1.5;

/**
 * Harita üstü yüzen katman (V2, spec K5):
 * - Sağda dikey cam kapsül — harita modları + filtreler + konum. Sayfanın canlı konumuna
 *   (`animatedPosition`) bağlı: sürükleme anında da sayfayla birlikte akar;
 *   orta basamağın üstüne çıkınca solar ve dokunulmaz olur.
 * - Sol üstte durum çipi (Apple'ın hava durumu yeri): yükleniyor / yakınlaş / hata.
 *
 * `+/−` tuşları YOK — Apple Haritalar'da da yok, kıstırma yakınlaştırması var.
 */
export default function MapChrome({
  status,
  topOffset = 0,
}: {
  status: MapStatus;
  /** Durum çipini bu kadar aşağı it — üstte başka bir yüzen katman varsa (`QuickFindBar`). */
  topOffset?: number;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { mapRef, location, trackingMode, setTrackingMode, focusCoords } = useHome();
  const { animatedIndex, animatedPosition } = useSheet();
  const [dokunulmaz, setDokunulmaz] = useState(false);
  // Daraltan bir filtre açıksa tuş vurgulu: yoksa "yalnız DC" seçiliyken
  // haritada/listede AC'nin neden görünmediği hiçbir yerde anlaşılmıyordu.
  const filtreAcik = useStationFilters((s) => aktifFiltreSayisi(s) > 0);
  // Uydu/hibritte cam koyu + yazı açık (`haritaCamiKoyu`): koyu görüntüde koyulaşan
  // camın üstünde koyu ikon/yazı kayboluyordu.
  const mapType = useMapPreferences((s) => s.mapType);
  const koyu = haritaCamiKoyu(mapType);

  // Solma eşiği geçilince JS'e tek sefer haber ver (her karede değil).
  useAnimatedReaction(
    () => animatedIndex.get() > SOLMA_BITIS - 0.1,
    (gizli, onceki) => {
      if (gizli !== onceki) scheduleOnRN(setDokunulmaz, gizli);
    },
  );

  /**
   * Konum tuşu. Takip kapalıysa açar ve konuma odaklanır. Takip açık
   * görünüyor ama harita konumdan kaymışsa (istasyona odaklanma, algılanmayan
   * bir hareket) yalnız konuma geri getirir, kipi değiştirmez; eskiden kip
   * pusulaya geçip konuma dönmek ikinci dokunuşu istiyordu (kullanıcı
   * bildirdi, 2026-10-18). Harita zaten konumdaysa takip ↔ pusula.
   */
  const konumTusu = useCallback(() => {
    if (location.status !== 'granted') {
      void location.request();
      return;
    }
    if (trackingMode === 'none') {
      setTrackingMode('follow');
      // İlk GPS sabiti gelmeden dokunulduysa taze okuma iste (v1 "ilk
      // dokunuşta çalışmıyor" hatası, kararlar.md 2026-09-10).
      if (location.coords) focusCoords(location.coords);
      else void location.refresh().then((c) => c && focusCoords(c));
      return;
    }
    const kipiDegistir = () => setTrackingMode(trackingMode === 'follow' ? 'heading' : 'follow');
    const konum = location.coords;
    const harita = mapRef.current;
    if (!konum || !harita) {
      kipiDegistir();
      return;
    }
    void harita.getCamera().then((kamera) => {
      if (takipGorunumunde(kamera, { center: konum })) kipiDegistir();
      else focusCoords(konum, kamera.zoom);
    }, kipiDegistir);
  }, [location, trackingMode, setTrackingMode, focusCoords, mapRef]);

  const yigin: MapControlItem[] = [
    {
      icon: 'layers',
      accessibilityLabel: 'Harita modları',
      onPress: () => navigation.navigate('MapModes'),
    },
    {
      icon: 'filter',
      accessibilityLabel: filtreAcik ? 'İstasyon filtreleri, açık' : 'İstasyon filtreleri',
      active: filtreAcik,
      onPress: () => navigation.navigate('StationFilters'),
    },
    {
      icon:
        trackingMode === 'heading'
          ? 'locationHeading'
          : trackingMode === 'follow'
            ? 'locationFill'
            : 'location',
      accessibilityLabel:
        trackingMode === 'none'
          ? 'Konumuma git'
          : trackingMode === 'follow'
            ? 'Pusula yönünü aç'
            : 'Pusula yönünü kapat',
      active: trackingMode !== 'none',
      onPress: konumTusu,
    },
  ];
  const yiginYuksekligi = YIGIN_TUS_SAYISI * MAP_CONTROL_ITEM_HEIGHT;

  const yiginStili = useAnimatedStyle(() => ({
    transform: [{ translateY: animatedPosition.get() - yiginYuksekligi - SAYFA_PAYI }],
    // 0.01 alt sınır: cam yüzeyin opaklığı tam 0 olursa bir daha çizilmiyor.
    opacity: interpolate(animatedIndex.get(), [1, SOLMA_BITIS], [1, 0.01], Extrapolation.CLAMP),
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View
        style={[styles.yigin, yiginStili]}
        pointerEvents={dokunulmaz ? 'none' : 'box-none'}
      >
        <MapControlStack items={yigin} koyu={koyu} />
      </Animated.View>

      {status ? (
        <View
          style={[styles.durum, { top: insets.top + spacing.xs + topOffset }]}
          pointerEvents={status.onPress ? 'box-none' : 'none'}
        >
          <GlassSurface radius={radius.pill} strong koyu={koyu} style={styles.durumHap}>
            <DurumIcerik status={status} koyu={koyu} />
          </GlassSurface>
        </View>
      ) : null}
    </View>
  );
}

/** Durum çipinin gövdesi — dokunulabilirse `PressableScale`, değilse düz `View` (aynı yerleşim). */
function DurumIcerik({ status, koyu }: { status: NonNullable<MapStatus>; koyu: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const icerik = (
    <>
      {status.tone === 'loading' ? (
        <ActivityIndicator size="small" color={koyu ? colors.onInkSoft : colors.inkSoft} />
      ) : status.tone === 'danger' ? (
        <Icon name="warning" size={14} color={colors.danger} />
      ) : (
        <Icon name="info" size={14} color={koyu ? colors.onInkSoft : colors.inkSoft} />
      )}
      <Text
        style={[
          styles.durumMetni,
          koyu && styles.durumMetniKoyu,
          status.tone === 'danger' && styles.durumHata,
        ]}
        numberOfLines={1}
      >
        {status.text}
      </Text>
    </>
  );

  if (!status.onPress) return <View style={styles.durumIcerik}>{icerik}</View>;

  return (
    <PressableScale
      feedback="icon"
      accessibilityRole="button"
      accessibilityLabel={status.text}
      onPress={status.onPress}
      style={styles.durumIcerik}
    >
      {icerik}
    </PressableScale>
  );
}

const useStyles = makeStyles((c, t) => ({
  yigin: { position: 'absolute', top: 0, right: spacing.lg },
  durum: { position: 'absolute', left: spacing.lg, right: spacing.xxxl + spacing.xl },
  durumHap: { alignSelf: 'flex-start', height: 34 },
  durumIcerik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 34,
  },
  durumMetni: { ...t.footnote, color: c.ink, fontWeight: '600', flexShrink: 1 },
  durumMetniKoyu: { color: c.onInk },
  durumHata: { color: c.danger },
}));
