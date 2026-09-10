import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import BottomDrawer from '@/components/BottomDrawer';
import Button from '@/components/Button';
import MapAppButtons from '@/components/MapAppButtons';
import { formatDuration, type Coords, type Route } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, TAB_BAR_KAPLAMA, type as typeScale } from '@/theme';

type Props = {
  routes: Route[];
  selected: Route;
  onSelect: (id: string) => void;
  /** "Rotayı Başlat" → NavScreen (Spec 2B). */
  onStart: () => void;
  /** ✕ — rotayı temizle, arama durumuna dön. */
  onClose: () => void;
  destination: Coords;
  destinationLabel: string;
  origin: Coords | null;
  /** Çekmecenin üstünde, onunla birlikte hareket eden yüzen alan (MapControls). */
  aboveSlot?: ReactNode;
};

/**
 * Kapalıyken görünen yükseklik — tek satır özet + "Rotayı Başlat" + sessiz
 * harita-uygulaması satırı sığacak kadar. Alternatifler ve atıf yalnız açıkken.
 *
 * `RouteScreen` bunu `mapPadding.bottom` olarak da kullanıyor: harita "altımın
 * şu kadarı kapalı" bilgisini almazsa Google logosunu ve ortalamayı çekmecenin
 * ARKASINA hizalıyor (kullanıcı geri bildirimi: "logo ekranın ortasında").
 */
export const ROUTE_SHEET_PEEK = 244 + TAB_BAR_KAPLAMA;

/** "18:42" — cihaz saatine göre tahmini varış. */
function varisSaati(durationSeconds: number): string {
  const d = new Date(Date.now() + durationSeconds * 1000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Rota özeti + eylemler + alternatifler için sürüklenen çekmece.
 *
 * `BottomDrawer`'ı sarar (o zaten 2 kademeli, elle yazılmış sürüklenen panel;
 * `kararlar.md` "sürümleri elle yükseltme" tuzağı yüzünden hazır çekmece
 * paketi eklenmiyor). Kapalı: özet + `[Rotayı Başlat]` (NavScreen'e yönlendirir,
 * Spec 2B) + Apple/Google Haritalar + atıf. Açık (yukarı çek): + alternatif
 * rota listesi.
 */
export default function RoutePlanSheet({
  routes,
  selected,
  onSelect,
  onStart,
  onClose,
  destination,
  destinationLabel,
  origin,
  aboveSlot,
}: Props) {
  const { height } = useWindowDimensions();
  const [acik, setAcik] = useState(false);

  const digerRotalar = routes.filter((r) => r.id !== selected.id);
  const acikYukseklik = Math.max(
    ROUTE_SHEET_PEEK + 120,
    Math.min(Math.round(height * 0.55), ROUTE_SHEET_PEEK + 150 + digerRotalar.length * 56),
  );

  return (
    <BottomDrawer
      peekHeight={ROUTE_SHEET_PEEK}
      expandedHeight={acikYukseklik}
      expanded={acik}
      onExpandedChange={setAcik}
      peekLabel=""
      aboveSlot={aboveSlot}
    >
      <View style={styles.govde}>
        {/* Özet tek satırda: süre solda iri, mesafe/varış hemen altında tek
            satır. Önce üç ayrı satırdı; "sadeleştir" geri bildirimi. */}
        <View style={styles.baslikSatiri}>
          <View style={styles.ozet}>
            <Text style={typeScale.display}>{formatDuration(selected.durationSeconds)}</Text>
            <Text style={styles.altSatir}>
              {`${formatDistance(selected.distanceMeters)} · varış ${varisSaati(selected.durationSeconds)}`}
              {selected.id === 'route-0' ? ' · en hızlı' : ''}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rotayı kapat"
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => [styles.kapat, pressed && styles.kapatBasili]}
          >
            <MaterialCommunityIcons name="close" size={22} color={colors.inkSoft} />
          </Pressable>
        </View>

        <Button label="Rotayı Başlat" block size="lg" onPress={onStart} style={styles.baslat} />

        {/* Devretme butonları artık çerçevesiz: asıl eylem "Rotayı Başlat",
            bunlar ikincil. Çerçeveli hâlleri üç eşit ağırlıkta buton gibi
            görünüyordu. */}
        <MapAppButtons
          destination={destination}
          destinationLabel={destinationLabel}
          origin={origin}
          variant="quiet"
          style={styles.mapButtons}
        />

        {/* Açıkken görünen kısım: alternatifler + atıf. */}
        <View style={styles.ayirac} />
        {digerRotalar.length === 0 ? (
          <Text style={styles.tekRota}>Bu mesafe için tek sürülebilir rota bulundu.</Text>
        ) : (
          digerRotalar.map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              accessibilityLabel={`Alternatif: ${formatDuration(r.durationSeconds)}, ${formatDistance(r.distanceMeters)}`}
              onPress={() => onSelect(r.id)}
              style={({ pressed }) => [styles.altRota, pressed && styles.altRotaBasili]}
            >
              <View>
                <Text style={typeScale.subtitle}>{formatDuration(r.durationSeconds)}</Text>
                <Text style={styles.altRotaMesafe}>{formatDistance(r.distanceMeters)}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.inkMuted} />
            </Pressable>
          ))
        )}
        <Text style={styles.atif}>Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM</Text>
      </View>
    </BottomDrawer>
  );
}

const styles = StyleSheet.create({
  // Alt boşluk cam sekme çubuğunu hesaba katıyor: 'Rotayı Başlat' çubuğun
  // arkasında kalmasın.
  govde: { paddingHorizontal: spacing.xl, paddingBottom: TAB_BAR_KAPLAMA },
  baslikSatiri: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  ozet: { flex: 1 },
  kapat: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  kapatBasili: { backgroundColor: colors.surfaceSunken },
  altSatir: { ...typeScale.small, marginTop: 2 },
  baslat: { marginTop: spacing.md },
  mapButtons: { marginTop: spacing.xs },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  ayirac: { height: 1, backgroundColor: colors.line, marginTop: spacing.md, marginBottom: 2 },
  tekRota: { ...typeScale.small, paddingVertical: spacing.md },
  altRota: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  altRotaBasili: { backgroundColor: colors.surfaceSunken },
  altRotaMesafe: { ...typeScale.small },
});
