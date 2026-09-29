import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface, Icon, PressableScale, ProvincePicker, type IconName } from '@/components';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import type { StationCategory } from '@/types';
import { colors, DOKUNMA_MIN, radius, spacing, type as typeScale } from '@/theme';

type Tone = 'dc' | 'ac' | 'brand';
const RENK: Record<Tone, string> = { dc: colors.dc, ac: colors.ac, brand: colors.brand };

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
  const insets = useSafeAreaInsets();
  const { dispatch } = useSheet();
  const { provinceFilter, setProvinceFilter } = useHome();
  const [ilPickerAcik, setIlPickerAcik] = useState(false);

  const kategoriAc = (category: StationCategory) =>
    dispatch({ type: 'push', panel: { kind: 'category', category, center: null } });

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
          tone="dc"
          onPress={() => kategoriAc('dc')}
        />
        <Chip
          icon="bolt"
          label="HPC"
          erisimEtiketi="HPC ultra hızlı şarj"
          tone="brand"
          onPress={() => kategoriAc('hpc')}
        />
        <Chip
          icon="plug"
          label="AC"
          erisimEtiketi="AC şarj"
          tone="ac"
          onPress={() => kategoriAc('ac')}
        />
        <Chip
          icon="building"
          label={
            provinceFilter
              ? [provinceFilter.province, ...provinceFilter.districts].join(' · ')
              : 'İl/İlçe'
          }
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
  onPress,
}: {
  icon: IconName;
  label: string;
  /** Ekran okuyucu adı; kısa etiket ("DC") tek başına anlamsız kalıyor. Yoksa `label`. */
  erisimEtiketi?: string;
  tone: Tone;
  onPress: () => void;
}) {
  // Çip sabit yükseklikte (36): erişilebilirlik boyutlarında yazı dışarı taşıp
  // alttan kesiliyordu (denetim D10). Ölçek 1.3'te sınırlı.
  const icerik = (
    <>
      <Icon name={icon} size={15} color={RENK[tone]} />
      <Text style={styles.chipMetni} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </>
  );

  if (ANDROID) {
    // Dış kutu dokunulan alan (48dp, şeffaf); içindeki 36dp'lik cam çip yalnız
    // görsel. Ripple kutunun pill şeklinde — çipten 6dp taşan hafif bir hale.
    return (
      <PressableScale
        feedback="icon"
        accessibilityRole="button"
        accessibilityLabel={erisimEtiketi ?? label}
        onPress={onPress}
        style={styles.chipKutu}
      >
        <GlassSurface radius={radius.pill} strong style={styles.chip} pointerEvents="none">
          <View style={styles.chipIcerik}>{icerik}</View>
        </GlassSurface>
      </PressableScale>
    );
  }

  return (
    <GlassSurface radius={radius.pill} strong style={styles.chip}>
      <PressableScale
        feedback="icon"
        accessibilityRole="button"
        accessibilityLabel={erisimEtiketi ?? label}
        onPress={onPress}
        style={styles.chipIcerik}
      >
        {icerik}
      </PressableScale>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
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
  chipMetni: { ...typeScale.footnote, color: colors.ink, fontWeight: '600' },
});
