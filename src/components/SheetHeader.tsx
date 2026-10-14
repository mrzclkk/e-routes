import { useContext } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import CircleButton from '@/components/CircleButton';
import { SheetHeaderIndexContext } from '@/components/sheetHeaderContext';
import { HIT_SLOP_MIN, sheet, spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';
import type { ReactNode } from 'react';

/**
 * Çapraz solma pencereleri (`animatedIndex`): kompakt başlık 0→0.25'te kayboluyor,
 * tam başlık 0.25→0.5'te beliriyor — pencereler bitişik, arada boş kare yok ve
 * ikisi aynı anda görünüp hayalet yapmıyor (`large`ta iki başlığın boyu farklı).
 */
const KOMPAKT_BITIS = 0.25;
const TAM_BASLANGIC = 0.25;
const TAM_BITIS = 0.5;
/**
 * Satır yüksekliği sınırı ilk %10'da kalkıyor: iki satırlık tam başlık ~84 pt (2×34 + dolgu).
 * Bu aralıkta çekmece henüz ~95 pt görünür, başlığın altındaki içerik daha
 * gözükmüyor — büyüme fark edilmez; kompakt başlık satırın ÜSTÜNE sabit (aşağıda).
 */
const SINIR_KALKIS = 0.1;
const SINIR_ASGARI_DEGIL = 400;
/**
 * Tam başlığın opaklığı 0'a inmiyor: Android alfa 0 görünümü "kullanıcıya
 * görünmüyor" sayıp TalkBack başlığı atlıyor (kompakt olan a11y'den gizli).
 * 0.01 gözle görünmez, erişilebilirlik ağacında kalır (kararlar.md, cam yüzey aynı hile).
 */
const TAM_ASGARI_OPAKLIK = 0.01;
/**
 * Kapalı kapsül 56 pt sabit: 20/24 başlık + 15/20 özet = 44 pt. Yazı boyutu 1.3× üstüne çıkınca
 * (Chip/QuickFindBar ile aynı sınır) içerik kutuya sığmaz, tutamağa ya da kapsül dışına taşar.
 */
const KOMPAKT_YAZI_CARPANI = 1.3;

type Props = {
  title: string;
  subtitle?: string;
  /**
   * `large`: solda büyük başlık ("Yol Tarifi", "Tercihler").
   * `centered`: ortada başlık + alt başlık (yer/istasyon kartı).
   */
  layout: 'large' | 'centered';
  /**
   * Çekmece KAPALIYKEN başlığın altında görünen tek satırlık özet ("3 dk · 1,4 km",
   * "24 istasyon"). Verilmezse kompakt başlık tek satır kalır (`subtitle` KULLANILMAZ:
   * yer/istasyon kartları kapalıyken yalnız adı gösterir). Yüklenirken `''` ver: başlık
   * özetli yerleşimde kalır, özet gelince zıplamaz. Orta/büyük basamakta görünmez.
   */
  compactSubtitle?: string;
  /** Verilirse sağda ✕. */
  onClose?: () => void;
  /** `centered` düzende solda yuvarlak tuş (ör. paylaş). */
  leading?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Apple Haritalar sayfa başlığı (V2).
 *
 * Harita çekmecesinin (`MapSheet`) içindeyse başlık BASAMAĞA GÖRE değişir:
 * küçük basamak yalnız 56 pt'lik bir kapsül, 28 pt'lik sayfa başlığı + dolgu onu
 * dolduruyor ve iki satıra sarılan başlıklar ("Rota Üzerindeki İstasyonlar")
 * taşıyordu. Kapalıyken tek satırlık kompakt başlık (`subtitle` gizli; yalnız
 * `compactSubtitle` verilirse altında tek satır özet), orta/büyük basamakta eski
 * tam başlık; geçiş `animatedIndex` ile sürekli,
 * sürüklerken de akıyor. Çekmece dışında (native formSheet ekranları) hep tam boy.
 */
export default function SheetHeader(props: Props) {
  const index = useContext(SheetHeaderIndexContext);
  return index ? <CekmeceBasligi {...props} index={index} /> : <DuranBaslik {...props} />;
}

function Kapat({ onClose }: { onClose?: () => void }) {
  return onClose ? (
    <CircleButton icon="close" accessibilityLabel="Kapat" onPress={onClose} size={36} />
  ) : null;
}

/** Çekmece dışı: her zaman tam boy başlık. */
function DuranBaslik({ title, subtitle, layout, onClose, leading, style }: Props) {
  const styles = useStyles();
  const { type: typeScale } = useTheme();
  if (layout === 'large') {
    return (
      <View style={[styles.satir, styles.duranUst, style]}>
        <View style={styles.buyukMetin}>
          <Text style={typeScale.sheetTitle} accessibilityRole="header" numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? <Text style={typeScale.subheadline}>{subtitle}</Text> : null}
        </View>
        <Kapat onClose={onClose} />
      </View>
    );
  }

  return (
    <View style={[styles.satir, style]}>
      <View style={styles.yan}>{leading}</View>
      <View style={styles.ortaMetin}>
        <Text
          style={[typeScale.headline, styles.ortali, styles.ortaBaslik]}
          accessibilityRole="header"
          numberOfLines={2}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[typeScale.subheadline, styles.ortali]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.yan, styles.sag]}>
        <Kapat onClose={onClose} />
      </View>
    </View>
  );
}

