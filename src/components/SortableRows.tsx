import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Icon from '@/components/Icon';
import { HIT_SLOP_MIN, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';
import { uniqueKeys } from '@/utils/reorder';

/** Ölçüm gelene kadarki satır yüksekliği (`ListRow.minHeight`). */
const VARSAYILAN_YUKSEKLIK = 52;
/** Tutamaç görünüşü satırı şişirmesin diye kısa; dokunma alanı `hitSlop` ile 44pt'ye tamamlanıyor. */
export const TUTAMAC_YUKSEKLIGI = 32;
/** Tutamacın genişliği — satırın `trailing`'inde bu kadar boş yer bırakılmalı. */
export const TUTAMAC_GENISLIGI = HIT_SLOP_MIN;
const KAYMA_SURESI = 160;
const BIRAKMA_SURESI = 140;
const ANAHTAR_AYRACI = '\u0001';

const tikTitresimi = () => void Haptics.selectionAsync().catch(() => undefined);
const tutmaTitresimi = () =>
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

type Props<T> = {
  data: readonly T[];
  keyOf: (item: T) => string;
  /** Erişilebilirlik adı ("Kocaeli sırasını değiştir"). */
  labelOf: (item: T) => string;
  /** `false`: sürükleme kapalı, tutamaç çizilmez (tek satır, varış yok). */
  enabled?: boolean;
  /** Bırakılınca: `from` sıradaki satır `to` sırasına taşındı. Sıralamayı çağıran uygular. */
  onMove: (from: number, to: number) => void;
  /**
   * Tutamacın sağ kenarının satırın sağ kenarından uzaklığı. Tutamaç satırın
   * İÇİNDE değil, üstüne biner (kardeş katman): satır dokunulabilirse
   * (`ListRow.onPress`) tutamağa dokunuş satıra sızmasın ve ekran okuyucu
   * ikisine ayrı ayrı gidebilsin. Satırın `trailing`'inde `TUTAMAC_GENISLIGI`
   * kadar boşluk bırakmak çağıranın işi.
   */
  handleInset: number;
  renderRow: (item: T, index: number) => ReactNode;
  /** `ListSection` her çocuğa verir; kullanılmıyor. */
  first?: boolean;
};

/**
 * Tutamaçtan sürüklenerek sıralanan satırlar — Google/Apple Haritalar'ın yol
 * tarifi durak listesi gibi.
 *
 * Neden elle yazıldı: hazır sürükle-bırak listeleri `FlatList` ister ve
 * çekmecenin kaydırmasıyla çakışır; burada birkaç satır var, yükseklik sabit.
 *
 * Nasıl çalışıyor: satırlar akışta değil, hepsi `position: absolute` ve
 * yerleri TEK bir paylaşılan değerden (`order`, anahtarların görsel sırası)
 * geliyor. Sürüklerken `order` UI iş parçacığında anında güncelleniyor,
 * diğer satırlar yeni yerlerine kayıyor; bırakınca sürüklenen satır yerine
 * oturuyor ve JS'e yalnız `onMove(from, to)` bildiriliyor. JS tarafı veriyi
 * sıralayınca `order` zaten aynı — görüntü sıçramıyor (satır yerleşimi React
 * sırasına bağlı olsaydı, bırakma anında iki kat kayma olurdu).
 */
export default function SortableRows<T>({
  data,
  keyOf,
  labelOf,
  enabled = true,
  onMove,
  handleInset,
  renderRow,
}: Props<T>) {
  const anahtarlar = uniqueKeys(data.map(keyOf));
  const imza = anahtarlar.join(ANAHTAR_AYRACI);

  // Satır başına ölçülen yükseklik; ortak yükseklik = en büyüğü (yalnız GÜNCEL
  // satırlar sayılır, silinenin eski ölçüsü yüksekliği şişirmez).
  const [olculen, setOlculen] = useState<Record<string, number>>({});
  const satirYuksekligi = Math.max(VARSAYILAN_YUKSEKLIK, ...anahtarlar.map((k) => olculen[k] ?? 0));
  const order = useSharedValue<string[]>(anahtarlar);
  const draggingKey = useSharedValue<string | null>(null);
  const dragTop = useSharedValue(0);
  const startIndex = useSharedValue(0);

  // Veri (durak ekle/kaldır, taşıma sonrası) değişince görsel sıra veriye
  // oturur; sürükleme sürerken dokunulmaz. Sürüklenen satır silinmişse
  // (kaldırma dokunuşu) `draggingKey` takılı kalmasın, yoksa sıra bir daha
  // senkronlanmaz.
  useEffect(() => {
    const yeni = imza === '' ? [] : imza.split(ANAHTAR_AYRACI);
    const surukleyen = draggingKey.get();
    if (surukleyen !== null && !yeni.includes(surukleyen)) draggingKey.set(null);
    if (draggingKey.get() === null) order.set(yeni);
  }, [imza, order, draggingKey]);

  return (
    <View style={{ height: data.length * satirYuksekligi }}>
      {data.map((item, i) => (
        <SortableRow
          key={anahtarlar[i]}
          itemKey={anahtarlar[i]}
          index={i}
          count={data.length}
          label={labelOf(item)}
          enabled={enabled}
          rowHeight={satirYuksekligi}
          handleInset={handleInset}
          order={order}
          draggingKey={draggingKey}
          dragTop={dragTop}
          startIndex={startIndex}
          onMove={onMove}
          onMeasure={(h) =>
            setOlculen((o) =>
              o[anahtarlar[i]] === Math.ceil(h) ? o : { ...o, [anahtarlar[i]]: Math.ceil(h) },
            )
          }
        >
          {renderRow(item, i)}
        </SortableRow>
      ))}
    </View>
  );
}

type RowProps = {
  itemKey: string;
  index: number;
  count: number;
  label: string;
  enabled: boolean;
  rowHeight: number;
  handleInset: number;
  order: SharedValue<string[]>;
  draggingKey: SharedValue<string | null>;
  dragTop: SharedValue<number>;
  startIndex: SharedValue<number>;
  onMove: (from: number, to: number) => void;
  onMeasure: (height: number) => void;
  children: ReactNode;
};

function SortableRow({
  itemKey,
  index,
  count,
  label,
  enabled,
  rowHeight,
  handleInset,
  order,
  draggingKey,
  dragTop,
  startIndex,
  onMove,
  onMeasure,
  children,
}: RowProps) {
  const styles = useStyles();
  const colors = useColors();
  const stil = useAnimatedStyle(() => {
    if (draggingKey.get() === itemKey) {
      // `ListSection` kartı `overflow: hidden`: gölge ve büyütme kırpılırdı. Kaldırılmış
      // his kart İÇİNDE veriliyor: yanlardan içeri alınmış, yuvarlak köşeli vurgu.
      return {
        transform: [{ translateY: dragTop.get() }],
        zIndex: 2,
        backgroundColor: colors.surfaceSunken,
        borderRadius: radius.md,
        marginHorizontal: withTiming(spacing.xs, { duration: 120 }),
      };
    }
    // Henüz `order`'a girmemiş yeni satır (ekleme anı) kendi sırasında başlar.
    const sira = order.get().indexOf(itemKey);
    const yer = (sira < 0 ? index : sira) * rowHeight;
    return {
      transform: [{ translateY: withTiming(yer, { duration: KAYMA_SURESI }) }],
      zIndex: 0,
      backgroundColor: colors.surface,
      borderRadius: 0,
      marginHorizontal: withTiming(0, { duration: 120 }),
    };
  });

  // Tutamak tutulunca arkasında marka tonlu bir daire beliriyor: "yakaladım" geri bildirimi.
  const tutulduStili = useAnimatedStyle(() => ({
    opacity: withTiming(draggingKey.get() === itemKey ? 1 : 0, { duration: 120 }),
  }));

  const surukle = Gesture.Pan()
    .enabled(enabled)
    .maxPointers(1)
    .shouldCancelWhenOutside(false)
    .hitSlop({ vertical: (HIT_SLOP_MIN - TUTAMAC_YUKSEKLIGI) / 2 })
    .onStart(() => {
      'worklet';
      // Başka bir satır sürükleniyorsa (iki parmak) bu tutamak yok sayılır.
      const surukleyen = draggingKey.get();
      if (surukleyen !== null && surukleyen !== itemKey) return;
      const sira = order.get().indexOf(itemKey);
      startIndex.set(sira);
      dragTop.set(sira * rowHeight);
      draggingKey.set(itemKey);
      scheduleOnRN(tutmaTitresimi);
    })
    .onUpdate((e) => {
      'worklet';
      if (draggingKey.get() !== itemKey) return;
      const dizi = order.get();
      const son = dizi.length - 1;
      const ust = Math.min(
        Math.max(startIndex.get() * rowHeight + e.translationY, 0),
        son * rowHeight,
      );
      dragTop.set(ust);
      const hedef = Math.min(Math.max(Math.round(ust / rowHeight), 0), son);
      const simdiki = dizi.indexOf(itemKey);
      if (hedef !== simdiki) {
        const yeni = dizi.slice();
        yeni.splice(simdiki, 1);
        yeni.splice(hedef, 0, itemKey);
        order.set(yeni);
        scheduleOnRN(tikTitresimi);
      }
    })
    // `onEnd`: yalnız gerçekten sürüklenmiş (aktif olmuş) dokunuş için — tutamağa
    // basıp bırakmak (`onFinalize` her dokunuşta çalışır) bırakma animasyonunu
    // ve `onMove`'u ikinci kez tetiklerdi.
    .onEnd(() => {
      'worklet';
      if (draggingKey.get() !== itemKey) return;
      const nereye = order.get().indexOf(itemKey);
      const nereden = startIndex.get();
      dragTop.set(
        withTiming(nereye * rowHeight, { duration: BIRAKMA_SURESI }, (bitti) => {
          'worklet';
          // Animasyon aynı satırın yeniden tutulmasıyla yarıda kesildiyse yeni
          // sürükleme `draggingKey`'i kendisi yönetiyor; yine de bu taşıma JS'e gitmeli.
          if (bitti && draggingKey.get() === itemKey) draggingKey.set(null);
          if (nereden !== nereye) scheduleOnRN(onMove, nereden, nereye);
        }),
      );
    });

  return (
    <Animated.View style={[styles.satir, { height: rowHeight }, stil]}>
      <View onLayout={(e) => onMeasure(e.nativeEvent.layout.height)}>{children}</View>
      {enabled ? (
        <View pointerEvents="box-none" style={[styles.tutamacKatmani, { right: handleInset }]}>
          <GestureDetector gesture={surukle}>
            <View
              accessible
              accessibilityRole="button"
              accessibilityLabel={`${label} sırasını değiştir`}
              accessibilityActions={[
                { name: 'moveUp', label: 'Yukarı taşı' },
                { name: 'moveDown', label: 'Aşağı taşı' },
              ]}
              onAccessibilityAction={(e) => {
                const ad = e.nativeEvent.actionName;
                if (ad === 'moveUp' && index > 0) onMove(index, index - 1);
                if (ad === 'moveDown' && index < count - 1) onMove(index, index + 1);
              }}
              style={styles.tutamac}
            >
              <Animated.View pointerEvents="none" style={[styles.tutulduDaire, tutulduStili]} />
              <Icon name="reorder" size={18} color={colors.inkSoft} />
            </View>
          </GestureDetector>
        </View>
      ) : null}
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  satir: { position: 'absolute', top: 0, left: 0, right: 0 },
  // Satırın üstüne biner, dikeyde ortalı; satırın kendisine dokunuşu engellemez.
  tutamacKatmani: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  tutulduDaire: {
    position: 'absolute',
    width: TUTAMAC_YUKSEKLIGI,
    height: TUTAMAC_YUKSEKLIGI,
    borderRadius: TUTAMAC_YUKSEKLIGI / 2,
    backgroundColor: c.brandSoft,
  },
  tutamac: {
    width: TUTAMAC_GENISLIGI,
    height: TUTAMAC_YUKSEKLIGI,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
