import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import { useOperatorPrices } from '@/hooks';
import { formatDistance } from '@/utils/geo';
import { CONNECTOR_INFO, type Station, type StationConnector } from '@/types';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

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
  /**
   * Verilirse "Durağa ekle" butonu çıkıyor — rota koridoru listesinde bir
   * istasyonu mevcut rotaya ARA DURAK olarak eklemek için. Diğer eylemlerden
   * ayrı: bu istasyona rota KURMUYOR, var olan rotayı bu istasyondan
   * GEÇECEK şekilde yeniden hesaplıyor.
   */
  onAddStop?: (station: Station) => void;
  /** `onAddStop` verilmişse: bu istasyon rotaya zaten durak olarak eklenmiş mi. */
  stopAdded?: boolean;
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

/** Rozet etiketi: `Type 2 · 22 kW ×2`. Rozete sığsın diye "adet" kısaltıldı. */
function connectorLabel(c: StationConnector): string {
  const parcalar = [c.type === 'other' ? 'Diğer' : c.type];
  if (c.powerKw !== null) parcalar.push(`${Math.round(c.powerKw)} kW`);
  return `${parcalar.join(' · ')}${c.count > 1 ? ` ×${c.count}` : ''}`;
}

const AVAILABILITY_LABEL: Record<Station['availability'], string> = {
  available: 'Müsait',
  occupied: 'Dolu',
  unknown: 'Bilinmiyor',
};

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
  onAddStop,
  stopAdded = false,
  detourLabel,
  connectorFit,
}: Props) {
  const yer = placeLabel(station);
  const sapma = distanceKind === 'detour';
  // Tarife tablosu oturumda bir kez okunuyor (useOperatorPrices modül
  // seviyesinde önbellekliyor), yani her kart ayrı istek atmıyor.
  const { priceFor } = useOperatorPrices();
  const tarife = priceFor(station);
  /** Açık karttaki tek satırlık meta: yalnız BİLİNEN alanlar. */
  const meta = [
    station.operator,
    tarife ? `≈ ${tarife.pricePerKwh.toLocaleString('tr')} ₺/kWh` : station.price,
    station.availability === 'unknown' ? null : AVAILABILITY_LABEL[station.availability],
  ].filter((p): p is string => !!p);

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

          {/* Soketler artık satır satır DEĞİL, yan yana rozet — haritadaki pin
              kartıyla (MapScreen `IstasyonKarti`) aynı dil. Eski hâlinde her
              soket bir satırdı ve dört ayrı "etiket: değer" satırıyla birlikte
              kart ekranın yarısını kaplıyordu (kullanıcı geri bildirimi). */}
          {station.connectors.length > 0 ? (
            <View style={styles.soketRozetleri}>
              {station.connectors.map((c, i) => (
                <Badge
                  key={`${c.type}-${i}`}
                  label={connectorLabel(c)}
                  tone={c.type !== 'other' && CONNECTOR_INFO[c.type].current === 'dc' ? 'dc' : 'ac'}
                />
              ))}
            </View>
          ) : null}

          {/* Dört satır yerine tek satır: işletmeci · fiyat · durum. Mesafe/
              sapma zaten kartın sağ üstünde duruyor. Bilinmeyen alanlar hiç
              yazılmıyor — tek başına "Bilinmiyor" yazan bir satır bilgi
              vermiyordu; hepsi boşsa satır da çizilmiyor. */}
          {meta.length > 0 ? <Text style={styles.metaSatiri}>{meta.join(' · ')}</Text> : null}

          {connectorFit === 'match' ? (
            <View style={styles.uygunRozet}>
              <MaterialCommunityIcons name="check-circle" size={12} color={colors.brand} />
              <Text style={styles.uygunRozetMetni}>Aracına uygun</Text>
            </View>
          ) : null}

          {/* İki ana eylem YAN YANA: alt alta üç blok buton açık kartı iki
              istasyon kartından uzun yapıyordu (kullanıcı geri bildirimi:
              "detay cardı en fazla 2 istasyon cardı kadar açılsın"). Rota
              koridoru listesinde `onCreateRoute`/`onShowOnMap` hiç verilmiyor
              (mevcut rotayı bozarlardı) — o bağlamda satırda tek `onAddStop`
              butonu oluyor, iki kart kısıtı yine korunuyor. */}
          {onCreateRoute || onShowOnMap || onAddStop ? (
            <View style={styles.eylemler}>
              {onCreateRoute ? (
                <Button
                  label="Rota oluştur"
                  onPress={() => onCreateRoute(station)}
                  style={styles.eylem}
                />
              ) : null}
              {onShowOnMap ? (
                <Button
                  label="Haritada göster"
                  variant="secondary"
                  onPress={() => onShowOnMap(station)}
                  style={styles.eylem}
                />
              ) : null}
              {onAddStop ? (
                <Button
                  label={stopAdded ? 'Durağa eklendi' : 'Durağa ekle'}
                  variant="secondary"
                  disabled={stopAdded}
                  onPress={() => onAddStop(station)}
                  style={styles.eylem}
                />
              ) : null}
            </View>
          ) : null}
          <Button
            label="Detay ve puanlar"
            variant={onCreateRoute || onShowOnMap || onAddStop ? 'quiet' : 'secondary'}
            block
            onPress={() => onOpenDetail(station)}
            style={styles.detayButonu}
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
    borderCurve: 'continuous',
    // Liquid Glass: saç teli kenarlık yerine çok hafif gölge (Card ile aynı).
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
    ...elevation.resting,
    padding: spacing.lg,
  },
  // Açık kart marka rengi kenarlıkla belli oluyor (gölgenin üstüne).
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

  // Boşluklar bilerek dar: açık kart, kapalı iki istasyon kartından uzun
  // olmamalı (kullanıcı geri bildirimi) — çekmecenin peek yüksekliği de o
  // iki karta göre ayarlı.
  detaylar: { marginTop: spacing.sm, gap: spacing.xs },
  ayirac: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginBottom: spacing.xs,
  },
  soketRozetleri: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metaSatiri: { ...typeScale.small, color: colors.inkSoft },
  eylemler: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  // İkisi eşit genişlikte: biri uzun etiketli diye daha geniş görünmesin.
  eylem: { flex: 1 },
  detayButonu: { marginTop: spacing.xs },
});
