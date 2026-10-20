import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import {
  Button,
  CircleButton,
  IconCircle,
  ListRow,
  ListSection,
  SearchBar,
  SectionHeader,
} from '@/components';
import { useAuth, useLiveLocation, useTomTomAttribution, useVehicles } from '@/hooks';
import { sonAramalariYukle, type RecentItem } from '@/data/recents';
import { passesStationFilters, useStationFilters } from '@/store/stationFilters';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import { hassasKonumIste, yaklasikKonumMu } from '@/screens/home/hassasKonum';
import { konumBekleniyorMu } from '@/screens/home/konumDurumu';
import SearchResultRow from '@/screens/home/panels/SearchResultRow';
import type { SearchResult, Station } from '@/types';
import { distanceMeters } from '@/utils/geo';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

/** Görünen addan iki baş harf ("Selim Şen" → "SŞ"); yoksa e-postanın ilk harfi. */
function basHarfler(ad: string | null | undefined, eposta: string | null | undefined): string {
  const parcalar = (ad ?? '').trim().split(/\s+/).filter(Boolean);
  if (parcalar.length > 0) {
    return parcalar
      .slice(0, 2)
      .map((p) => p.charAt(0).toLocaleUpperCase('tr'))
      .join('');
  }
  return (eposta ?? '').charAt(0).toLocaleUpperCase('tr');
}

/** Ana sayfada gösterilen satır sayısı — fazlası bölüm başlığının › ile. */
const BOLUM_SATIRI = 3;

/**
 * Arama satırı: kutu + profil dairesi (Apple Haritalar kapsülü). Kutu burada
 * yazılamaz; dokununca arama paneli büyük basamakta odaklanarak açılır.
 */
export function HomeSearchRow() {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { top, dispatch } = useSheet();
  const { isGuest, user, profile } = useAuth();
  const harfler = isGuest ? '' : basHarfler(profile?.displayName ?? user?.displayName, user?.email);

  return (
    <View style={styles.aramaSatiri}>
      <SearchBar
        readOnly
        value=""
        onChangeText={() => undefined}
        placeholder="İstasyon veya yer ara"
        accessibilityLabel="İstasyon veya yer ara"
        onFocus={() => dispatch({ type: 'push', panel: { kind: 'search', mode: 'explore' } })}
        // Büyük basamakta Apple deseni: opak zemin üstünde beyaz, gölgeli kutu.
        elevated={top.detent === 'large'}
        style={styles.arama}
      />
      <CircleButton
        icon={harfler ? undefined : 'person'}
        accessibilityLabel={isGuest ? 'Misafir hesabı ve ayarlar' : 'Hesap ve ayarlar'}
        onPress={() => navigation.navigate('Account')}
        iconColor={colors.inkSoft}
      >
        {harfler ? (
          <View style={styles.avatar}>
            <Text style={styles.avatarMetni} maxFontSizeMultiplier={1.2}>
              {harfler}
            </Text>
          </View>
        ) : undefined}
      </CircleButton>
    </View>
  );
}

function sonucaCevir(oge: RecentItem, merkez: { latitude: number; longitude: number } | null) {
  if (oge.kind === 'station') {
    return {
      kind: 'station',
      id: `station:${oge.station.id}`,
      station: oge.station,
      distanceM: merkez ? distanceMeters(merkez, oge.station.coords) : null,
    } satisfies SearchResult;
  }
  return {
    kind: 'place',
    id: `place:${oge.place.id}`,
    place: oge.place,
    distanceM: merkez ? distanceMeters(merkez, oge.place.coords) : null,
  } satisfies SearchResult;
}

/**
 * `home` paneli (V2, spec "Panellerin ayrıntısı → home").
 *
 * Küçük basamakta yalnız arama satırı görünür; gövde kapsülün altındaki
 * yüzme boşluğunda görünmesin diye küçük basamakta saydam — sayfa yukarı
 * çekildikçe belirir.
 */
