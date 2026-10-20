import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface, Icon, PressableScale, ProvincePicker, type IconName } from '@/components';
import { useMapPreferences } from '@/hooks';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import { aktifKategori, kategoriCipiEylemi } from '@/utils/sheetPanels';
import type { StationCategory } from '@/types';
import { haritaCamiKoyu } from '@/utils/haritaCami';
import { DOKUNMA_MIN, elevation, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Tone = 'dc' | 'ac' | 'brand';

/** Yığının sayfanın üst kenarından yukarı boşluğu — `MapChrome`'un durum
 *  çipiyle aynı payı kullanır ki ikisi art arda göründüğünde hizalı dursun. */
export const QUICK_FIND_BAR_HEIGHT = 36;

/**
 * Çipin GERÇEK dokunma kutusu (denetim D8). Android'de Material'ın 48dp'si; iOS
 * yapısına dokunulmuyor (36). `hitSlop` burada işe yaramıyor: React Native'de
 * dokunma alanı üst öğenin sınırını aşamıyor ve çipin üst öğeleri (cam yüzey,
 * yatay `ScrollView`) 36 yüksekliğinde — 2026-09-28'de emülatörde çipin 12 px
 * üstüne dokunmak hiçbir şey yapmadı. Bu yüzden kutu düzende büyütülüyor.
 */
const ANDROID = Platform.OS === 'android';
const CIP_KUTU = ANDROID ? Math.max(QUICK_FIND_BAR_HEIGHT, DOKUNMA_MIN) : QUICK_FIND_BAR_HEIGHT;
/** Kutu görünür çipten kenar başına bu kadar taşıyor; şerit bu kadar yukarı alınır ki çip yerinde kalsın. */
const CIP_KUTU_PAYI = (CIP_KUTU - QUICK_FIND_BAR_HEIGHT) / 2;

/**
 * Harita üstünde yüzen "Hızlı Bul" şeridi (V2): eskiden `HomePanel`
 * içindeydi (sayfayı kaydırmadan görünmüyordu — 1-2 dokunuş hedefine ters).
 * Artık ekranın en üstünde, sayfa hangi basamakta olursa olsun her zaman
 * görünür. `MapChrome`'un durum çipi bu şeridin ALTINA kayar (`MapChrome`
 * kendi `topOffset`'ini alır) — ikisi üst üste binmesin.
 *
 * İl/İlçe çipi `HomeContext.provinceFilter`'ı değiştirir; bu seçim
 * `StationListPanel`'in kendi "Konum" çipiyle PAYLAŞILIR (bkz. o dosyanın
 * yorumu). Seçimden hemen sonra listeyi açıyoruz — süzgeci değiştirip
 * sonucu görmemek kullanıcıyı "çalışmadı mı?" diye düşündürür.
 */
export default function QuickFindBar() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useSheet();
  const { provinceFilter, setProvinceFilter } = useHome();
  const [ilPickerAcik, setIlPickerAcik] = useState(false);
  // Uydu/hibritte cam koyu + yazı açık: koyu görüntüde (deniz) koyulaşan camın
  // üstünde koyu yazı kayboluyordu (`haritaCamiKoyu`).
  const mapType = useMapPreferences((s) => s.mapType);
  const koyu = haritaCamiKoyu(mapType);

  // Aç/kapa: aktif çipe tekrar dokunmak filtreyi kaldırır (`kategoriCipiEylemi`).
  // Aktiflik harita süzgeciyle aynı kaynaktan — üstteki kategori paneli.
  const aktif = aktifKategori(state);
  const kategoriDegistir = (category: StationCategory) =>
    dispatch(kategoriCipiEylemi(state, category));

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.kap, { top: insets.top + spacing.xs - CIP_KUTU_PAYI }]}
        contentContainerStyle={styles.icerik}
      >
        {/* DC / HPC / AC: filtre sayfasıyla aynı kısa adlar (denetim D12; karar 2026-09-29). */}
        <Chip
          icon="bolt"
          label="DC"
          erisimEtiketi="DC hızlı şarj"
          koyu={koyu}
          tone="dc"
          aktif={aktif === 'dc'}
          onPress={() => kategoriDegistir('dc')}
        />
        <Chip
          icon="bolt"
          label="HPC"
          erisimEtiketi="HPC ultra hızlı şarj"
          koyu={koyu}
          tone="brand"
          aktif={aktif === 'hpc'}
          onPress={() => kategoriDegistir('hpc')}
        />
        <Chip
          icon="plug"
          label="AC"
          erisimEtiketi="AC şarj"
          koyu={koyu}
          tone="ac"
          aktif={aktif === 'ac'}
          onPress={() => kategoriDegistir('ac')}
        />
        <Chip
          icon="building"
          label={
            provinceFilter
              ? [provinceFilter.province, ...provinceFilter.districts].join(' · ')
              : 'İl/İlçe'
          }
          koyu={koyu}
          tone="brand"
          onPress={() => setIlPickerAcik(true)}
        />
      </ScrollView>

      <ProvincePicker
        visible={ilPickerAcik}
        onClose={() => setIlPickerAcik(false)}
        value={provinceFilter}
        onChange={(next) => {
          setProvinceFilter(next);
          dispatch({ type: 'push', panel: { kind: 'stationList' } });
        }}
      />
    </>
  );
}

