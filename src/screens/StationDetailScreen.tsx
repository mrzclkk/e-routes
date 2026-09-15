import { useCallback, useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BackButton, Badge, Button, Card, Input, MapAppButtons, StarRating } from '@/components';
import {
  useAuth,
  useLocation,
  useOperatorPrices,
  useStationAvailability,
  useStationRatings,
  useTomTomAttribution,
} from '@/hooks';
import { stationToPlace } from '@/services';
import type { RootStackParamList } from '@/navigation/types';
import type { Station, StationConnector, StationRating } from '@/types';
import { distanceMeters, formatDistance } from '@/utils/geo';
import { env } from '@/config/env';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

const AVAILABILITY_LABEL: Record<Station['availability'], string> = {
  available: 'Müsait',
  occupied: 'Dolu',
  unknown: 'Bilinmiyor',
};

function connectorLabel(c: StationConnector): string {
  const parcalar = [c.type === 'other' ? 'Diğer' : c.type];
  if (c.powerKw !== null) parcalar.push(`${Math.round(c.powerKw)} kW`);
  parcalar.push(`${c.count} adet`);
  return parcalar.join(' · ');
}

/** Bilgi satırı. Değer yoksa satır hiç çizilmiyor. */
/** '2026-09-07' -> '7 Eylül 2026'. Boşsa olduğu gibi bırakıyor. */
function tarifeTarihi(isoTarih: string): string {
  if (!isoTarih) return 'bilinmeyen tarihte';
  const t = new Date(isoTarih);
  if (Number.isNaN(t.getTime())) return isoTarih;
  return t.toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' });
}

function Satir({ etiket, deger }: { etiket: string; deger: string | null }) {
  if (!deger) return null;
  return (
    <View style={styles.bilgiSatiri}>
      <Text style={styles.bilgiEtiket}>{etiket}</Text>
      <Text style={styles.bilgiDeger}>{deger}</Text>
    </View>
  );
}

/**
 * Kullanıcının kendi puanı: gösterim ve düzenleme.
 *
 * Ayrı bir bileşen olmasının sebebi durum başlatma: form alanları
 * `useState(myRating?.score ?? 0)` ile kuruluyor ve bu YALNIZCA ilk render'da
 * çalışıyor. Puanlar Firestore'dan asenkron geldiği için ilk render'da
 * `myRating` henüz `null`; aynı bileşende kalsaydı form boş açılır ve veri
 * gelince kendini düzeltmezdi. Üstte `key={myRating?.id ?? 'yeni'}` verilerek
 * puan geldiğinde bileşen yeniden kuruluyor ve alanlar dolu başlıyor.
 *
 * (Faz 2'de araç düzenleme formunda aynı hata yaşanmıştı; oradaki çözüm
 * listeyi mağazaya taşımaktı, burada tek belge olduğu için anahtar yetiyor.)
 */
