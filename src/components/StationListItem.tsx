import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import { useOperatorPrices } from '@/hooks';
import { formatDistance } from '@/utils/geo';
import type { Station, StationConnector } from '@/types';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  station: Station;
  /**
   * Gösterilecek mesafe, metre. `null`/verilmemiş ise satır mesafesiz çizilir
   * (rota ekranı `detourLabel` verdiğinde mesafe satırını o devralır).
   */
  distanceM?: number | null;
  /**
   * Mesafenin ne anlama geldiği.
   *
   * `straight` (varsayılan): kullanıcıya kuş uçuşu uzaklık — istasyon listesi.
   * `detour`: istasyonun rotadan sapması — rota ekranı. İkisi farklı şeyler,
   * aynı sayıyı iki anlamda göstermek kullanıcıyı yanıltırdı.
   */
  distanceKind?: 'straight' | 'detour';
  expanded: boolean;
  onToggle: (station: Station) => void;
  /** Genişlemiş kartta "Detay ve puanlar" butonuna basılınca. */
  onOpenDetail: (station: Station) => void;
  /**
   * Verilirse "Haritada göster" butonu çıkıyor. Opsiyonel: rota koridoru
   * listesinde kullanıcı zaten rotanın haritasında, oraya koymak anlamsız.
   */
  onShowOnMap?: (station: Station) => void;
  /**
   * Verilirse "Rota oluştur" butonu çıkıyor. Bu da opsiyonel: rota
   * listesindeki bir istasyona rota kurmak mevcut rotayı bozardı.
   */
  onCreateRoute?: (station: Station) => void;
  /**
   * Rota ekranı: hazır biçimlenmiş sapma etiketi ("+4 km · +6 dk sapma",
   * belirsizse "~..."). Verilirse `distanceM`/`distanceKind`'in ürettiği
   * detay satırının yerine bu gösterilir.
   */
  detourLabel?: string;
  /**
   * Rota ekranı: seçili araca soket uyumu. `'match'` → yeşil rozet;
   * `'mismatch'` → kart soluk. Verilmezse nötr.
   */
  connectorFit?: 'match' | 'mismatch';
};

/** Güç etiketi: bilgi yoksa uydurmuyoruz, "—" diyoruz. */
function powerLabel(maxPowerKw: number | null): string {
  return maxPowerKw === null ? '—' : `${Math.round(maxPowerKw)} kW`;
}

/** İl · ilçe satırı. İkisi de yoksa operatör adına düşüyoruz. */
function placeLabel(station: Station): string | null {
  const yer = [station.province, station.town].filter(Boolean).join(' · ');
  return yer || station.operator || null;
}

/** `Type 2 · 22 kW · 2 adet` biçiminde tek soket satırı. */
function connectorLabel(c: StationConnector): string {
  const parcalar = [c.type === 'other' ? 'Diğer' : c.type];
  if (c.powerKw !== null) parcalar.push(`${Math.round(c.powerKw)} kW`);
  parcalar.push(`${c.count} adet`);
  return parcalar.join(' · ');
}

const AVAILABILITY_LABEL: Record<Station['availability'], string> = {
  available: 'Müsait',
  occupied: 'Dolu',
  unknown: 'Bilinmiyor',
};

/** Genişlemiş kartta bilgi satırı. Değer yoksa satır hiç çizilmiyor. */
function Detay({ etiket, deger }: { etiket: string; deger: string | null }) {
  if (!deger) return null;
  return (
    <View style={styles.detaySatiri}>
      <Text style={styles.detayEtiket}>{etiket}</Text>
      <Text style={styles.detayDeger}>{deger}</Text>
    </View>
  );
}

/**
 * İstasyon listesi satırı.
 *
 * Dokununca ayrı bir ekrana GİTMİYOR, kartın kendisi açılıyor: kullanıcı
 * listedeki yerini kaybetmiyor, iki istasyonu arka arkaya açıp
 * karşılaştırabiliyor. Aynı anda yalnızca bir kart açık kalıyor (hangisinin
 * açık olduğunu ekran tutuyor), yoksa liste hızla okunmaz hâle geliyor.
 *
 * `memo` ile sarılı: liste yüzlerce satır ve arama kutusuna her harf
 * yazıldığında yeniden çiziliyor. Değişmeyen satırların atlanması, yazarken
 * hissedilen takılmayı ortadan kaldırıyor.
 */
