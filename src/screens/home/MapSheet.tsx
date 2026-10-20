import { useEffect, useRef, useState } from 'react';
import { Keyboard, View } from 'react-native';
import BottomSheet, { useBottomSheetSpringConfigs } from '@gorhom/bottom-sheet';
import Animated, {
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { SheetBackground, SheetHeaderIndexContext, useSheetIcerikYuksekligi } from '@/components';
import {
  DETENT_INDEX,
  INDEX_DETENT,
  panelKey,
  sayfaAnimasyonuBasladi,
  sayfaDegistiBildirimi,
  sayfaErkenBildirimi,
  type PanelEntry,
} from '@/utils/sheetPanels';
import { SHEET_HANDLE_HEIGHT, useSheet } from '@/screens/home/SheetContext';
import { motion, sheet } from '@/theme';
import { makeStyles } from '@/theme/useTheme';
import type { ReactNode } from 'react';

/** Apple'ın ince tutamaç çubuğu — varsayılan gorhom tutamacından kısa ve silik. */
function Tutamac() {
  const styles = useStyles();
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
  const styles = useStyles();
  const { top, dispatch, metrics, animatedIndex, animatedPosition } = useSheet();
  const sayfaRef = useRef<BottomSheet>(null);
  const yayAyari = useBottomSheetSpringConfigs(motion.sheetSpring);

  // İçerik zeminle birlikte daralıp genişler (Apple: kapsülde arama kutusu
  // içeride, büyük sayfada kenara yakın). Yalnız panel kabının yan boşluğu
  // animasyonlu — liste satırları kendi sabit boşluklarını tutuyor.
  //
  // Yükseklik de zeminin GÖRÜNEN yüksekliğine kırpılıyor (`useSheetIcerikYuksekligi`,
  // `SheetBackground`'ın zeminiyle AYNI kaynaktan): gorhom'un kabı büyük basamak
  // boyunda, içerik aksi hâlde zeminin yuvarlak alt kenarının altındaki yüzme
  // boşluğuna taşıyordu (Apple'da kartın kenarında kesiliyor) — bu hesap eskiden
  // burada AYRI çıkarılıyordu, `SheetBackground`'la elle aynı tutulması gerekiyordu.
  const icerikYuksekligi = useSheetIcerikYuksekligi({ animatedIndex, animatedPosition });
  const icerikStili = useAnimatedStyle(() => ({
    paddingHorizontal: interpolate(
      animatedIndex.get(),
      [0, 1, 2],
      [sheet.contentInset.collapsed, sheet.contentInset.medium, sheet.contentInset.large],
      Extrapolation.CLAMP,
    ),
    height: icerikYuksekligi.get(),
  }));

  // Sayfanın en son bildirdiği basamak. Kullanıcı sürükleyip bıraktığında
  // `onChange` reducer'a yazıyor; reducer'dan dönen aynı basamağı sayfaya
  // tekrar `snapToIndex` ile göndermek, bitmekte olan yay animasyonunu yarıda
  // kesebiliyordu — yalnız gerçekten farklıysa gönderiyoruz.
  const bildirilenRef = useRef<number>(DETENT_INDEX[top.detent]);
  const hedef = DETENT_INDEX[top.detent];
  // Programla gönderilen, henüz varılmamış hedef (bkz. `sayfaDegistiBildirimi`):
  // beklerken gelen uyuşmayan `onChange` önceki animasyonun gecikmiş sonucu.
  const bekleyenRef = useRef<number | null>(null);
  useEffect(() => {
    if (bildirilenRef.current === hedef) return;
    bildirilenRef.current = hedef;
    bekleyenRef.current = hedef;
    sayfaRef.current?.snapToIndex(hedef);
  }, [hedef]);
  // `index` prop'u YALNIZ ilk açılış için: sonraki basamaklar `snapToIndex`le.
  // İkisi birden verilince reducer'a sızan eski bir basamak `index` üzerinden
  // gorhom'a geri dönüp süren animasyonu iptal ediyordu (sayfa küçükte takılı).
  const [ilkIndex] = useState(hedef);

  return (
    <BottomSheet
      ref={sayfaRef}
      index={ilkIndex}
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
      onAnimate={(kaynakIndex, hedefIndex) => {
        // Sayfa daha alçak basamağa iniyor: açık klavye inmeli. Arama panelinde
        // sayfayı aşağı çekince klavye açık kalıp küçük sayfanın üstünü örtüyordu;
        // gorhom'un `enableBlurKeyboardOnGesture`'ı Android'de bunu yapmadı (klavye
        // durumunu kendi takip ediyor), bu yüzden burada açıkça kapatılıyor
        // (kararlar.md, 2026-10-10). Klavye yoksa zararsız.
        if (hedefIndex < kaynakIndex) Keyboard.dismiss();
        bekleyenRef.current = sayfaAnimasyonuBasladi(bekleyenRef.current, hedefIndex);
        // Kullanıcı sürükleyip bıraktı: hedefi animasyon BAŞLARKEN bildir ki
        // harita payı sayfayla birlikte kaysın (bkz. `sayfaErkenBildirimi`).
        const erken = sayfaErkenBildirimi(bekleyenRef.current, bildirilenRef.current, hedefIndex);
        if (erken === null) return;
        bildirilenRef.current = erken;
        dispatch({ type: 'setDetent', detent: INDEX_DETENT[erken] });
      }}
      onChange={(i) => {
        if (i < 0) return;
        const karar = sayfaDegistiBildirimi(bekleyenRef.current, i);
        bekleyenRef.current = karar.bekleyen;
        if (!karar.kabul) return;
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
          <SheetHeaderIndexContext.Provider value={animatedIndex}>
            {renderPanel(top)}
          </SheetHeaderIndexContext.Provider>
        </Animated.View>
      </Animated.View>
    </BottomSheet>
  );
}

const useStyles = makeStyles((c) => ({
  tutamacAlani: {
    height: SHEET_HANDLE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tutamac: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.inkMuted,
    opacity: 0.45,
  },
  panel: { flex: 1 },
  kirpik: { overflow: 'hidden' },
}));
