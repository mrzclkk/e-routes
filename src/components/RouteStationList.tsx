import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Card from '@/components/Card';
import ChipSelect from '@/components/ChipSelect';
import OptionRow from '@/components/OptionRow';
import SearchField from '@/components/SearchField';
import Sheet from '@/components/Sheet';
import StationListItem from '@/components/StationListItem';
import type { RouteStation, Station } from '@/types';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Siralama = 'progress' | 'detour' | 'power';
type Akim = 'all' | 'ac' | 'dc';

const SIRALAMA_SECENEKLERI: { deger: Siralama; label: string; hint: string }[] = [
  { deger: 'progress', label: 'Yol boyunca', hint: 'başlangıçtan varışa doğru' },
  { deger: 'detour', label: 'Sapmaya göre', hint: 'rotaya en yakın önce' },
  { deger: 'power', label: 'Güce göre', hint: 'yüksekten düşüğe' },
];

const MIN_KW_SECENEKLERI = [50, 100, 150, 250];
const TUMU = 'Tümü';
const AKIM_SECENEKLERI: Akim[] = ['all', 'ac', 'dc'];
const AKIM_ETIKETLERI: Record<Akim, string> = {
  all: 'Hepsi',
  ac: 'AC (yavaş)',
  dc: 'DC (hızlı)',
};

