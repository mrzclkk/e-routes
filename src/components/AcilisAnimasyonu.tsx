import { useCallback, useEffect, useState } from 'react';
import { Image, Platform, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  ACILIS,
  LOGO_PT,
  akiciKareSayaci,
  pencereKaymasi,
  pinKutusuPt,
} from '@/components/acilisPlani';
import { colors } from '@/theme';

const LOGO = require('../../assets/acilis-logo.png');
const PIN_KONTUR = require('../../assets/acilis-pin-kontur.png');
const PIN_DOLU = require('../../assets/acilis-pin-dolu.png');

const KUTU = pinKutusuPt();

/** Katman görüntüsü sayısı: hepsi çözülünce native açılış ekranı kapanır. */
const GORUNTU_SAYISI = 3;

interface Props {
  /** Uygulama açılışa hazır (ikon fontu yüklendi, oturum çözüldü). */
  hazir: boolean;
  /** İlk kare (logo, pin) çizime hazır: native açılış ekranı şimdi kapatılabilir. */
  onIlkCizim: () => void;
  /** Çıkış animasyonu bitti: bileşen kaldırılabilir. */
  onBitti: () => void;
}

/**
 * Açılış animasyonu: native açılış ekranındaki logonun BİREBİR devamı; konum
 * pininin içi, uygulama hazırlandıkça alttan yukarı dolar, pin dolunca "pop"
 * yapar ve logo büyüyüp solarak altındaki uygulamayı açar.
 *
 * Dolum gerçek hazırlığa bağlı: `hazir` gelene kadar pin `ilkHedef`'te (%85)
 * bekler, gelince tamamlanır; en az `ilkAsamaMs` sürer (uygulama anında hazır
 * olsa bile logo göz açıp kapayana kadar kaybolmasın, bkz. kararlar.md → "Harita
 * filtreleri + pin/splash iterasyonu"), en çok `zamanAsimiMs` bekler.
 *
 * Animasyon Reanimated ile UI iş parçacığında: altındaki uygulama (harita,
 * oturum) JS'i meşgul ederken dolum akmaya devam eder.
 *
 * Shared value'da `.get()/.set()` kullanılıyor: React Compiler `.value` atamasını
 * hook dönüşünü değiştirmek sayıp işaretliyor (bkz. `PressableScale`).
 */
