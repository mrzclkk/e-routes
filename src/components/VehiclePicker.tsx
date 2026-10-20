import { useCallback, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import ListRow from '@/components/ListRow';
import ListSection from '@/components/ListSection';
import Sheet from '@/components/Sheet';
import type { VehicleModel } from '@/data/vehicleCatalog';
import { useVehicleCatalog } from '@/hooks';
import { spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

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
 * önce marka, seçilince aynı panelde modeller açılıyor (V2, A6: Apple gruplu
 * liste satırlarıyla).
 *
 * İl/ilçeden farkı: burada tek seçim var ve seçince panel hemen kapanıyor —
 * "Uygula" adımına gerek yok, kullanıcı tek bir araç modeli seçiyor.
 * Modellerdeyken panel başlığındaki eylem "Tüm markalar"a döndürüyor.
 */
export default function VehiclePicker({ visible, onClose, onSelect, onManual }: Props) {
  const styles = useStyles();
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
      action={
        secilenMarka ? { label: 'Tüm markalar', onPress: () => setSecilenMarka(null) } : undefined
      }
      closeLabel="İptal"
      scrollable={false}
    >
      <ScrollView style={styles.sabitAlan} keyboardShouldPersistTaps="handled">
        {secilenMarka ? (
          <ListSection>
            {modeller.map((model) => (
              <ListRow
                key={model.model}
                title={model.model}
                subtitle={`${model.batteryCapacityKwh} kWh · ${model.maxChargePowerKw} kW · ${model.connectorTypes.join(' + ')}`}
                chevron
                onPress={() => modelSec(model)}
              />
            ))}
            {/* Marka listede ama aracın kendi donanım seviyesi (trim) yoksa
                kullanıcı "Tüm markalar"a dönüp en alttaki satırı aramak zorunda
                kalmasın diye burada da tekrarlanıyor. */}
            <ListRow
              title="Modelim listede yok, elle gir"
              tint
              accessibilityLabel="Modelim listede yok, elle gir"
              onPress={elleGir}
            />
          </ListSection>
        ) : (
          <>
            {loading ? <Text style={styles.durumMetni}>Katalog yükleniyor…</Text> : null}
            <ListSection>
              {makes.map((marka) => (
                <ListRow key={marka} title={marka} chevron onPress={() => setSecilenMarka(marka)} />
              ))}
              <ListRow
                title="Listede yok, elle gir"
                tint
                accessibilityLabel="Listede yok, elle gir"
                onPress={elleGir}
              />
            </ListSection>
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

const useStyles = makeStyles((c, t) => ({
  // `ProvincePicker`deki gibi sabit yükseklik: aynı panel iki farklı içerikle
  // (marka/model) yer değiştiriyor, sabit yükseklik geçişte zıplamayı önlüyor.
  sabitAlan: { height: 420 },
  durumMetni: { ...t.small, color: c.inkSoft, paddingVertical: spacing.md },
}));
