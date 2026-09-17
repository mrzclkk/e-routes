import { useEffect, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { useBottomSheetSpringConfigs } from '@gorhom/bottom-sheet';
import Animated, {
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { collapsedBottomGap, SheetBackground } from '@/components';
import { DETENT_INDEX, INDEX_DETENT, panelKey, type PanelEntry } from '@/utils/sheetPanels';
import { SHEET_HANDLE_HEIGHT, useSheet } from '@/screens/home/SheetContext';
import { colors, motion, sheet } from '@/theme';
import type { ReactNode } from 'react';

/** Apple'ın ince tutamaç çubuğu — varsayılan gorhom tutamacından kısa ve silik. */
function Tutamac() {
  return (
    <View style={styles.tutamacAlani}>
      <View style={styles.tutamac} />
    </View>
  );
}

/**
 * V2 ana sayfa (spec K2, K5) — `@gorhom/bottom-sheet` üç basamak: küçük kapsül,
 * orta, büyük. Basamak reducer'da (`sheetPanels`) tutulur; sürükleme reducer'a
 * `onChange` ile yazar, reducer'daki değişiklik (panel açma, harita jesti)
 * sayfaya `snapToIndex` ile gider.
 *
 * Panel geçişi: giren panel 180 ms solarak gelir, çıkan 120 ms'de solar
 * (spec K8). Her panel kendi kaydırma alanını (`BottomSheetScrollView`) getirir.
 */
export default function MapSheet({
  renderPanel,
}: {
  renderPanel: (entry: PanelEntry) => ReactNode;
}) {
  const { top, dispatch, metrics, animatedIndex, animatedPosition } = useSheet();
  const sayfaRef = useRef<BottomSheet>(null);
  const yayAyari = useBottomSheetSpringConfigs(motion.sheetSpring);

  // İçerik zeminle birlikte daralıp genişler (Apple: kapsülde arama kutusu
  // içeride, büyük sayfada kenara yakın). Yalnız panel kabının yan boşluğu
  // animasyonlu — liste satırları kendi sabit boşluklarını tutuyor.
  //
  // Yükseklik de zeminin GÖRÜNEN yüksekliğine kırpılıyor: gorhom'un kabı büyük
  // basamak boyunda, içerik aksi hâlde zeminin yuvarlak alt kenarının altındaki
  // yüzme boşluğuna taşıyordu (Apple'da kartın kenarında kesiliyor).
  const { height: ekranYuksekligi } = useWindowDimensions();
  const altKucuk = collapsedBottomGap(useSafeAreaInsets().bottom);
  const icerikStili = useAnimatedStyle(() => {
    const i = animatedIndex.get();
    const alt = interpolate(
      i,
      [0, 1, 2],
      [altKucuk, sheet.inset.medium, sheet.inset.large],
      Extrapolation.CLAMP,
    );
    return {
      paddingHorizontal: interpolate(
        i,
        [0, 1, 2],
        [sheet.contentInset.collapsed, sheet.contentInset.medium, sheet.contentInset.large],
        Extrapolation.CLAMP,
      ),
      height: Math.max(0, ekranYuksekligi - animatedPosition.get() - alt - SHEET_HANDLE_HEIGHT),
    };
  });

  // Sayfanın en son bildirdiği basamak. Kullanıcı sürükleyip bıraktığında
  // `onChange` reducer'a yazıyor; reducer'dan dönen aynı basamağı sayfaya
  // tekrar `snapToIndex` ile göndermek, bitmekte olan yay animasyonunu yarıda
  // kesebiliyordu — yalnız gerçekten farklıysa gönderiyoruz.
  const bildirilenRef = useRef<number>(DETENT_INDEX[top.detent]);
  const hedef = DETENT_INDEX[top.detent];
  useEffect(() => {
    if (bildirilenRef.current === hedef) return;
    bildirilenRef.current = hedef;
    sayfaRef.current?.snapToIndex(hedef);
  }, [hedef]);

  return (
    <BottomSheet
      ref={sayfaRef}
      index={hedef}
      snapPoints={metrics.snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose={false}
      enableOverDrag={false}
      animatedIndex={animatedIndex}
      animatedPosition={animatedPosition}
      animationConfigs={yayAyari}
      backgroundComponent={SheetBackground}
      handleComponent={Tutamac}
      keyboardBehavior="extend"
      keyboardBlurBehavior="none"
      android_keyboardInputMode="adjustResize"
      onChange={(i) => {
        if (i < 0) return;
        bildirilenRef.current = i;
        dispatch({ type: 'setDetent', detent: INDEX_DETENT[i] });
      }}
    >
      {/* Yan boşluk ANAHTARSIZ dış kapta: `entering` animasyonlu (yeniden monte
          edilen) görünümde animasyonlu stil ilk karede uygulanmıyor, yeni panel
          kenara yapışık açılıyordu. */}
      <Animated.View style={[styles.kirpik, icerikStili]}>
        <Animated.View
          key={panelKey(top.panel)}
          entering={FadeIn.duration(motion.duration.base - 40)}
          exiting={FadeOut.duration(motion.duration.fast - 30)}
          style={styles.panel}
        >
          {renderPanel(top)}
        </Animated.View>
      </Animated.View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  tutamacAlani: {
    height: SHEET_HANDLE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tutamac: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.inkMuted,
    opacity: 0.45,
  },
  panel: { flex: 1 },
  kirpik: { overflow: 'hidden' },
});