export default function AcilisAnimasyonu({ hazir, onIlkCizim, onBitti }: Props) {
  const azHareket = useReducedMotion();

  /** 0 = pin boş, 1 = dolu. */
  const ilerleme = useSharedValue(0);
  /** 0..1: pop (pinin dolunca yerine oturması). */
  const pop = useSharedValue(0);
  /** 0 = görünmez, 1 = görünür. Yalnız Android: native ekran boş, logo yumuşak girer. */
  const giris = useSharedValue(Platform.OS === 'android' ? 0 : 1);
  /** 0 = görünür, 1 = tamamen çıkmış. */
  const cikis = useSharedValue(0);

  const [ilkAsamaGecti, setIlkAsamaGecti] = useState(false);
  const [zamanAsimi, setZamanAsimi] = useState(false);
  const [sakin, setSakin] = useState(false);
  const [yuklenen, setYuklenen] = useState(0);
  const [cikiyor, setCikiyor] = useState(false);

  const goruntuHazir = useCallback(() => setYuklenen((n) => n + 1), []);

  // Açılış: dolum başlar, asgari süre ve zaman aşımı sayaçları kurulur.
  useEffect(() => {
    if (Platform.OS === 'android') {
      giris.set(withTiming(1, { duration: ACILIS.girisMs, easing: Easing.out(Easing.quad) }));
    }
    if (azHareket) {
      ilerleme.set(1);
    } else {
      ilerleme.set(
        withTiming(ACILIS.ilkHedef, {
          duration: ACILIS.ilkAsamaMs,
          easing: Easing.out(Easing.quad),
        }),
      );
    }
    const asgari = setTimeout(
      () => setIlkAsamaGecti(true),
      azHareket ? ACILIS.azHareketMinMs : ACILIS.ilkAsamaMs,
    );
    const asimi = setTimeout(() => setZamanAsimi(true), ACILIS.zamanAsimiMs);
    // Görüntüler çözülemese de native açılış ekranı sonsuza dek kalmasın.
    const yedek = setTimeout(onIlkCizim, ACILIS.yedekGostermeMs);
    return () => {
      clearTimeout(asgari);
      clearTimeout(asimi);
      clearTimeout(yedek);
    };
  }, [azHareket, ilerleme, giris, onIlkCizim]);

  // Üç katman da çözülünce (ilk karede logo eksik görünmesin) native ekranı kapat.
  useEffect(() => {
    if (yuklenen >= GORUNTU_SAYISI) onIlkCizim();
  }, [yuklenen, onIlkCizim]);

  const bitirebilir = ilkAsamaGecti && (hazir || zamanAsimi);

  // Hazırlık bitti ama altındaki uygulama (harita, liste) hâlâ kuruluyor olabilir.
  // Çıkışı, kareler akıcı gelmeye başlayınca (veya sınır dolunca) başlat.
  useEffect(() => {
    if (!bitirebilir) return;
    let kare = 0;
    let onceki = 0;
    let akici = 0;
    let iptal = false;
    const sinir = setTimeout(() => setSakin(true), ACILIS.sakinlikSiniriMs);
    const izle = (t: number) => {
      if (iptal) return;
      if (onceki !== 0) akici = akiciKareSayaci(akici, t - onceki);
      onceki = t;
      if (akici >= ACILIS.akiciKareAdedi) {
        setSakin(true);
        return;
      }
      kare = requestAnimationFrame(izle);
    };
    kare = requestAnimationFrame(izle);
    return () => {
      iptal = true;
      cancelAnimationFrame(kare);
      clearTimeout(sinir);
    };
  }, [bitirebilir]);

  useEffect(() => {
    if (!sakin) return;
    const cikisaBasla = () => {
      'worklet';
      scheduleOnRN(setCikiyor, true);
      if (azHareket) {
        cikis.set(
          withTiming(1, { duration: ACILIS.azHareketCikisMs }, (bitti) => {
            if (bitti) scheduleOnRN(onBitti);
          }),
        );
        return;
      }
      pop.set(
        withSequence(
          withTiming(1, { duration: ACILIS.popMs / 2, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: ACILIS.popMs / 2, easing: Easing.in(Easing.quad) }),
        ),
      );
      cikis.set(
        withDelay(
          ACILIS.popMs,
          withTiming(1, { duration: ACILIS.cikisMs, easing: Easing.in(Easing.cubic) }, (bitti) => {
            if (bitti) scheduleOnRN(onBitti);
          }),
        ),
      );
    };
    if (azHareket) {
      cikisaBasla();
      return;
    }
    ilerleme.set(
      withTiming(1, { duration: ACILIS.bitirMs, easing: Easing.out(Easing.cubic) }, (bitti) => {
        if (bitti) cikisaBasla();
      }),
    );
  }, [sakin, azHareket, ilerleme, pop, cikis, onBitti]);

  // Azaltılmış harekette çıkışta büyüme de yok; yalnız solma.
  const cikisOlcek = azHareket ? 1 : ACILIS.cikisOlcek;
  const cikisPinOlcek = azHareket ? 1 : ACILIS.cikisPinOlcek;

  const kokStil = useAnimatedStyle(() => ({
    opacity: interpolate(cikis.get(), [0, 0.7, 1], [1, 0.35, 0]),
  }));
  const icerikStil = useAnimatedStyle(() => ({
    opacity: giris.get(),
    transform: [{ scale: interpolate(cikis.get(), [0, 1], [1, cikisOlcek]) }],
  }));
  const pinStil = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          interpolate(pop.get(), [0, 1], [1, ACILIS.popOlcek]) *
          interpolate(cikis.get(), [0, 1], [1, cikisPinOlcek]),
      },
    ],
  }));
  // Pencere yukarı çıkarken içindeki görüntü AYNI miktarda aşağı iner: görüntü
  // yerinde durur, yalnız kırpma kenarı yükselir (dolum).
  const pencereStil = useAnimatedStyle(() => ({
    transform: [{ translateY: pencereKaymasi(ilerleme.get(), KUTU.height) }],
  }));
  const doluStil = useAnimatedStyle(() => ({
    transform: [{ translateY: -pencereKaymasi(ilerleme.get(), KUTU.height) }],
  }));

  return (
    <Animated.View
      style={[styles.kok, kokStil]}
      pointerEvents={cikiyor ? 'none' : 'auto'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.logo, icerikStil]}>
        <Image source={LOGO} style={styles.tuval} fadeDuration={0} onLoad={goruntuHazir} />
        <Animated.View
          style={[
            styles.pin,
            { left: KUTU.left, top: KUTU.top, width: KUTU.width, height: KUTU.height },
            pinStil,
          ]}
        >
          <Image
            source={PIN_KONTUR}
            style={styles.pinGoruntusu}
            fadeDuration={0}
            onLoad={goruntuHazir}
          />
          <Animated.View style={[styles.pencere, pencereStil]}>
            <Animated.View style={[styles.doldur, doluStil]}>
              <Image
                source={PIN_DOLU}
                style={styles.pinGoruntusu}
                fadeDuration={0}
                onLoad={goruntuHazir}
              />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  kok: {
    ...StyleSheet.absoluteFill,
    // Native açılış ekranı ve logo görseli AÇIK zeminde tasarlı: koyu temada da
    // animasyon açık kalır (tema yüklenmeden önce çizildiği için de tutarlı).
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: LOGO_PT, height: LOGO_PT },
  tuval: { position: 'absolute', left: 0, top: 0, width: LOGO_PT, height: LOGO_PT },
  pin: { position: 'absolute' },
  doldur: { ...StyleSheet.absoluteFill },
  // Görüntülere açık boyut: yalnız `absoluteFill` ile gerçek cihazda görüntü kendi
  // piksel boyutunda (4x büyük) çizildi.
  pinGoruntusu: { position: 'absolute', left: 0, top: 0, width: KUTU.width, height: KUTU.height },
  pencere: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
