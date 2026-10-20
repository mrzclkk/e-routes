import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import {
  CircleButton,
  IconCircle,
  ListRow,
  ListSection,
  SearchBar,
  SectionHeader,
  type IconCircleTone,
  type IconName,
} from '@/components';
import { useUnifiedSearch, useVehicles } from '@/hooks';
import {
  sonAramaEkle,
  sonAramalariTemizle,
  sonAramalariYukle,
  type RecentItem,
} from '@/data/recents';
import type { PlaceResult } from '@/services';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import SearchResultRow from '@/screens/home/panels/SearchResultRow';
import type { SearchResult, Station, StationCategory } from '@/types';
import type { SearchMode } from '@/utils/sheetPanels';
import { distanceMeters } from '@/utils/geo';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type YakindaBul = {
  category: StationCategory;
  title: string;
  icon: IconName;
  tone: IconCircleTone;
};

/** "Yakında Bul" — Apple'ın kategori listesi, bizde şarj kategorileri. */
const KATEGORILER: YakindaBul[] = [
  { category: 'dc', title: 'Hızlı şarj (DC)', icon: 'bolt', tone: 'dc' },
  { category: 'hpc', title: 'Ultra hızlı (HPC 150 kW+)', icon: 'bolt', tone: 'brand' },
  { category: 'ac', title: 'AC şarj', icon: 'plug', tone: 'ac' },
  { category: 'compatible', title: 'Aracıma uygun', icon: 'car', tone: 'brand' },
  { category: 'all', title: 'Tüm istasyonlar', icon: 'boltCar', tone: 'neutral' },
];

/** Başlangıç için seçilen "Konumum" satırının kimliği — gerçek bir yer değil. */
const KONUM_KIMLIGI = 'konum';

const YER_TUTUCU: Record<SearchMode, string> = {
  explore: 'İstasyon veya yer ara',
  destination: 'Nereye?',
  origin: 'Başlangıç noktası',
  addStop: 'Durak ekle — istasyon veya yer',
};

type Props = {
  mode: SearchMode;
  /**
   * Rota modlarında (varış/başlangıç/durak) seçim buraya gider; `explore`'da
   * verilmez, seçim kartı açar. Yol tarifi paneli (B6) bağlar.
   */
  onPick?: (
    secim: { kind: 'station'; station: Station } | { kind: 'place'; place: PlaceResult },
  ) => void;
  /** Yer satırındaki rota oku — doğrudan yol tarifi (B6 bağlar). */
  onDirections?: (place: PlaceResult) => void;
};

/**
 * Birleşik arama paneli (V2, spec K6): tek kutu, iki bölüm. Boşken "Son
 * Arananlar" + "Yakında Bul"; yazınca İstasyonlar (renkli şimşek) ve Yerler
 * (gri daire + rota oku).
 */