export default function HomePanel() {
  const styles = useStyles();
  const { location, focusCoords } = useHome();
  const { top, dispatch, animatedIndex } = useSheet();
  const {
    nearestStations,
    error: istasyonHatasi,
    retry: istasyonlariTekrarDene,
  } = useLiveLocation(location.coords);
  const tomtomAtfi = useTomTomAttribution();
  const [sonlar, setSonlar] = useState<RecentItem[]>([]);

  // Ana sayfa her göründüğünde (aramadan/karttan dönüşte) son arananları tazele.
  useEffect(() => {
    let canli = true;
    void sonAramalariYukle().then((liste) => {
      if (canli) setSonlar(liste);
    });
    return () => {
      canli = false;
    };
  }, []);

  const govdeStili = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.get(), [0, 0.5], [0, 1], Extrapolation.CLAMP),
  }));

  const istasyonAc = (station: Station) => {
    dispatch({ type: 'push', panel: { kind: 'station', station } });
    focusCoords(station.coords);
  };

  // Önizleme, "›" ile açılan tam listeyle (StationListPanel) aynı ortak
  // filtreden geçer; yoksa "yalnız DC" seçiliyken burada AC istasyon çıkıyordu.
  const { defaultVehicle } = useVehicles();
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);
  const filtre = { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm };
  const yakinlar = nearestStations
    .filter(({ station }) =>
      passesStationFilters(station, filtre, defaultVehicle?.connectorTypes, location.coords),
    )
    .slice(0, BOLUM_SATIRI);
  const merkez = location.coords;

  return (
    <View style={styles.kap}>
      <HomeSearchRow />
      <Animated.View style={[styles.kap, govdeStili]}>
        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.govde}
          // Küçük basamakta gövde kaydırılmasın: sürükleme sayfayı büyütsün.
          scrollEnabled={top.detent !== 'collapsed'}
        >
          {location.status === 'denied' ? (
            <>
              <SectionHeader title="Konum izni gerekli" />
              <ListSection footer="Konumun yakındaki istasyonları bulmak ve rota hesaplamak için kullanılır; hesabına kaydedilmez.">
                <ListRow
                  leading={<IconCircle icon="location" tone="brand" />}
                  title="Sana en yakın şarj istasyonlarını gösterebilmek için konumunu bilmemiz gerekiyor."
                  titleLines={3}
                />
              </ListSection>
              <Button
                label={location.canAskAgain ? 'Konum iznini ver' : 'Ayarları aç'}
                block
                onPress={() =>
                  location.canAskAgain ? void location.request() : void Linking.openSettings()
                }
                style={styles.izinButonu}
              />
            </>
          ) : null}

          {konumBekleniyorMu(location) ? (
            <ListSection>
              <ListRow
                leading={<IconCircle icon="location" tone="neutral" />}
                title="Konumun bekleniyor…"
                subtitle={location.error ?? 'Birkaç saniye sürebilir. Yeniden denemek için dokun.'}
                // "Beni bul" ile aynı tek seferlik okuma: Android'de Google'ın
                // Konum Doğruluğu penceresini sunabilir (N13'ün açma yolu).
                onPress={() => void location.refresh()}
              />
            </ListSection>
          ) : yaklasikKonumMu(location) ? (
            <ListSection>
              <ListRow
                leading={<IconCircle icon="location" tone="neutral" />}
                title="Yaklaşık konum açık"
                subtitle="Mesafeler 1–3 km şaşabilir. Tam konumu açmak için dokun."
                chevron
                onPress={() => void hassasKonumIste(location)}
              />
            </ListSection>
          ) : istasyonHatasi && yakinlar.length === 0 ? (
            // İl yüklemesi hata verdi (uygulama denetimi 2026-09-28, D2):
            // "Konumun bekleniyor…" satırıyla aynı desen. Depo arka planda
            // kendiliğinden yeniden deniyor; dokununca hemen dener.
            <ListSection>
              <ListRow
                leading={<IconCircle icon="warning" tone="neutral" />}
                title="Bağlantı bekleniyor…"
                // Hata metnini tekrarlamıyoruz: "…tekrar dene." + bu cümle iki
                // satıra sığmayıp kesiliyordu (emülatör testi 2026-09-29).
                subtitle="Yakındaki istasyonlar yüklenemedi. Yeniden denemek için dokun."
                onPress={istasyonlariTekrarDene}
              />
            </ListSection>
          ) : null}

          {yakinlar.length > 0 ? (
            <>
              <SectionHeader
                title="Yakındaki İstasyonlar"
                onPress={() => dispatch({ type: 'push', panel: { kind: 'stationList' } })}
              />
              <ListSection>
                {yakinlar.map(({ station, distanceMeters: d }) => (
                  <SearchResultRow
                    key={station.id}
                    result={{ kind: 'station', id: station.id, station, distanceM: d }}
                    onPress={() => istasyonAc(station)}
                  />
                ))}
              </ListSection>
            </>
          ) : null}

          {sonlar.length > 0 ? (
            <>
              <SectionHeader
                title="Son Arananlar"
                onPress={() =>
                  dispatch({ type: 'push', panel: { kind: 'search', mode: 'explore' } })
                }
              />
              <ListSection>
                {sonlar.slice(0, BOLUM_SATIRI).map((oge) => {
                  const sonuc = sonucaCevir(oge, merkez);
                  return (
                    <SearchResultRow
                      key={sonuc.id}
                      result={sonuc}
                      onPress={() => {
                        if (oge.kind === 'station') istasyonAc(oge.station);
                        else {
                          dispatch({ type: 'push', panel: { kind: 'place', place: oge.place } });
                          focusCoords(oge.place.coords);
                        }
                      }}
                    />
                  );
                })}
              </ListSection>
            </>
          ) : null}

          {nearestStations.some(({ station }) => station.source === 'tomtom') ? (
            // Atıf yalnız listede gerçekten TomTom kaynaklı istasyon varken (Madde 17.3).
            <Text style={styles.atif}>{tomtomAtfi}</Text>
          ) : null}
        </BottomSheetScrollView>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { flex: 1 },
  aramaSatiri: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  arama: { flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.brandFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMetni: { ...t.headline, color: c.onInk },
  govde: { paddingBottom: spacing.xxxl * 2 },
  izinButonu: { marginTop: spacing.md },
  atif: { ...t.footnote, textAlign: 'center', marginTop: spacing.xl },
}));
