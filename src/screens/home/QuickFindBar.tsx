import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface, Icon, PressableScale, ProvincePicker, type IconName } from '@/components';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import type { StationCategory } from '@/types';
import { colors, dokunmaPayi, radius, spacing, type as typeScale } from '@/theme';

type Tone = 'dc' | 'ac' | 'brand';
const RENK: Record<Tone, string> = { dc: colors.dc, ac: colors.ac, brand: colors.brand };

/** Yığının sayfanın üst kenarından yukarı boşluğu — `MapChrome`'un durum
 *  çipiyle aynı payı kullanır ki ikisi art arda göründüğünde hizalı dursun. */
export const QUICK_FIND_BAR_HEIGHT = 36;

/** Çipin dokunma alanı platform alt sınırına (Android 48dp) tamamlanır; görünüm aynı. */
const CIP_DOKUNMA_PAYI = dokunmaPayi(QUICK_FIND_BAR_HEIGHT);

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
        style={[styles.kap, { top: insets.top + spacing.xs }]}
        contentContainerStyle={styles.icerik}
      >
        <Chip icon="bolt" label="Hızlı şarj" tone="dc" onPress={() => kategoriAc('dc')} />
        <Chip icon="bolt" label="Ultra hızlı" tone="brand" onPress={() => kategoriAc('hpc')} />
        <Chip icon="plug" label="AC şarj" tone="ac" onPress={() => kategoriAc('ac')} />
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
  tone,
  onPress,
}: {
  icon: IconName;
  label: string;
  tone: Tone;
  onPress: () => void;
}) {
  return (
    <GlassSurface radius={radius.pill} strong style={styles.chip}>
      <PressableScale
        feedback="icon"
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={{ top: CIP_DOKUNMA_PAYI, bottom: CIP_DOKUNMA_PAYI }}
        style={styles.chipIcerik}
      >
        <Icon name={icon} size={15} color={RENK[tone]} />
        {/* Çip sabit yükseklikte (36): erişilebilirlik boyutlarında yazı dışarı
            taşıp alttan kesiliyordu (denetim D10). Ölçek 1.3'te sınırlı. */}
        <Text style={styles.chipMetni} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {label}
        </Text>
      </PressableScale>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  kap: { position: 'absolute', left: 0, right: 0 },
  icerik: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  chip: { height: QUICK_FIND_BAR_HEIGHT },
  chipIcerik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: QUICK_FIND_BAR_HEIGHT,
    paddingHorizontal: spacing.md,
  },
  chipMetni: { ...typeScale.footnote, color: colors.ink, fontWeight: '600' },
});
