import { Text, View } from 'react-native';
import { CircleButton, IconCircle, ListRow, TurEtiketleri, type IconName } from '@/components';
import type { PlaceKind } from '@/services';
import { stationTiers } from '@/store/stationFilters';
import type { SearchResult, Station } from '@/types';
import { formatDistance } from '@/utils/geo';
import { distinctOperator, normalizeSearch } from '@/utils/text';
import { makeStyles, useTheme } from '@/theme/useTheme';

/** Yer türü → glif. Hepsi GRİ dairede: "istasyon değil, gidilecek yer" (spec K6). */
const YER_IKONU: Record<PlaceKind, IconName> = {
  city: 'building',
  district: 'map',
  address: 'pin',
  poi: 'pinCircle',
  food: 'fork',
  fuel: 'fuel',
  charging: 'bolt',
};

function istasyonTonu(station: Station) {
  if (station.currentType === 'dc') return 'dc' as const;
  if (station.currentType === 'ac') return 'ac' as const;
  return 'unknown' as const;
}

/**
 * Başlıkta sorguyla eşleşen kısmı kalın gösterir (Apple Haritalar). Eşleşme
 * normalleştirilmiş metinde aranır ("sarj" → "Şarj"); Türkçe harflerde
 * normalleştirme uzunluğu değiştirmediği için aynı konumdan özgün metin
 * dilimlenir. Uzunluk tutmazsa (beklenmedik karakter) vurgusuz döner.
 */
function VurguluBaslik({ metin, sorgu }: { metin: string; sorgu: string }) {
  const styles = useStyles();
  const { type: typeScale } = useTheme();
  const n = normalizeSearch(metin);
  const q = normalizeSearch(sorgu.trim());
  const i = q ? n.indexOf(q) : -1;
  if (i < 0 || n.length !== metin.length) {
    return (
      <Text style={typeScale.body} numberOfLines={1}>
        {metin}
      </Text>
    );
  }
  return (
    <Text style={typeScale.body} numberOfLines={1}>
      {metin.slice(0, i)}
      <Text style={styles.kalin}>{metin.slice(i, i + q.length)}</Text>
      {metin.slice(i + q.length)}
    </Text>
  );
}

type Props = {
  result: SearchResult;
  /** Vurgulanacak sorgu; boşsa vurgu yok (Son Arananlar, Yakındakiler). */
  query?: string;
  onPress: () => void;
  /** Yer satırında sağdaki rota oku — verilmezse gizli. */
  onDirections?: () => void;
  /** İstasyon satırında alt satırın sonuna eklenir (örn. fiyata göre sıralıyken "≈ 14,98 ₺/kWh"). */
  fiyatMetni?: string | null;
  first?: boolean;
};

/**
 * Birleşik arama sonucu satırı (V2, spec K6). İkon türü söyler: renkli şimşek
 * dairesi = istasyon (turuncu DC / teal AC), gri daire + rota oku = gidilecek yer.
 */
export default function SearchResultRow({
  result,
  query = '',
  onPress,
  onDirections,
  fiyatMetni = null,
  first,
}: Props) {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const mesafe = result.distanceM !== null ? formatDistance(result.distanceM) : null;

  if (result.kind === 'station') {
    const { station } = result;
    const alt = [mesafe, distinctOperator(station), station.town, fiyatMetni]
      .filter(Boolean)
      .join(' · ');
    // Sağ sütun: güç + istasyonun barındırdığı türler (AC / DC / HPC). İkon tek
    // renk olduğu için türleri etiketler söylüyor (bkz. `TurEtiketleri`).
    const turler = stationTiers(station);
    return (
      <ListRow
        first={first}
        leading={<IconCircle icon="bolt" tone={istasyonTonu(station)} />}
        title={station.name}
        subtitle={alt || 'Operatör bilinmiyor'}
        trailing={
          station.maxPowerKw !== null || turler.length > 0 ? (
            // `flexShrink`: satırdaki tek öğe grubu (`ListRow.govde`) bunu
            // varsayılan olarak büzmüyor (RN'de flex öğeleri `flexShrink: 0`
            // ile başlar, CSS'in aksine) — büyük metin boyutunda ya da uzun
            // istasyon adında kW değeri kartın dışına taşabiliyordu.
            <View style={styles.sag}>
              {station.maxPowerKw !== null ? (
                <Text style={typeScale.data} numberOfLines={1}>
                  {Math.round(station.maxPowerKw)} kW
                </Text>
              ) : null}
              <TurEtiketleri tiers={turler} />
            </View>
          ) : undefined
        }
        onPress={onPress}
        accessibilityLabel={[
          `İstasyon: ${station.name}`,
          mesafe,
          turler.map((t) => t.toUpperCase()).join(' ve ') || null,
        ]
          .filter(Boolean)
          .join(', ')}
        titleNode={query ? <VurguluBaslik metin={station.name} sorgu={query} /> : undefined}
      />
    );
  }

  const { place } = result;
  const alt = [mesafe, place.address].filter(Boolean).join(' · ');
  return (
    <ListRow
      first={first}
      leading={<IconCircle icon={YER_IKONU[place.kind ?? 'poi']} tone="place" />}
      title={place.name}
      subtitle={alt || undefined}
      trailing={
        onDirections ? (
          <CircleButton
            icon="directions"
            iconColor={colors.brand}
            accessibilityLabel={`${place.name} için yol tarifi`}
            onPress={onDirections}
            size={36}
          />
        ) : undefined
      }
      onPress={onPress}
      accessibilityLabel={`Yer: ${place.name}${mesafe ? `, ${mesafe}` : ''}`}
      titleNode={query ? <VurguluBaslik metin={place.name} sorgu={query} /> : undefined}
    />
  );
}

const useStyles = makeStyles(() => ({
  kalin: { fontWeight: '700' },
  sag: { flexShrink: 1, alignItems: 'flex-end', gap: 3 },
}));
