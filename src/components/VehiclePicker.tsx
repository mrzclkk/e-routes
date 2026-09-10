import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Sheet from '@/components/Sheet';
import type { VehicleModel } from '@/data/vehicleCatalog';
import { useVehicleCatalog } from '@/hooks';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Kullanıcı listeden bir model seçti. */
  onSelect: (model: VehicleModel) => void;
  /** "Listede yok, elle gir" — form boş/serbest alanlara dönüyor. */
  onManual: () => void;
};

/**
 * Marka → model seçici, `ProvincePicker`'daki iki aşamalı desenin aynısı:
 * önce marka, seçilince aynı panelde modeller açılıyor.
 *
 * İl/ilçeden farkı: burada tek seçim var ve seçince panel hemen kapanıyor —
 * "Uygula" adımına gerek yok, çünkü bölge seçiminde olduğu gibi birden çok
 * ilçe işaretlemek gibi bir ihtiyaç yok, kullanıcı tek bir araç modeli
 * seçiyor.
 */
export default function VehiclePicker({ visible, onClose, onSelect, onManual }: Props) {
  // Katalog Firestore'dan geliyor (ağ yoksa statik yedek) -- yeni bir model
  // eklemek için uygulama sürümü gerekmiyor.
  const { makes, modelsForMake, loading } = useVehicleCatalog();
  const [secilenMarka, setSecilenMarka] = useState<string | null>(null);
  const modeller = secilenMarka ? modelsForMake(secilenMarka) : [];

  const kapat = useCallback(() => {
    setSecilenMarka(null);
    onClose();
  }, [onClose]);

  const modelSec = useCallback(
    (model: VehicleModel) => {
      setSecilenMarka(null);
      onSelect(model);
    },
    [onSelect],
  );

  const elleGir = useCallback(() => {
    setSecilenMarka(null);
    onManual();
  }, [onManual]);

  return (
    <Sheet
      visible={visible}
      onClose={kapat}
      title={secilenMarka ?? 'Marka seç'}
      closeLabel="İptal"
      scrollable={false}
    >
      {secilenMarka ? (
        <ScrollView style={styles.sabitAlan} keyboardShouldPersistTaps="handled">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Marka listesine geri dön"
            onPress={() => setSecilenMarka(null)}
            style={styles.geriSatiri}
          >
            <MaterialCommunityIcons name="chevron-left" size={20} color={colors.inkSoft} />
            <Text style={styles.geriMetni}>Tüm markalar</Text>
          </Pressable>

          {modeller.map((model) => (
            <Pressable
              key={model.model}
              accessibilityRole="button"
              accessibilityLabel={model.model}
              onPress={() => modelSec(model)}
              style={styles.modelSatiri}
            >
              <View style={styles.modelMetinler}>
                <Text style={styles.modelAdi}>{model.model}</Text>
                <Text style={styles.modelOzet}>
                  {model.batteryCapacityKwh} kWh · {model.maxChargePowerKw} kW ·{' '}
                  {model.connectorTypes.join(' + ')}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.inkMuted} />
            </Pressable>
          ))}

          {/* Marka listede ama aracın kendi donanım seviyesi (trim) yoksa
              kullanıcı "Tüm markalar"a dönüp en alttaki linki aramak zorunda
              kalmasın diye burada da tekrarlanıyor. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Modelim listede yok, elle gir"
            onPress={elleGir}
            style={styles.elleGirSatiri}
          >
            <Text style={styles.elleGirMetni}>Modelim listede yok, elle gir</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView style={styles.sabitAlan} keyboardShouldPersistTaps="handled">
          {loading ? <Text style={styles.durumMetni}>Katalog yükleniyor…</Text> : null}

          {makes.map((marka) => (
            <Pressable
              key={marka}
              accessibilityRole="button"
              accessibilityLabel={marka}
              onPress={() => setSecilenMarka(marka)}
              style={styles.markaSatiri}
            >
              <Text style={styles.markaMetni}>{marka}</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.inkMuted} />
            </Pressable>
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Listede yok, elle gir"
            onPress={elleGir}
            style={styles.elleGirSatiri}
          >
            <Text style={styles.elleGirMetni}>Listede yok, elle gir</Text>
          </Pressable>
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // `ProvincePicker`deki gibi sabit yükseklik: VirtualizedList içermese de
  // aynı panel iki farklı içerikle (marka/model) yer değiştiriyor, sabit
  // yükseklik geçişte zıplamayı önlüyor.
  sabitAlan: { height: 420 },
  markaSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.separator,
  },
  durumMetni: { ...typeScale.small, color: colors.inkSoft, paddingVertical: spacing.md },
  markaMetni: { ...typeScale.body },
  // Düz metin değil: yumuşak hap — "tıklanabilir mi" belirsizliği olmasın.
  elleGirSatiri: {
    minHeight: HIT_SLOP_MIN,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  elleGirMetni: { ...typeScale.small, color: colors.ink, fontWeight: '600' },

  geriSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  geriMetni: { ...typeScale.small, color: colors.inkSoft },

  modelSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.separator,
  },
  modelMetinler: { flex: 1, gap: 2 },
  modelAdi: { ...typeScale.body },
  modelOzet: { ...typeScale.caption, color: colors.inkSoft },
});
