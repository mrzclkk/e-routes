import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing, type as typeScale } from '@/theme';
import type { ReactNode } from 'react';

type Props = {
  /** Kapalıyken görünen yükseklik — tutamaç + özet satırı sığacak kadar. */
  peekHeight: number;
  /** Tam açıkken görünen yükseklik. */
  expandedHeight: number;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** Kapalıyken de görünen özet metni (ör. "12 istasyon yakında"). */
  peekLabel: string;
  /** Yalnızca açıkken anlamlı olan, kaydırılabilir gövde. */
  children: ReactNode;
  style?: ViewStyle;
  /**
   * Verilirse çekmece "peek"in de ALTINA sürüklenip küçük bir tutamaç
   * şeridine kadar küçülebiliyor — harita ekranının tamamını görmek isteyen
   * kullanıcı için (kullanıcı geri bildirimi: "çekmeceyi aşağıya da
   * kaydırabilelim"). Verilmezse eski iki basamaklı davranış (peek/açık)
   * DEĞİŞMEDEN kalıyor — `NavScreen`/`RoutePlanSheet` bunu vermiyor.
   */
  onMinimizedChange?: (minimized: boolean) => void;
  /** `onMinimizedChange` verildiğinde dışarıdan kontrol edilen küçültme durumu. */
  minimized?: boolean;
  /** Küçültülmüş hâldeki yükseklik — yalnız tutamaç görünsün diye dar. */
  minimizedHeight?: number;
  /**
   * Çekmecenin ÜST kenarının hemen üstünde, çekmeceyle 1:1 hareket eden
   * (sürükleme sırasında da, spring bitişini beklemeden) yüzen alan. Harita
   * kontrolleri (`MapControls`) buraya konur — çağıran ekranın kendi
   * `marginBottom`/`bottom` hesabı ve `!expanded` koşuluyla gizleme/gösterme
   * mantığı kalkıyor, ışınlanma yerine sürekli takip geliyor.
   * Sağa yaslı, `spacing.lg` sağ + `spacing.md` alt boşlukla (üç ekranda da
   * aynı yerleşimdi, buraya taşındı). Boş bırakılırsa hiçbir şey render
   * edilmez.
   */
  aboveSlot?: ReactNode;
  /**
   * Çekmeceyi geçici olarak verilen piksel yüksekliğe oturtur (ör. seçili
   * istasyon detay kartı kadar) — normal `acik`/`peek`/`min` basamaklarından
   * BAĞIMSIZ bir geçici durum. `null`/`undefined` olunca son basamağa
   * (`expanded`/`minimized` neyi söylüyorsa) geri döner. Sürükleme bu sırada
   * kapatılmıyor: kullanıcı sürüklerse en yakın normal basamağa oturur —
   * snap kendiliğinden iptal olur, bu bilinçli bir basitleştirme.
   */
  snapHeight?: number | null;
};

/** Bunun altındaki bir sürükleme "dokunma" sayılır, "sürükleme" değil. */
const DOKUNMA_ESIGI = 4;

/**
 * `minimizedHeight` verilmezse varsayılan: `tutamacAlani`nın TAMAMI —
 * üst/alt boşluk + tutamaç + peek satırı (etiket + ok). Yalnız çıplak
 * tutamaç bırakmak (`peekLabel` gizlenip yalnız bir çubuk kalması) içeriği
 * anlamsızlaştırıyordu; kullanıcı geri bildirimi: "'58 istasyon yakında'
 * yazısı görünecek şekilde olsun, maksimum bu kadar küçülsün". Değerler
 * `tutamacAlani`/`peekSatiri` stilleriyle senkron tutulmalı — biri
 * değişirse öteki de değişmeli.
 *
 * Çağıran taraf (MapScreen) küçültülmüş hâlin görünür yüksekliğini bu
 * değerden okuyabilsin diye dışa açık.
 */
export const MINIMIZED_HEIGHT_DEFAULT =
  spacing.md * 2 /* tutamacAlani üst+alt boşluk */ +
  4 /* tutamaç yüksekliği */ +
  spacing.xs /* tutamaç–peek satırı arası boşluk */ +
  typeScale.small.lineHeight; /* peek satırının çekirdek yüksekliği */

/** Çekmecenin durabileceği üç basamak. `min` yalnız `onMinimizedChange` verilince var. */
type Durum = 'acik' | 'peek' | 'min';