function KendiPuanin({
  myRating,
  busy,
  error,
  onSubmit,
  onDelete,
}: {
  myRating: StationRating | null;
  busy: boolean;
  error: string | null;
  onSubmit: (score: number, comment: string | null) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}) {
  const [puan, setPuan] = useState(myRating?.score ?? 0);
  const [yorum, setYorum] = useState(myRating?.comment ?? '');
  const [duzenleniyor, setDuzenleniyor] = useState(myRating === null);

  const puaniGonder = async () => {
    if (puan < 1) return;
    if (await onSubmit(puan, yorum.trim() || null)) setDuzenleniyor(false);
  };

  const puaniSil = async () => {
    if (await onDelete()) {
      setPuan(0);
      setYorum('');
      setDuzenleniyor(true);
    }
  };

  if (!duzenleniyor) {
    return (
      <Card>
        <View style={styles.kendiPuanBasligi}>
          <Text style={typeScale.subtitle}>Senin puanın</Text>
          <StarRating value={myRating?.score ?? 0} size={18} />
        </View>
        {myRating?.comment ? <Text style={styles.kendiYorum}>{myRating.comment}</Text> : null}
        {error ? <Text style={styles.hata}>{error}</Text> : null}
        <View style={styles.butonlar}>
          <Button label="Düzenle" variant="secondary" onPress={() => setDuzenleniyor(true)} />
          <Button label="Puanı sil" variant="quiet" loading={busy} onPress={puaniSil} />
        </View>
      </Card>
    );
  }

  return (
    <Card>
      <Text style={typeScale.subtitle}>
        {myRating ? 'Puanını güncelle' : 'Bu istasyonu değerlendir'}
      </Text>
      <View style={styles.puanGiris}>
        <StarRating
          value={puan}
          onChange={setPuan}
          size={32}
          disabled={busy}
          accessibilityLabel="Puanın"
        />
      </View>
      <Input
        label="Yorum"
        value={yorum}
        onChangeText={setYorum}
        placeholder="İstediğin gibi çalıştı mı? (isteğe bağlı)"
        multiline
        editable={!busy}
        containerStyle={styles.yorumAlani}
      />
      {error ? <Text style={styles.hata}>{error}</Text> : null}
      <View style={styles.butonlar}>
        <Button
          label={myRating ? 'Güncelle' : 'Puanı gönder'}
          block
          loading={busy}
          disabled={puan < 1}
          onPress={puaniGonder}
        />
        {myRating ? (
          <Button
            label="Vazgeç"
            variant="quiet"
            block
            onPress={() => {
              setPuan(myRating.score);
              setYorum(myRating.comment ?? '');
              setDuzenleniyor(false);
            }}
          />
        ) : null}
      </View>
    </Card>
  );
}