function Chip({
  icon,
  label,
  erisimEtiketi,
  tone,
  aktif,
  koyu,
  onPress,
}: {
  icon: IconName;
  label: string;
  /** Ekran okuyucu adı; kısa etiket ("DC") tek başına anlamsız kalıyor. Yoksa `label`. */
  erisimEtiketi?: string;
  tone: Tone;
  /**
   * Aç/kapa çipi mi ve şu an açık mı? Verilirse çip "seçilebilir" olarak
   * duyurulur; açıkken cam yerine KENDİ anlam rengiyle dolar (DC turuncu, AC
   * teal — renk burada da anlam taşıyor), ikon ve yazı beyaz. `undefined`:
   * aç/kapa değil (İl/İlçe bir seçici açar).
   */
  aktif?: boolean;
  /** Koyu cam + açık yazı (uydu/hibrit harita). Aktif (dolu) çipte yazı zaten beyaz. */
  koyu: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  const renk: Record<Tone, string> = { dc: colors.dc, ac: colors.ac, brand: colors.brand };
  const dolguRengi: Record<Tone, string> = { ...renk, brand: colors.brandFill };
  // Çip sabit yükseklikte (36): erişilebilirlik boyutlarında yazı dışarı taşıp
  // alttan kesiliyordu (denetim D10). Ölçek 1.3'te sınırlı.
  const icerik = (
    <>
      <Icon name={icon} size={15} color={aktif ? colors.onInk : renk[tone]} />
      <Text
        style={[styles.chipMetni, koyu && styles.chipMetniKoyu, aktif && styles.chipMetniAktif]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </Text>
    </>
  );

  const erisim = {
    accessibilityRole: 'button',
    accessibilityLabel: erisimEtiketi ?? label,
    // Aç/kapa çiplerinde durum ekran okuyucuya da söylenir ("seçili").
    accessibilityState: aktif === undefined ? undefined : { selected: aktif },
  } as const;
  const dolgu = aktif
    ? [styles.chip, styles.chipDolu, { backgroundColor: dolguRengi[tone] }]
    : null;

  if (ANDROID) {
    // Dış kutu dokunulan alan (48dp, şeffaf); içindeki 36dp'lik cam çip yalnız
    // görsel. Ripple kutunun pill şeklinde — çipten 6dp taşan hafif bir hale.
    return (
      <PressableScale feedback="icon" {...erisim} onPress={onPress} style={styles.chipKutu}>
        {dolgu ? (
          <View style={dolgu} pointerEvents="none">
            <View style={styles.chipIcerik}>{icerik}</View>
          </View>
        ) : (
          <GlassSurface
            radius={radius.pill}
            strong
            koyu={koyu}
            style={styles.chip}
            pointerEvents="none"
          >
            <View style={styles.chipIcerik}>{icerik}</View>
          </GlassSurface>
        )}
      </PressableScale>
    );
  }

  const dokunma = (
    <PressableScale feedback="icon" {...erisim} onPress={onPress} style={styles.chipIcerik}>
      {icerik}
    </PressableScale>
  );
  return dolgu ? (
    <View style={dolgu}>{dokunma}</View>
  ) : (
    <GlassSurface radius={radius.pill} strong koyu={koyu} style={styles.chip}>
      {dokunma}
    </GlassSurface>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { position: 'absolute', left: 0, right: 0 },
  icerik: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  chip: { height: QUICK_FIND_BAR_HEIGHT },
  chipKutu: { height: CIP_KUTU, justifyContent: 'center', borderRadius: radius.pill },
  chipIcerik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: QUICK_FIND_BAR_HEIGHT,
    paddingHorizontal: spacing.md,
  },
  // Aktif çip: cam yerine opak anlam rengi; gölge cam çiplerle aynı yükseklikte dursun.
  chipDolu: { borderRadius: radius.pill, borderCurve: 'continuous', ...elevation.floating },
  chipMetni: { ...t.footnote, color: c.ink, fontWeight: '600' },
  chipMetniKoyu: { color: c.onInk },
  chipMetniAktif: { color: c.onInk },
}));