/**
 * Sürüklenerek açılıp kapanan alt çekmece.
 *
 * `@gorhom/bottom-sheet` + `react-native-reanimated` + `react-native-gesture-
 * handler` yerine React Native'in kendi `Animated` ve `PanResponder`'ı
 * kullanılıyor — üçü de native paket, yani her kurulumda `pod install` +
 * tam bir Xcode derlemesi gerektirir (bu projede tek bir native paket
 * eklemek bile 5-10 dakika sürüyor). Burada ihtiyaç iki (ya da üç) durak
 * arasında sürüklenen tek bir panel; `PanResponder` + `Animated` bunun için
 * yeterli ve JS tarafında kalıyor, native derleme gerektirmiyor.
 *
 * Sürükleme YALNIZCA tutamaç şeridine bağlı, gövdeye değil — aksi hâlde
 * listeyi kaydırmakla çekmeceyi sürüklemek birbirine karışırdı. Tutamaca
 * dokunmak (sürüklemeden bırakmak) da açıp kapatıyor — sürüklemeyi
 * hassas bulan/beceremeyen kullanıcı için ikinci bir yol.
 *
 * Performans notu: `height` değil `translateY` animasyonu kullanılıyor
 * (native driver'la çalışabiliyor, `height` çalışamıyor) — sabit yükseklikli
 * bir kap, kapalıyken kendi boyunun bir kısmı kadar aşağı kaydırılıyor.
 */