/**
 * Çekmece içi: tam başlık ile kompakt başlık üst üste, ikisi de HER ZAMAN
 * çiziliyor, yalnız saydamlıkları basamağa göre çapraz soluyor (yeniden
 * yerleşim yok). Satırın yüksekliği kapalıyken kapsüle kırpılıyor (`maxHeight`)
 * — aksi hâlde iki satırlık görünmez tam başlık ✕ düğmesini kapsülün dışına iter.
 */
function CekmeceBasligi({
  title,
  subtitle,
  layout,
  onClose,
  leading,
  compactSubtitle,
  style,
  index,
}: Props & { index: SharedValue<number> }) {
  const styles = useStyles();
  const { type: typeScale } = useTheme();
  // Kapalıyken satır TAM 56 pt (minHeight = maxHeight): ✕ düğmesi ve kompakt yazı
  // aynı eksende. Eskiden satır içeriğine göre ~50 pt kalıyor, ✕ yazının 8 pt
  // üstünde duruyordu (telefonda görüldü). Ayrıca satır kapsülün TAMAMININ
  // ortasına çekiliyor: gövde tutamağın altında başladığı için kendi ortası
  // kapsül ortasının `handleHeight / 2` aşağısında kalıyordu (sürüş çekmecesindeki
  // "Varış / Bitir" satırı için de aynı düzeltme, kararlar.md 2026-09-29).
  const satirStili = useAnimatedStyle(() => {
    const t = index.get();
    return {
      maxHeight: interpolate(
        t,
        [0, SINIR_KALKIS],
        [sheet.collapsedBodyHeight, SINIR_ASGARI_DEGIL],
        Extrapolation.CLAMP,
      ),
      minHeight: interpolate(
        t,
        [0, SINIR_KALKIS],
        [sheet.collapsedBodyHeight, 0],
        Extrapolation.CLAMP,
      ),
      transform: [
        {
          translateY: interpolate(
            t,
            [0, SINIR_KALKIS],
            [-sheet.handleHeight / 2, 0],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });
  const kompaktStili = useAnimatedStyle(() => ({
    opacity: interpolate(index.get(), [0, KOMPAKT_BITIS], [1, 0], Extrapolation.CLAMP),
  }));
  const tamStili = useAnimatedStyle(() => ({
    opacity: interpolate(
      index.get(),
      [TAM_BASLANGIC, TAM_BITIS],
      [TAM_ASGARI_OPAKLIK, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const buyuk = layout === 'large';
  // Özet YALNIZ `compactSubtitle` verilince (boş dize dahil: yükleniyor, yerleşim sabit kalsın);
  // `subtitle`a düşülmez — yer/istasyon kartları kapalıyken yalnız adı gösterir.
  const ozetli = compactSubtitle !== undefined;

  return (
    <Animated.View style={[styles.satir, satirStili, style]}>
      {buyuk ? null : <View style={styles.yan}>{leading}</View>}
      <View style={buyuk ? styles.buyukMetin : styles.ortaMetin}>
        <Animated.View style={[buyuk ? undefined : styles.ortaMetinIci, tamStili]}>
          <Text
            style={
              buyuk ? typeScale.sheetTitle : [typeScale.headline, styles.ortali, styles.ortaBaslik]
            }
            accessibilityRole="header"
            accessibilityLabel={compactSubtitle ? `${title}, ${compactSubtitle}` : undefined}
            numberOfLines={2}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={buyuk ? typeScale.subheadline : [typeScale.subheadline, styles.ortali]}
              numberOfLines={buyuk ? undefined : 1}
            >
              {subtitle}
            </Text>
          ) : null}
        </Animated.View>
      </View>
      <View style={buyuk ? undefined : [styles.yan, styles.sag]}>
        <Kapat onClose={onClose} />
      </View>
      {/* Kompakt başlık SATIR düzeyinde, üstte sabit ve kapalı basamağın 56 pt'lik
            kutusunda ortalı: satır büyürken (yukarıdaki sınır kalkarken) yerinden
            kaymıyor. Ekran okuyucuya çift okunmasın diye gizli. */}
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.kompaktKatman,
          buyuk ? styles.kompaktBuyuk : styles.kompaktOrtali,
          kompaktStili,
        ]}
      >
        <Text
          style={
            buyuk
              ? ozetli
                ? styles.kompaktBaslikOzetli
                : typeScale.sectionTitle
              : [typeScale.headline, styles.ortali, styles.ortaBaslik]
          }
          numberOfLines={1}
          maxFontSizeMultiplier={KOMPAKT_YAZI_CARPANI}
        >
          {title}
        </Text>
        {ozetli ? (
          <Text
            style={[
              buyuk ? typeScale.subheadline : [typeScale.subheadline, styles.ortali],
              styles.kompaktOzet,
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={KOMPAKT_YAZI_CARPANI}
          >
            {compactSubtitle || ' '}
          </Text>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const useStyles = makeStyles((_c, t) => ({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  // Native formSheet'te sistem tutamağı başlığa yapışık duruyordu: üstte nefes payı.
  duranUst: { paddingTop: spacing.md },
  buyukMetin: { flex: 1 },
  yan: { width: HIT_SLOP_MIN, alignItems: 'flex-start' },
  sag: { alignItems: 'flex-end' },
  ortaMetin: { flex: 1, alignItems: 'center' },
  ortaMetinIci: { alignItems: 'center', alignSelf: 'stretch' },
  ortali: { textAlign: 'center' },
  // `t.sectionTitle` ile aynı ölçü; `headline` ile birleşince üstüne yazılıyor.
  ortaBaslik: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: t.sectionTitle.fontWeight,
    letterSpacing: t.sectionTitle.letterSpacing,
  },
  // Satır düzeyinde, üstte sabit; yükseklik kapalı basamağın görünen kutusu.
  kompaktKatman: {
    position: 'absolute',
    top: 0,
    height: sheet.collapsedBodyHeight,
    justifyContent: 'center',
  },
  // Kenar payları: `large` sağında ✕ (36) + boşluk; `centered` iki yanında 44'lük yan kutu + boşluk.
  // Özetli kompakt başlık: 20/24 + özet 15/20 = 44 pt, 56 pt'lik kutuya sığar.
  kompaktBaslikOzetli: { ...t.sectionTitle, lineHeight: 24 },
  // Özet satırı boşken de 20 pt yer tutar: özet yüklenince başlık yerinden oynamasın.
  kompaktOzet: { minHeight: 20 },
  kompaktBuyuk: { left: 0, right: 36 + spacing.md },
  kompaktOrtali: { left: HIT_SLOP_MIN + spacing.md, right: HIT_SLOP_MIN + spacing.md },
}));