export default function StationDetailScreen() {
  const navigation = useNavigation();
  const { station } = useRoute<RouteProp<RootStackParamList, 'StationDetail'>>().params;
  const { coords } = useLocation();
  const { isGuest } = useAuth();
  const {
    summary,
    ratings,
    myRating,
    loading,
    error,
    busy,
    safetyBusyUserId,
    safetyError,
    submitRating,
    removeRating,
    reportRating,
    blockRatingAuthor,
  } = useStationRatings(station.id);
  const { summary: doluluk, supported: dolulukVar } = useStationAvailability(station);
  // Operatör tarifesi: fiyat sağlayıcıdan gelmediği için tek kaynağımız bu.
  const { priceFor } = useOperatorPrices();
  const tarife = priceFor(station);
  const tomtomAtfi = useTomTomAttribution();

  /** Rota sekmesine geç, varış noktası bu istasyon olsun. */
  const rotaOlustur = useCallback(
    () =>
      navigation.navigate('Tabs', {
        screen: 'Route',
        params: { destination: stationToPlace(station) },
      }),
    [navigation, station],
  );

  const uzaklik = coords ? distanceMeters(coords, station.coords) : null;

  const yorumuSikayetEt = useCallback(
    (rating: StationRating) => {
      Alert.alert(
        'Yorumu şikâyet et',
        'Bu yorum moderasyon ekibine gönderilecek. Yorumu yazan kullanıcı da senin için engellenecek.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Şikâyet et',
            style: 'destructive',
            onPress: () => {
              void reportRating(rating).then((ok) => {
                if (ok) Alert.alert('Şikâyet alındı', 'Yorum gizlendi ve kullanıcı engellendi.');
              });
            },
          },
        ],
      );
    },
    [reportRating],
  );

  const yorumSahibiniEngelle = useCallback(
    (rating: StationRating) => {
      Alert.alert(
        'Kullanıcıyı engelle',
        'Bu kullanıcının puanları ve yorumları artık sana gösterilmeyecek.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Engelle',
            style: 'destructive',
            onPress: () => void blockRatingAuthor(rating),
          },
        ],
      );
    },
    [blockRatingAuthor],
  );

  /**
   * Cihazın kendi harita uygulamasında aç. Yol tarifi Faz 7'de uygulamanın
   * içine gelecek; o zamana kadar kullanıcıyı çıkmaza sokmamak için dışarı
   * yönlendiriyoruz.
   */

  return (
    <View style={styles.dolu}>
      <SafeAreaView edges={['top']} style={styles.hdr}>
        <BackButton />
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Küçük harita önizlemesi. Dokunma kapalı: burada harita gezilmiyor,
          sadece "neresi" sorusu cevaplanıyor. */}
        {env.googleMapsConfigured ? (
          <View style={styles.haritaKutusu}>
            <MapView
              provider={PROVIDER_GOOGLE}
              style={StyleSheet.absoluteFill}
              initialRegion={{
                ...station.coords,
                latitudeDelta: 0.008,
                longitudeDelta: 0.008,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              toolbarEnabled={false}
            >
              <Marker
                coordinate={station.coords}
                pinColor={station.currentType === 'dc' ? colors.dc : colors.ac}
              />
            </MapView>
          </View>
        ) : null}

        <View style={styles.baslik}>
          <Text style={typeScale.display}>{station.name}</Text>
          {station.currentType !== 'unknown' ? (
            <View style={styles.rozetler}>
              <Badge
                label={station.currentType.toUpperCase()}
                tone={station.currentType === 'dc' ? 'dc' : 'ac'}
              />
            </View>
          ) : null}
        </View>

        {/* Apple'ın yer kartındaki "Nüfus / Yükseklik / Alan" şeridinin
            karşılığı: üç sayısal veri yan yana, üstte etiket altta değer. */}
        <View style={styles.istatistikSeridi}>
          <Istatistik
            etiket="Güç"
            deger={station.maxPowerKw !== null ? `${Math.round(station.maxPowerKw)} kW` : '—'}
          />
          <View style={styles.istatistikAyrac} />
          <Istatistik etiket="Soket" deger={String(station.connectorCount)} />
          <View style={styles.istatistikAyrac} />
          <Istatistik etiket="Uzaklık" deger={uzaklik === null ? '—' : formatDistance(uzaklik)} />
        </View>

        <Card>
          <Satir etiket="İşletmeci" deger={station.operator} />
          <Satir etiket="Adres" deger={station.address} />
          <Satir
            etiket="Konum"
            deger={[station.province, station.town].filter(Boolean).join(' · ') || null}
          />
          <Satir etiket="Uzaklık" deger={uzaklik === null ? null : `${formatDistance(uzaklik)} `} />
          {/* Fiyat: sağlayıcıdan gelmiyor (TomTom `price` alanını hiç
            doldurmuyor), operatörün ilan ettiği tarifeden geliyor. Kesin
            tutar DEĞİL -- ZES kendi sayfasında "lokasyon bazlı değişebilir"
            diyor -- o yüzden "yaklaşık" ve okunma tarihiyle gösteriliyor. */}
          <Satir
            etiket="Fiyat"
            deger={
              tarife
                ? `≈ ${tarife.pricePerKwh.toLocaleString('tr')} ₺/kWh · ${tarife.tier} tarifesi`
                : (station.price ?? 'Bilinmiyor')
            }
          />
          {tarife ? (
            <Text style={styles.tarifeNotu}>
              {tarife.operator} ilan ettiği tarife, {tarifeTarihi(tarife.checkedAt)} alındı. Fiyat
              istasyona göre değişebilir; kesin tutar için operatörün uygulamasına bak.
            </Text>
          ) : null}
          {/* Canlı doluluk TomTom'dan geliyor ve 3 dakikada bir tazeleniyor.
            Her istasyonda yok; olmayanlarda eski "Bilinmiyor" metni kalıyor,
            boş bir gösterge çizmiyoruz. */}
          <Satir
            etiket="Durum"
            deger={
              dolulukVar && doluluk
                ? `${doluluk.available} müsait · ${doluluk.occupied} dolu (${doluluk.total} soket)`
                : AVAILABILITY_LABEL[station.availability]
            }
          />

          {station.connectors.length > 0 ? (
            <View style={styles.soketler}>
              <Text style={styles.bilgiEtiket}>Soketler</Text>
              {station.connectors.map((c, i) => (
                <Text key={`${c.type}-${i}`} style={styles.soketSatiri}>
                  {connectorLabel(c)}
                </Text>
              ))}
            </View>
          ) : null}

          {/* Detaya her yerden geliniyordu ama buradan rotaya dönüş yoktu:
            kullanıcı geri gidip istasyonu listede yeniden bulmak zorundaydı.
            "Harita uygulamasında aç" HARİCİ uygulamayı açıyor, bu ise
            uygulamanın kendi Rota sekmesini kuruyor -- ikisi farklı iş. */}
          <Button label="Rota oluştur" block onPress={rotaOlustur} style={styles.haritaButonu} />
          {/* Yol tarifini harita uygulamasına devretme: iki seçenek de kartın
            içinde, tek dokunuş. Eskiden tek buton + alttan açılan seçici
            vardı, "hangi uygulama" sorusu fazladan iki dokunuş demekti. */}
          <Text style={styles.haritaEtiketi}>Yol tarifi</Text>
          <MapAppButtons
            destination={station.coords}
            destinationLabel={station.name}
            style={styles.haritaButonlari}
          />
        </Card>

        {/* ---------------- Puanlar ---------------- */}

        <View style={styles.bolum}>
          <Text style={typeScale.title}>Puanlar</Text>
          <Text style={typeScale.small}>
            Hakaret, tehdit, ayrımcılık, cinsel içerik ve spam yasaktır. Kurallara uymayan yorumları
            şikâyet edebilir veya yorumun sahibini engelleyebilirsin.
          </Text>

          <Card>
            {summary.average === null ? (
              <Text style={typeScale.bodySoft}>
                Bu istasyona henüz puan verilmemiş. İlk sen ol.
              </Text>
            ) : (
              <View style={styles.ozet}>
                <Text style={styles.ortalama}>{summary.average.toFixed(1)}</Text>
                <View style={styles.ozetSag}>
                  <StarRating value={summary.average} size={18} />
                  <Text style={typeScale.small}>{summary.count} değerlendirme</Text>
                </View>
              </View>
            )}
          </Card>

          {loading ? (
            /* Puanlar gelmeden formu çizmiyoruz: daha önce puan vermiş bir
             kullanıcıya bir an "bu istasyonu değerlendir" formu çakıyordu. */
            <Card>
              <ActivityIndicator color={colors.inkSoft} />
            </Card>
          ) : isGuest ? (
            <Card>
              <Text style={typeScale.body}>Puan vermek için hesap gerekiyor.</Text>
              <Text style={styles.misafirAciklama}>
                Misafir olarak geziyorsun. Hesap açarsan puanların ve araç profilin kaydedilir.
              </Text>
            </Card>
          ) : (
            /* `key` kritik: puan Firestore'dan asenkron geliyor, geldiğinde
             bileşen yeniden kurulup form alanlarını dolu başlatıyor.
             Anahtar kullanıcının uid'si olduğu için sonraki güncellemelerde
             yeniden kurulum OLMUYOR — yani yazarken form sıfırlanmıyor. */
            <KendiPuanin
              key={myRating?.id ?? 'yeni'}
              myRating={myRating}
              busy={busy}
              error={error}
              onSubmit={submitRating}
              onDelete={removeRating}
            />
          )}

          {safetyError ? <Text style={styles.hata}>{safetyError}</Text> : null}

          {ratings.filter((r) => r.userId !== myRating?.userId).length > 0 ? (
            <View style={styles.yorumlar}>
              {ratings
                .filter((r) => r.userId !== myRating?.userId)
                .map((r) => (
                  <Card key={r.id}>
                    <View style={styles.yorumBasligi}>
                      <Text style={typeScale.subtitle}>{r.authorName ?? 'Bir kullanıcı'}</Text>
                      <StarRating value={r.score} size={14} />
                    </View>
                    <Text style={styles.yorumMetni}>{r.comment}</Text>
                    <View style={styles.yorumEylemleri}>
                      <Button
                        label="Şikâyet et"
                        variant="quiet"
                        disabled={safetyBusyUserId === r.userId}
                        onPress={() => yorumuSikayetEt(r)}
                        style={styles.yorumEylemi}
                      />
                      <Button
                        label="Kullanıcıyı engelle"
                        variant="secondary"
                        loading={safetyBusyUserId === r.userId}
                        onPress={() => yorumSahibiniEngelle(r)}
                        style={styles.yorumEylemiTehlike}
                      />
                    </View>
                  </Card>
                ))}
            </View>
          ) : null}
        </View>

        <View style={styles.dipnot}>
          <MaterialCommunityIcons name="information-outline" size={16} color={colors.inkMuted} />
          <Text style={styles.dipnotMetni}>
            İstasyon bilgileri{' '}
            {station.source === 'tomtom'
              ? 'TomTom'
              : station.source === 'google'
                ? 'Google Maps'
                : 'Open Charge Map'}
            &apos;ten geliyor.
          </Text>
        </View>
        {/* Kullanım şartları Madde 17.3: TomTom'un otomatik ürettiği bir
            logo/telif yoksa geliştirici Copyright API'yi çağırıp göstermeli. */}
        {station.source === 'tomtom' ? <Text style={styles.atif}>{tomtomAtfi}</Text> : null}
        {station.source === 'ocm' ? (
          <Text style={styles.atif}>
            Veri sağlayıcısı: {station.attribution?.provider ?? 'Open Charge Map katkıcıları'} ·{' '}
            {station.attribution?.license ?? 'CC BY 4.0'}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

/** İstatistik şeridinin tek sütunu: üstte etiket, altta sayısal değer. */
function Istatistik({ etiket, deger }: { etiket: string; deger: string }) {
  return (
    <View style={styles.istatistik}>
      <Text style={typeScale.caption}>{etiket}</Text>
      <Text style={typeScale.data}>{deger}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.paper },
  hdr: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
    backgroundColor: colors.paper,
    flexGrow: 1,
  },
  istatistikSeridi: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    paddingVertical: spacing.lg,
    ...elevation.resting,
  },
  istatistik: { flex: 1, alignItems: 'center', gap: 2 },
  istatistikAyrac: { width: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  haritaKutusu: {
    height: 160,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  baslik: { gap: spacing.md },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },

  bilgiSatiri: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 3,
  },
  bilgiEtiket: { ...typeScale.small, color: colors.inkSoft },
  bilgiDeger: { ...typeScale.small, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  tarifeNotu: { ...typeScale.caption, color: colors.inkSoft, marginTop: spacing.xs },
  soketler: { gap: 2, marginTop: spacing.sm },
  soketSatiri: { ...typeScale.small, color: colors.ink },
  haritaButonu: { marginTop: spacing.lg },
  haritaEtiketi: { ...typeScale.small, color: colors.inkSoft, marginTop: spacing.lg },
  haritaButonlari: { marginTop: spacing.sm },

  bolum: { gap: spacing.md },
  ozet: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ortalama: { ...typeScale.display, fontSize: 40, lineHeight: 44 },
  ozetSag: { gap: spacing.xs },

  puanGiris: { marginTop: spacing.md, marginBottom: spacing.lg },
  yorumAlani: { marginBottom: spacing.md },
  butonlar: { gap: spacing.sm, marginTop: spacing.md },
  hata: { ...typeScale.small, color: colors.danger, marginBottom: spacing.sm },

  kendiPuanBasligi: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  kendiYorum: { ...typeScale.body, marginTop: spacing.sm },
  misafirAciklama: { ...typeScale.small, marginTop: spacing.xs },

  yorumlar: { gap: spacing.md },
  yorumEylemleri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  yorumEylemi: { flex: 1, paddingHorizontal: spacing.sm },
  // "Hesabı sil" (SettingsScreen) ile aynı desen: yıkıcı eylem kırmızı
  // çerçeveyle işaretlenir, dolgu rengi secondary'den (beyaz) değişmez.
  yorumEylemiTehlike: { flex: 1, paddingHorizontal: spacing.sm, borderColor: colors.danger },
  yorumBasligi: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  yorumMetni: { ...typeScale.body, marginTop: spacing.sm },

  dipnot: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dipnotMetni: { ...typeScale.caption },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