export default function BottomDrawer({
  peekHeight,
  expandedHeight,
  expanded,
  onExpandedChange,
  peekLabel,
  children,
  style,
  onMinimizedChange,
  minimized = false,
  minimizedHeight = MINIMIZED_HEIGHT_DEFAULT,
  aboveSlot,
  snapHeight,
}: Props) {
  // `onMinimizedChange` verilmemişse üçüncü basamak hiç yok -- eski çağıranlar
  // (NavScreen, RoutePlanSheet) davranışı değişmeden aynı iki basamakta kalıyor.
  const minimizeEtkin = typeof onMinimizedChange === 'function';

  const yPeek = expandedHeight - peekHeight;
  const yMin = expandedHeight - minimizedHeight;

  function yOf(durum: Durum): number {
    if (durum === 'acik') return 0;
    if (durum === 'min') return yMin;
    return yPeek;
  }

  const baslangicDurumu: Durum = minimizeEtkin && minimized ? 'min' : expanded ? 'acik' : 'peek';

  // Şu anki durumun karşılığı: `yOf(baslangicDurumu)` kadar aşağıda.
  // Sürükleme sırasında bu değer canlı güncelleniyor.
  //
  // `useRef(...).current` DEĞİL `useState(() => ...)` — React Compiler'ın
  // `react-hooks/refs` kuralı render sırasında bir ref'in `.current`'ını
  // okumayı hatalı sayıyor (statik analizle "yalnızca bir kez okunuyor"
  // olduğunu kanıtlayamıyor). Değer zaten yalnızca ilk render'da
  // hesaplanmalı ve JSX'te render sırasında okunmalı -- bu da tam olarak
  // `useState`'in tembel başlatıcısının yaptığı şey, `setTranslateY` hiç
  // çağrılmıyor.
  const [translateY] = useState(
    () =>
      new Animated.Value(snapHeight != null ? expandedHeight - snapHeight : yOf(baslangicDurumu)),
  );
  const baslangicRef = useRef(0);
  /** Son olarak BİZİM tetiklediğimiz durum — dışarıdan gelen değişikliği
   *  kendi tetiklediğimizden ayırt etmek için (yoksa iki yönlü senkron
   *  birbirini kovalar). */
  const sonBildirilenRef = useRef<Durum>(baslangicDurumu);
  /** `snapHeight` bir önceki render'da aktif miydi — null'a dönünce (snap
   *  bitince) durum ETİKETİ değişmemiş olsa bile (ör. hep 'peek'te kaldı)
   *  görsel konum snap'ten geri çekilmeli; salt durum karşılaştırması bunu
   *  YAKALAMAZ, bu yüzden ayrı bir bayrak gerekiyor. */
  const snapliydiRef = useRef(snapHeight != null);

  const sonaSar = (durum: Durum, digerTarafaBildir: boolean) => {
    Animated.spring(translateY, {
      toValue: yOf(durum),
      useNativeDriver: true,
      bounciness: 4,
    }).start();
    sonBildirilenRef.current = durum;
    if (digerTarafaBildir) {
      onExpandedChange(durum === 'acik');
      onMinimizedChange?.(durum === 'min');
    }
  };

  // Dışarıdan (ör. "arama sonucuna dokunulunca çekmeceyi kapat") `expanded`/
  // `minimized` değişirse animasyonu da oraya taşı. Kendi bildirdiğimiz
  // değişiklik için tekrar tetiklenmesin diye karşılaştırma var.
  //
  // `snapHeight` bunun ÜSTÜNE biniyor: aktifken normal basamak hesabını
  // atlayıp doğrudan o yüksekliğe gidiyoruz. `null` olunca (snap bittiğinde)
  // son basamağa dönüyoruz -- `snapliydiRef` sayesinde durum ETİKETİ hiç
  // değişmemiş olsa bile (çekmece snap boyunca mantıken hep 'peek' kaldıysa)
  // görsel konum snap'ten geri çekiliyor; salt `disaridanDurum !== ...`
  // karşılaştırması bu durumu YAKALAMAZDI.
  const disaridanDurum: Durum = minimizeEtkin && minimized ? 'min' : expanded ? 'acik' : 'peek';
  useEffect(() => {
    if (snapHeight != null) {
      snapliydiRef.current = true;
      Animated.spring(translateY, {
        toValue: expandedHeight - snapHeight,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
      return;
    }
    if (disaridanDurum !== sonBildirilenRef.current || snapliydiRef.current) {
      sonaSar(disaridanDurum, false);
    }
    snapliydiRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disaridanDurum, snapHeight, expandedHeight]);

  // React Compiler'ın `react-hooks/refs` kuralı, `PanResponder.create`e
  // verilen kapanışların içinde ref'e dokunulmasını "render sırasında ref
  // okunabilir" diye işaretliyor -- oysa bu kapanışlar yalnızca dokunma
  // olayları GERÇEKLEŞTİĞİNDE (render'dan çok sonra) çalışıyor, RN'in
  // `PanResponder` API'si zaten tam olarak bu şekilde kullanılıyor
  // (resmi dokümantasyondaki örnek de aynı deseni kullanıyor). Kural React
  // DOM'daki paternler için yazılmış, bu klasik native jest API'siyle
  // uyuşmuyor; bu yüzden kapsamlı biçimde kapatılıyor.
  // eslint-disable-next-line react-hooks/refs
  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_olay, hareket) => Math.abs(hareket.dy) > DOKUNMA_ESIGI,
      onPanResponderGrant: () => {
        translateY.stopAnimation((deger) => {
          baslangicRef.current = deger;
        });
      },
      onPanResponderMove: (_olay, hareket) => {
        const hedef = baslangicRef.current + hareket.dy;
        // 0 (tam açık) ile en alt basamak arasında sıkıştır — parmak
        // çekmeceyi ekranın dışına ya da yukarı doğru sonsuz taşıramasın.
        // Küçültme kapalıysa alt sınır `yPeek` (eski davranış), açıksa `yMin`.
        const altSinir = minimizeEtkin ? yMin : yPeek;
        translateY.setValue(Math.max(0, Math.min(altSinir, hedef)));
      },
      onPanResponderRelease: (_olay, hareket) => {
        const yatay = Math.abs(hareket.dx);
        const dikey = Math.abs(hareket.dy);

        // Neredeyse hiç hareket yoksa bu bir DOKUNMA'ydı: bir üst basamağa
        // çık (min → peek → açık → peek); küçültme kapalıyken bu iki
        // basamak arasında eski toggle'la birebir aynı.
        if (yatay < DOKUNMA_ESIGI && dikey < DOKUNMA_ESIGI) {
          const suanki = sonBildirilenRef.current;
          const sonraki: Durum = suanki === 'min' ? 'peek' : suanki === 'peek' ? 'acik' : 'peek';
          sonaSar(sonraki, true);
          return;
        }

        // Gerçek bir sürüklemeydi. Geçerli basamakların (küçültme kapalıysa
        // yalnız açık/peek) EN YAKININA git; hızlı bir savurma varsa o
        // yöndeki komşu basamağa zıpla (mevcut konumdan bağımsız olarak).
        //
        // İki basamaklı (eski) durumda bu, `suankiY < yPeek/2` eşiğiyle
        // birebir aynı sonucu veriyor -- iki noktaya en yakın olanı seçmek
        // matematiksel olarak orta noktada eşik koymakla özdeş.
        const suankiY = baslangicRef.current + hareket.dy;
        const hizliYukari = hareket.vy < -0.5;
        const hizliAsagi = hareket.vy > 0.5;
        const basamaklar: { durum: Durum; y: number }[] = minimizeEtkin
          ? [
              { durum: 'acik', y: 0 },
              { durum: 'peek', y: yPeek },
              { durum: 'min', y: yMin },
            ]
          : [
              { durum: 'acik', y: 0 },
              { durum: 'peek', y: yPeek },
            ];

        let hedefDurum: Durum;
        if (hizliYukari) {
          const yukaridakiler = basamaklar.filter((b) => b.y < suankiY - 1);
          hedefDurum =
            yukaridakiler.length > 0
              ? yukaridakiler.reduce((a, b) => (b.y > a.y ? b : a)).durum
              : 'acik';
        } else if (hizliAsagi) {
          const asagidakiler = basamaklar.filter((b) => b.y > suankiY + 1);
          hedefDurum =
            asagidakiler.length > 0
              ? asagidakiler.reduce((a, b) => (b.y < a.y ? b : a)).durum
              : basamaklar[basamaklar.length - 1].durum;
        } else {
          hedefDurum = basamaklar.reduce((a, b) =>
            Math.abs(b.y - suankiY) < Math.abs(a.y - suankiY) ? b : a,
          ).durum;
        }
        sonaSar(hedefDurum, true);
      },
    }),
  );

  return (
    <>
      {/* Çekmecenin üstünde yüzen alan — AYNI `translateY`'i paylaşıyor, bu
          yüzden sürükleme sırasında bile ışınlanmadan birebir takip ediyor.
          `bottom: expandedHeight` çekmecenin dönüşümsüz üst kenarına
          sabitliyor; transform ikisini birlikte kaydırıyor.
          `pointerEvents="box-none"` olmadan bu tam genişlikteki (görünmez)
          kutu, sağındaki/solundaki boş alanda haritanın dokunuşlarını
          yutardı. */}
      {aboveSlot ? (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.aboveSlot, { bottom: expandedHeight, transform: [{ translateY }] }]}
        >
          {aboveSlot}
        </Animated.View>
      ) : null}
      <Animated.View
        style={[styles.kap, { height: expandedHeight, transform: [{ translateY }] }, style]}
      >
        <View {...panResponder.panHandlers} style={styles.tutamacAlani}>
          <View style={styles.tutamac} />
          <View style={styles.peekSatiri}>
            <Text style={styles.peekMetni}>{peekLabel}</Text>
            <MaterialCommunityIcons
              name={expanded ? 'chevron-down' : 'chevron-up'}
              size={16}
              color={colors.inkSoft}
            />
          </View>
        </View>
        <View style={styles.govde}>{children}</View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  kap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    // Üst köşeler yuvarlak (istenen görsel bu) ama GÖLGE YOK: `elevation.floating`
    // haritanın üzerinde ayrık duran bir kart izlenimi veriyordu. Yalnızca ince
    // bir üst çizgi var, panel haritaya yapışık bir sayfa gibi duruyor.
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderCurve: 'continuous',
    borderTopWidth: 1,
    borderColor: colors.line,
    // Liste içeriği panelin dışına taşmasın.
    overflow: 'hidden',
  },
  tutamacAlani: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  tutamac: { width: 36, height: 4, borderRadius: radius.pill, backgroundColor: colors.line },
  peekSatiri: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  peekMetni: { ...typeScale.small, color: colors.inkSoft, fontWeight: '600' },
  govde: { flex: 1 },
  /**
   * Üç harita ekranında da (Map/Route/Nav) aynı yerleşimdi (`right:
   * spacing.lg, bottom: <peek> + spacing.md`) — tek yere toplandı. `bottom`
   * render sırasında (`expandedHeight`'e göre) satır içi stille eziliyor.
   */
  aboveSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'flex-end',
    paddingRight: spacing.lg,
    paddingBottom: spacing.md,
  },
});
