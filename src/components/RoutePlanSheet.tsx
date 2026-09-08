import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import BottomDrawer from '@/components/BottomDrawer';
import Button from '@/components/Button';
import MapAppButtons from '@/components/MapAppButtons';
import { formatDuration, type Coords, type Route } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, spacing, type as typeScale } from '@/theme';

type Props = {
  routes: Route[];
  selected: Route;
  onSelect: (id: string) => void;
  destination: Coords;
  destinationLabel: string;
  origin: Coords | null;
};

/**
 * Kapalıyken görünen yükseklik — özet + "Rotayı Başlat" + harita uygulaması
 * butonları + atıf sığacak kadar. Alternatif rota listesi yalnız açıkken.
 */
const PEEK_H = 264;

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
 * paketi eklenmiyor). Kapalı: özet + `[Rotayı Başlat]` (Spec 2B'ye kadar
 * devre dışı) + Apple/Google Haritalar + atıf. Açık (yukarı çek): +
 * alternatif rota listesi.
 */
export default function RoutePlanSheet({
  routes,
  selected,
  onSelect,
  destination,
  destinationLabel,
  origin,
}: Props) {
  const { height } = useWindowDimensions();
  const [acik, setAcik] = useState(false);

  const digerRotalar = routes.filter((r) => r.id !== selected.id);
  const acikYukseklik = Math.max(
    PEEK_H + 44,
    Math.min(Math.round(height * 0.55), PEEK_H + 48 + digerRotalar.length * 52),
  );

  return (
    <BottomDrawer
      peekHeight={PEEK_H}
      expandedHeight={acikYukseklik}
      expanded={acik}
      onExpandedChange={setAcik}
      peekLabel=""
    >
      <View style={styles.govde}>
        <Text style={typeScale.title}>{formatDuration(selected.durationSeconds)}</Text>
        <Text style={styles.altSatir}>
          {`Varış ${varisSaati(selected.durationSeconds)} · ${formatDistance(selected.distanceMeters)}`}
          {selected.id === 'route-0' ? ' · en hızlı' : ''}
        </Text>

        <Button label="Rotayı Başlat" block disabled onPress={() => {}} style={styles.baslat} />
        {/* Spec 2B: `disabled` kalkar, NavScreen'e yönlendirir. */}
        <Text style={styles.yakinda}>Rotayı Başlat yakında — şimdilik Google/Apple ile.</Text>
        <MapAppButtons
          destination={destination}
          destinationLabel={destinationLabel}
          origin={origin}
          style={styles.mapButtons}
        />

        <Text style={styles.atif}>Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM</Text>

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
              <Text style={typeScale.body}>{formatDuration(r.durationSeconds)}</Text>
              <Text style={styles.altRotaMesafe}>{formatDistance(r.distanceMeters)}</Text>
            </Pressable>
          ))
        )}
      </View>
    </BottomDrawer>
  );
}

const styles = StyleSheet.create({
  govde: { paddingHorizontal: spacing.xl },
  altSatir: { ...typeScale.small, marginTop: spacing.xs, marginBottom: spacing.md },
  baslat: { opacity: 0.5 },
  yakinda: { ...typeScale.caption, color: colors.inkMuted, marginTop: spacing.sm },
  mapButtons: { marginTop: spacing.sm },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  ayirac: { height: 1, backgroundColor: colors.line, marginVertical: spacing.md },
  tekRota: { ...typeScale.small },
  altRota: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  altRotaBasili: { backgroundColor: colors.surfaceSunken },
  altRotaMesafe: { ...typeScale.small },
});
