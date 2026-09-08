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
};

/** Bunun altındaki bir sürükleme "dokunma" sayılır, "sürükleme" değil. */
const DOKUNMA_ESIGI = 4;

/**
 * Sürüklenerek açılıp kapanan alt çekmece.
 *
 * `@gorhom/bottom-sheet` + `react-native-reanimated` + `react-native-gesture-
 * handler` yerine React Native'in kendi `Animated` ve `PanResponder`'ı
 * kullanılıyor — üçü de native paket, yani her kurulumda `pod install` +
 * tam bir Xcode derlemesi gerektirir (bu projede tek bir native paket
 * eklemek bile 5-10 dakika sürüyor). Burada ihtiyaç iki durak arasında
 * (kapalı/açık) sürüklenen tek bir panel; `PanResponder` + `Animated` bunun
 * için yeterli ve JS tarafında kalıyor, native derleme gerektirmiyor.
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
}: Props) {
  const kayanMesafe = expandedHeight - peekHeight;

  // Şu anki durumun karşılığı: kapalıyken kayanMesafe kadar aşağıda,
  // açıkken 0. Sürükleme sırasında bu değer canlı güncelleniyor.
  //
  // `useRef(...).current` DEĞİL `useState(() => ...)` — React Compiler'ın
  // `react-hooks/refs` kuralı render sırasında bir ref'in `.current`'ını
  // okumayı hatalı sayıyor (statik analizle "yalnızca bir kez okunuyor"
  // olduğunu kanıtlayamıyor). Değer zaten yalnızca ilk render'da
  // hesaplanmalı ve JSX'te render sırasında okunmalı -- bu da tam olarak
  // `useState`'in tembel başlatıcısının yaptığı şey, `setTranslateY` hiç
  // çağrılmıyor.
  const [translateY] = useState(() => new Animated.Value(expanded ? 0 : kayanMesafe));
  const baslangicRef = useRef(0);
  /** Son olarak BİZİM tetiklediğimiz durum — dışarıdan gelen değişikliği
   *  kendi tetiklediğimizden ayırt etmek için (yoksa iki yönlü senkron
   *  birbirini kovalar). */
  const sonBildirilenRef = useRef(expanded);

  const sonaSar = (acik: boolean, digerTarafaBildir: boolean) => {
    Animated.spring(translateY, {
      toValue: acik ? 0 : kayanMesafe,
      useNativeDriver: true,
      bounciness: 4,
    }).start();
    sonBildirilenRef.current = acik;
    if (digerTarafaBildir) onExpandedChange(acik);
  };

  // Dışarıdan (ör. "arama sonucuna dokunulunca çekmeceyi kapat") `expanded`
  // değişirse animasyonu da oraya taşı. Kendi bildirdiğimiz değişiklik
  // için tekrar tetiklenmesin diye karşılaştırma var.
  useEffect(() => {
    if (expanded !== sonBildirilenRef.current) sonaSar(expanded, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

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
        // 0 (tam açık) ile kayanMesafe (kapalı) arasında sıkıştır — parmak
        // çekmeceyi ekranın dışına ya da yukarı doğru sonsuz taşıramasın.
        translateY.setValue(Math.max(0, Math.min(kayanMesafe, hedef)));
      },
      onPanResponderRelease: (_olay, hareket) => {
        const yatay = Math.abs(hareket.dx);
        const dikey = Math.abs(hareket.dy);

        // Neredeyse hiç hareket yoksa bu bir DOKUNMA'ydı: durumu ters çevir.
        if (yatay < DOKUNMA_ESIGI && dikey < DOKUNMA_ESIGI) {
          sonaSar(!sonBildirilenRef.current, true);
          return;
        }

        // Gerçek bir sürüklemeydi. Hızlı bir savurma varsa yönü esas al;
        // yavaşsa yarı yoldan hangisine yakınsa ona git.
        const suanki = baslangicRef.current + hareket.dy;
        const hizliYukari = hareket.vy < -0.5;
        const hizliAsagi = hareket.vy > 0.5;
        const acik = hizliYukari || (!hizliAsagi && suanki < kayanMesafe / 2);
        sonaSar(acik, true);
      },
    }),
  );

  return (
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
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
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
});
