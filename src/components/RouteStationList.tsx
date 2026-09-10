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
import { useTomTomAttribution } from '@/hooks';
import Card from '@/components/Card';
import ChipSelect from '@/components/ChipSelect';
import OptionRow from '@/components/OptionRow';
import SearchField from '@/components/SearchField';
import Sheet from '@/components/Sheet';
import StationListItem from '@/components/StationListItem';
import { compareRouteStations, formatDetourLabel, type RouteStation, type Station } from '@/types';
import { normalizeSearch as normalize } from '@/utils/text';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Siralama = 'progress' | 'detour' | 'power';
type Akim = 'all' | 'ac' | 'dc';

const SIRALAMA_SECENEKLERI: { deger: Siralama; label: string; hint: string }[] = [
  { deger: 'progress', label: 'Yol boyunca', hint: 'başlangıçtan varışa doğru' },
  { deger: 'detour', label: 'Sapmaya göre', hint: 'sapma süresi en az önce' },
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

type Props = {
  stations: RouteStation[];
  loading: boolean;
  error: string | null;
  onOpenDetail: (station: Station) => void;
  /** Verilirse her kartta "Durağa ekle" çıkar (rota koridoruna ara durak eklemek). */
  onAddStop?: (station: Station) => void;
  /** `onAddStop` verildiğinde: hangi istasyonlar zaten durak olarak eklenmiş. */
  addedStopIds?: ReadonlySet<string>;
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
export default function RouteStationList({
  stations,
  loading,
  error,
  onOpenDetail,
  onAddStop,
  addedStopIds,
}: Props) {
  const [arama, setArama] = useState('');
  const [siralama, setSiralama] = useState<Siralama>('progress');
  const [akim, setAkim] = useState<Akim>('all');
  const [minKw, setMinKw] = useState<number | null>(null);
  const [panelAcik, setPanelAcik] = useState(false);
  const [acikId, setAcikId] = useState<string | null>(null);
  const tomtomAtfi = useTomTomAttribution();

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

    return [...suzulmus].sort((a, b) => compareRouteStations(a, b, siralama));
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
            detourLabel={formatDetourLabel(item.detour)}
            connectorFit={item.connectorMatch === 'unknown' ? undefined : item.connectorMatch}
            expanded={acikId === item.station.id}
            onToggle={kartiCevir}
            onOpenDetail={onOpenDetail}
            onAddStop={onAddStop}
            stopAdded={addedStopIds?.has(item.station.id) ?? false}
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
        ListFooterComponent={
          gosterilen.length > 0 ? (
            <Text style={styles.atif}>
              {/* Liste TomTom+OCM+Google karışık olabilir; TomTom atfı
                  yalnız listede gerçekten TomTom kaynaklı istasyon varsa. */}
              {gosterilen.some(({ station }) => station.source === 'tomtom')
                ? `İstasyonlar: ${tomtomAtfi} · `
                : ''}
              Sapma süreleri: © OpenStreetMap katkıcıları · OSRM
            </Text>
          ) : null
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
                  : "Rotaya 600 m'den yakın ve 10 dk'dan az sapmalı istasyon bulunamadı."}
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
    borderRadius: radius.pill,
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
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    paddingTop: spacing.md,
  },
});