function StationListItem({
  station,
  distanceM = null,
  distanceKind = 'straight',
  expanded,
  onToggle,
  onOpenDetail,
  onShowOnMap,
  onCreateRoute,
  detourLabel,
  connectorFit,
}: Props) {
  const yer = placeLabel(station);
  const sapma = distanceKind === 'detour';
  // Tarife tablosu oturumda bir kez okunuyor (useOperatorPrices modül
  // seviyesinde önbellekliyor), yani her kart ayrı istek atmıyor.
  const { priceFor } = useOperatorPrices();
  const tarife = priceFor(station);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={`${station.name}${yer ? `, ${yer}` : ''}, ${powerLabel(station.maxPowerKw)}`}
      accessibilityHint={expanded ? 'Kartı kapatır' : 'Ayrıntıları açar'}
      onPress={() => onToggle(station)}
      style={({ pressed }) => [
        styles.kart,
        connectorFit === 'mismatch' && styles.soluk,
        expanded && styles.kartAcik,
        pressed && !expanded && styles.kartBasili,
      ]}
    >
      <View style={styles.ustSatir}>
        <View style={styles.main}>
          <Text style={typeScale.subtitle} numberOfLines={expanded ? undefined : 1}>
            {station.name}
          </Text>
          {yer ? (
            <Text style={typeScale.small} numberOfLines={1}>
              {yer}
            </Text>
          ) : null}
          <View style={styles.rozetler}>
            {station.currentType !== 'unknown' ? (
              <Badge
                label={station.currentType.toUpperCase()}
                tone={station.currentType === 'dc' ? 'dc' : 'ac'}
              />
            ) : null}
            <Badge label={`${station.connectorCount} soket`} />
            {station.price ? <Badge label={station.price} /> : null}
          </View>
        </View>

        <View style={styles.meta}>
          <Text style={typeScale.data}>{powerLabel(station.maxPowerKw)}</Text>
          {detourLabel ? (
            <Text style={styles.detourMetni}>{detourLabel}</Text>
          ) : distanceM !== null ? (
            <Text style={styles.mesafe}>
              {sapma ? `+${formatDistance(distanceM)}` : formatDistance(distanceM)}
            </Text>
          ) : null}
          <MaterialCommunityIcons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.inkMuted}
          />
        </View>
      </View>

      {expanded ? (
        <View style={styles.detaylar}>
          <View style={styles.ayirac} />

          <Detay etiket="İşletmeci" deger={station.operator} />
          {/* Operatör tarifesi (yaklaşık) -- ayrıntılı uyarı detay
              ekranında; burada yer dar, "≈" işareti kesin olmadığını
              taşıyor. Tarife yoksa eskisi gibi "Bilinmiyor". */}
          <Detay
            etiket="Fiyat"
            deger={
              tarife
                ? `≈ ${tarife.pricePerKwh.toLocaleString('tr')} ₺/kWh (${tarife.tier})`
                : (station.price ?? 'Bilinmiyor')
            }
          />
          <Detay etiket="Durum" deger={AVAILABILITY_LABEL[station.availability]} />
          {/* Mesafenin ne olduğunu değerin yanındaki açıklama değil ETİKET
              söylüyor: "Rota sapması" mı "Rotadan sapma" mı "Uzaklık" mı.
              Değere ayrıca "(kuş uçuşu)" eklemek satırı uzatıyordu. */}
          <Detay
            etiket={detourLabel ? 'Rota sapması' : sapma ? 'Rotadan sapma' : 'Uzaklık'}
            deger={detourLabel ?? (distanceM === null ? null : formatDistance(distanceM))}
          />

          {connectorFit === 'match' ? (
            <View style={styles.uygunRozet}>
              <MaterialCommunityIcons name="check-circle" size={12} color={colors.brand} />
              <Text style={styles.uygunRozetMetni}>Aracına uygun</Text>
            </View>
          ) : null}

          {station.connectors.length > 0 ? (
            <View style={styles.soketler}>
              <Text style={styles.detayEtiket}>Soketler</Text>
              {station.connectors.map((c, i) => (
                <Text key={`${c.type}-${i}`} style={styles.soketSatiri}>
                  {connectorLabel(c)}
                </Text>
              ))}
            </View>
          ) : null}

          {onCreateRoute ? (
            <Button
              label="Rota oluştur"
              block
              onPress={() => onCreateRoute(station)}
              style={styles.detayButonu}
            />
          ) : null}
          {onShowOnMap ? (
            <Button
              label="Haritada göster"
              variant="secondary"
              block
              onPress={() => onShowOnMap(station)}
              style={styles.ikinciButon}
            />
          ) : null}
          <Button
            label="Detay ve puanlar"
            variant={onCreateRoute ? 'quiet' : 'secondary'}
            block
            onPress={() => onOpenDetail(station)}
            style={onCreateRoute ? styles.ikinciButon : styles.detayButonu}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

export default memo(StationListItem);

const styles = StyleSheet.create({
  kart: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
  },
  // Açık kart kenarlığıyla belli oluyor: gölge eklemek, tasarım kuralımızdaki
  // "kartlarda gölge yok" ilkesini bozardı.
  kartAcik: { borderColor: colors.brand, borderWidth: 2 },
  kartBasili: { backgroundColor: colors.surfaceSunken },

  // Araç soketi rotanınkiyle uyuşmuyor: kartı silikleştiriyoruz ama gizlemiyoruz
  // (sürücü yine de "acil durumda buraya girerim" diyebilmeli).
  soluk: { opacity: 0.6 },

  ustSatir: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  main: { flex: 1, gap: 2 },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  meta: { alignItems: 'flex-end', gap: 2, maxWidth: '46%' },
  mesafe: { ...typeScale.caption, color: colors.inkSoft },
  // Sapma etiketi mesafeden uzun ("+4,2 km · +6 dk sapma"); sağa yaslı,
  // gerekirse iki satıra sarar.
  detourMetni: { ...typeScale.caption, color: colors.inkSoft, textAlign: 'right' },
  uygunRozet: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  uygunRozetMetni: { ...typeScale.caption, color: colors.brand, fontWeight: '700' },

  detaylar: { marginTop: spacing.lg, gap: spacing.sm },
  ayirac: { height: 1, backgroundColor: colors.line, marginBottom: spacing.sm },
  detaySatiri: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  detayEtiket: { ...typeScale.small, color: colors.inkSoft },
  detayDeger: { ...typeScale.small, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  soketler: { gap: 2, marginTop: spacing.xs },
  soketSatiri: { ...typeScale.small, color: colors.ink },
  detayButonu: { marginTop: spacing.md },
  ikinciButon: { marginTop: spacing.sm },
});