function normalize(metin: string): string {
  return metin
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

type Props = {
  stations: RouteStation[];
  loading: boolean;
  error: string | null;
  onOpenDetail: (station: Station) => void;
};

/**
 * Seçilen rotanın koridorundaki istasyonlar.
 *
 * Varsayılan sıralama **yol boyunca** (`progressMeters`): sürücü istasyonları
 * karşılaşacağı sırayla görmeli. Kuş uçuşu yakınlığa göre sıralamak, 100 km
 * ilerideki bir istasyonu hemen yanındakinin üstüne çıkarabilirdi.
 *
 * Faz 5'in parçaları yeniden kullanılıyor: `StationListItem`, `SearchField`,
 * `Sheet`, `ChipSelect`, `OptionRow`.
 */
export default function RouteStationList({ stations, loading, error, onOpenDetail }: Props) {
  const [arama, setArama] = useState('');
  const [siralama, setSiralama] = useState<Siralama>('progress');
  const [akim, setAkim] = useState<Akim>('all');
  const [minKw, setMinKw] = useState<number | null>(null);
  const [panelAcik, setPanelAcik] = useState(false);
  const [acikId, setAcikId] = useState<string | null>(null);

  const gosterilen = useMemo(() => {
    const aranan = normalize(arama.trim());

    const suzulmus = stations.filter(({ station }) => {
      if (akim !== 'all' && station.currentType !== akim) return false;
      if (minKw !== null && (station.maxPowerKw === null || station.maxPowerKw < minKw)) {
        return false;
      }
      if (aranan && !normalize(station.name).includes(aranan)) return false;
      return true;
    });

    return [...suzulmus].sort((a, b) => {
      switch (siralama) {
        case 'progress':
          return a.progressMeters - b.progressMeters;
        case 'detour':
          return a.detourMeters - b.detourMeters;
        case 'power': {
          // Gücü bilinmeyenler hangi yönde olursa olsun sona gider.
          const ag = a.station.maxPowerKw;
          const bg = b.station.maxPowerKw;
          if (ag === null && bg === null) return 0;
          if (ag === null) return 1;
          if (bg === null) return -1;
          return bg - ag;
        }
      }
    });
  }, [stations, arama, siralama, akim, minKw]);

  const etkinFiltre = (akim !== 'all' ? 1 : 0) + (minKw !== null ? 1 : 0);
  const filtreVar = etkinFiltre > 0 || arama.length > 0;

  const kartiCevir = useCallback((station: Station) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAcikId((onceki) => (onceki === station.id ? null : station.id));
  }, []);

  const temizle = useCallback(() => {
    setAkim('all');
    setMinKw(null);
    setSiralama('progress');
  }, []);

  if (loading) {
    return (
      <View style={styles.ortala}>
        <ActivityIndicator color={colors.ink} />
        <Text style={typeScale.small}>Rota üzerindeki istasyonlar aranıyor…</Text>
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={gosterilen}
        keyExtractor={(satir) => satir.station.id}
        contentContainerStyle={styles.liste}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        renderItem={({ item }) => (
          <StationListItem
            station={item.station}
            distanceM={item.detourMeters}
            distanceKind="detour"
            expanded={acikId === item.station.id}
            onToggle={kartiCevir}
            onOpenDetail={onOpenDetail}
          />
        )}
        ListHeaderComponent={
          <View style={styles.baslikAlani}>
            <SearchField
              value={arama}
              onChangeText={setArama}
              placeholder="İstasyon adı ara"
              accessibilityLabel="Rota üzerindeki istasyonlarda ara"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                etkinFiltre
                  ? `Sırala ve filtrele, ${etkinFiltre} filtre etkin`
                  : 'Sırala ve filtrele'
              }
              onPress={() => setPanelAcik(true)}
              style={({ pressed }) => [styles.panelButonu, pressed && styles.panelBasili]}
            >
              <MaterialCommunityIcons name="tune-variant" size={18} color={colors.ink} />
              <Text style={styles.panelMetni}>
                {SIRALAMA_SECENEKLERI.find((s) => s.deger === siralama)?.label}
              </Text>
              {etkinFiltre ? (
                <View style={styles.rozet}>
                  <Text style={styles.rozetMetni}>{etkinFiltre}</Text>
                </View>
              ) : null}
            </Pressable>
            <Text style={typeScale.small}>
              {`${gosterilen.length} istasyon${filtreVar ? ` · ${stations.length} içinden` : ''}`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          error ? (
            <Card>
              <Text style={typeScale.body}>İstasyonlar alınamadı.</Text>
              <Text style={styles.hata}>{error}</Text>
            </Card>
          ) : (
            <Card>
              <Text style={typeScale.body}>
                {filtreVar ? 'Filtreye uyan istasyon yok.' : 'Bu rotanın yakınında istasyon yok.'}
              </Text>
              <Text style={styles.bosAciklama}>
                {filtreVar
                  ? 'Aramayı veya filtreleri değiştirmeyi dene.'
                  : 'Koridor 1 km; güzergâh üzerinde kayıtlı şarj istasyonu görünmüyor.'}
              </Text>
            </Card>
          )
        }
      />

      <Sheet
        visible={panelAcik}
        onClose={() => setPanelAcik(false)}
        title="Sırala ve filtrele"
        action={
          etkinFiltre || siralama !== 'progress'
            ? { label: 'Sıfırla', onPress: temizle }
            : undefined
        }
        closeLabel={`${gosterilen.length} istasyonu göster`}
      >
        <View style={styles.secenekler}>
          <Text style={styles.grupBasligi}>Sırala</Text>
          {SIRALAMA_SECENEKLERI.map((secenek) => (
            <OptionRow
              key={secenek.deger}
              label={secenek.label}
              hint={secenek.hint}
              selected={siralama === secenek.deger}
              onPress={() => setSiralama(secenek.deger)}
            />
          ))}
        </View>

        <ChipSelect
          label="Şarj tipi"
          single
          options={AKIM_SECENEKLERI}
          labels={AKIM_ETIKETLERI}
          selected={[akim]}
          onChange={(next) => next[0] && setAkim(next[0])}
        />

        <ChipSelect
          label="En düşük güç"
          single
          options={[TUMU, ...MIN_KW_SECENEKLERI.map((kw) => `${kw} kW+`)]}
          selected={[minKw === null ? TUMU : `${minKw} kW+`]}
          onChange={(next) => {
            const secim = next[0];
            setMinKw(!secim || secim === TUMU ? null : Number.parseInt(secim, 10));
          }}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  liste: { padding: spacing.xl, gap: spacing.md },
  baslikAlani: { gap: spacing.md, marginBottom: spacing.xs },
  panelButonu: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
  },
  panelBasili: { backgroundColor: colors.surfaceSunken },
  panelMetni: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  rozet: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rozetMetni: { ...typeScale.caption, color: colors.onInk, fontWeight: '700' },
  secenekler: { gap: spacing.sm },
  grupBasligi: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  ortala: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  hata: { ...typeScale.small, color: colors.danger, marginTop: spacing.xs },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