export default function SearchPanel({ mode, onPick, onDirections }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const { location, focusCoords } = useHome();
  const { dispatch } = useSheet();
  const { defaultVehicle } = useVehicles();
  const [sorgu, setSorgu] = useState('');
  const [sonlar, setSonlar] = useState<RecentItem[]>([]);
  const { sections, loading, error } = useUnifiedSearch(sorgu, location.coords);

  useEffect(() => {
    let canli = true;
    void sonAramalariYukle().then((liste) => {
      if (canli) setSonlar(liste);
    });
    return () => {
      canli = false;
    };
  }, []);

  const kapat = () => {
    Keyboard.dismiss();
    dispatch({ type: 'pop' });
  };

  const sec = (
    secim: { kind: 'station'; station: Station } | { kind: 'place'; place: PlaceResult },
  ) => {
    Keyboard.dismiss();
    // "Konumum" bir arama sonucu değil, o anki GPS okuması: kaydedilirse "Son
    // Arananlar"da eski koordinatla kalıcı bir yer gibi duruyordu.
    if (!(secim.kind === 'place' && secim.place.id === KONUM_KIMLIGI)) void sonAramaEkle(secim);
    if (onPick) {
      onPick(secim);
      return;
    }
    // Keşif: arama paneli kartla YER DEĞİŞTİRİR — kart kapanınca ana sayfaya
    // dönülür (Apple Haritalar'da gözlenen akış).
    if (secim.kind === 'station') {
      dispatch({ type: 'replaceTop', panel: { kind: 'station', station: secim.station } });
      focusCoords(secim.station.coords);
    } else {
      dispatch({ type: 'replaceTop', panel: { kind: 'place', place: secim.place } });
      focusCoords(secim.place.coords);
    }
  };

  const metin = sorgu.trim();
  const merkez = location.coords;
  const sonucYok =
    metin.length >= 2 &&
    !loading &&
    sections.stations.length === 0 &&
    sections.places.length === 0 &&
    !error;

  return (
    <View style={styles.kap}>
      <View style={styles.baslik}>
        <SearchBar
          autoFocus
          elevated
          value={sorgu}
          onChangeText={setSorgu}
          placeholder={YER_TUTUCU[mode]}
          accessibilityLabel={YER_TUTUCU[mode]}
          style={styles.arama}
        />
        <CircleButton icon="close" accessibilityLabel="Aramayı kapat" onPress={kapat} />
      </View>

      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        {metin.length === 0 ? (
          <>
            {mode === 'origin' && location.coords ? (
              <ListSection style={styles.ilkBolum}>
                <ListRow
                  leading={<IconCircle icon="locationFill" tone="brand" />}
                  title="Konumum"
                  onPress={() =>
                    sec({
                      kind: 'place',
                      place: {
                        id: KONUM_KIMLIGI,
                        name: 'Konumum',
                        address: '',
                        coords: location.coords!,
                      },
                    })
                  }
                />
              </ListSection>
            ) : null}

            {sonlar.length > 0 ? (
              <>
                <SectionHeader
                  title="Son Arananlar"
                  actionLabel="Temizle"
                  onAction={() => {
                    void sonAramalariTemizle();
                    setSonlar([]);
                  }}
                />
                <ListSection>
                  {sonlar.map((oge) => {
                    const sonuc: SearchResult =
                      oge.kind === 'station'
                        ? {
                            kind: 'station',
                            id: `station:${oge.station.id}`,
                            station: oge.station,
                            distanceM: merkez ? distanceMeters(merkez, oge.station.coords) : null,
                          }
                        : {
                            kind: 'place',
                            id: `place:${oge.place.id}`,
                            place: oge.place,
                            distanceM: merkez ? distanceMeters(merkez, oge.place.coords) : null,
                          };
                    return (
                      <SearchResultRow
                        key={sonuc.id}
                        result={sonuc}
                        onPress={() => sec(oge)}
                        onDirections={
                          oge.kind === 'place' && onDirections
                            ? () => onDirections(oge.place)
                            : undefined
                        }
                      />
                    );
                  })}
                </ListSection>
              </>
            ) : null}

            {mode === 'explore' ? (
              <>
                <SectionHeader title="Yakında Bul" />
                <ListSection>
                  {KATEGORILER.filter((k) => k.category !== 'compatible' || defaultVehicle).map(
                    (k) => (
                      <ListRow
                        key={k.category}
                        leading={<IconCircle icon={k.icon} tone={k.tone} />}
                        title={k.title}
                        onPress={() => {
                          Keyboard.dismiss();
                          dispatch({
                            type: 'replaceTop',
                            panel: { kind: 'category', category: k.category, center: null },
                          });
                        }}
                      />
                    ),
                  )}
                </ListSection>
              </>
            ) : null}
          </>
        ) : (
          <>
            {sections.stations.length > 0 ? (
              <>
                <SectionHeader title="İstasyonlar" />
                <ListSection>
                  {sections.stations.map((r) => (
                    <SearchResultRow
                      key={r.id}
                      result={r}
                      query={metin}
                      onPress={() => sec({ kind: 'station', station: r.station })}
                    />
                  ))}
                </ListSection>
              </>
            ) : null}

            {sections.places.length > 0 ? (
              <>
                <SectionHeader title="Yerler" />
                <ListSection>
                  {sections.places.map((r) => (
                    <SearchResultRow
                      key={r.id}
                      result={r}
                      query={metin}
                      onPress={() => sec({ kind: 'place', place: r.place })}
                      onDirections={onDirections ? () => onDirections(r.place) : undefined}
                    />
                  ))}
                </ListSection>
              </>
            ) : null}

            {loading ? (
              <View style={styles.durum}>
                <ActivityIndicator color={colors.inkSoft} />
              </View>
            ) : null}
            {error ? <Text style={[styles.durumMetni, styles.hata]}>{error}</Text> : null}
            {sonucYok ? (
              <View style={styles.bosSonuc}>
                <Text style={styles.bosBaslik}>Sonuç yok</Text>
                <Text style={styles.bosIpucu}>Farklı bir yazım ya da daha kısa bir ad dene.</Text>
              </View>
            ) : null}
          </>
        )}
      </BottomSheetScrollView>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { flex: 1 },
  baslik: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  arama: { flex: 1 },
  govde: { paddingBottom: spacing.xxxl * 6 },
  ilkBolum: { marginTop: spacing.lg },
  durum: { paddingVertical: spacing.xl, alignItems: 'center' },
  durumMetni: { ...t.subheadline, textAlign: 'center', paddingVertical: spacing.xl },
  hata: { color: c.danger },
  bosSonuc: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg },
  bosBaslik: { ...t.subtitle, textAlign: 'center' },
  bosIpucu: { ...t.subheadline, textAlign: 'center' },
}));
