import { useCallback } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import { useNavigation } from '@react-navigation/native';
import ActionTile from '@/components/ActionTile';
import { secimSor } from '@/components/actionSheet';
import CircleButton from '@/components/CircleButton';
import IconCircle from '@/components/IconCircle';
import ListRow from '@/components/ListRow';
import ListSection from '@/components/ListSection';
import SectionHeader from '@/components/SectionHeader';
import StarRating from '@/components/StarRating';
import { destekEpostasiAc } from '@/components/destekEpostasiAc';
import {
  useAuth,
  useOperatorPrices,
  useStationAvailability,
  useStationRatings,
  useTomTomAttribution,
} from '@/hooks';
import { mapAppOptions, openDirections } from '@/services';
import type { Station, StationConnector, StationRating } from '@/types';
import { misafirdenCikOnayi } from '@/utils/guestExit';
import { formatDistance } from '@/utils/geo';
import { spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

const DC_SOKETLER = new Set<string>(['CCS2', 'CHAdeMO', 'Tesla']);

const DOLULUK: Record<Station['availability'], string> = {
  available: 'Müsait',
  occupied: 'Dolu',
  unknown: 'Bilinmiyor',
};

const ERISIM: Record<NonNullable<Station['access']>, string> = {
  public: 'Halka açık',
  restricted: 'Özel (EPDK)',
  unknown: 'Bilinmiyor',
};

/** '2026-09-07' → '7 Eylül 2026'. */
function tarifeTarihi(isoTarih: string): string {
  if (!isoTarih) return 'bilinmeyen tarihte';
  const t = new Date(isoTarih);
  if (Number.isNaN(t.getTime())) return isoTarih;
  return t.toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' });
}

function soketBasligi(c: StationConnector): string {
  return c.type === 'other' ? 'Diğer' : c.type;
}

function kaynakAdi(station: Station): string {
  // EPDK kayıtları `source: 'ocm'` ile saklanıyor (bkz. scripts/epdkStations.ts).
  if (station.id.startsWith('epdk:')) return 'EPDK Şarj@TR';
  if (station.source === 'tomtom') return 'TomTom';
  if (station.source === 'google') return 'Google Maps';
  return 'Open Charge Map';
}

type Props = {
  station: Station;
  distanceM: number | null;
  /** Verilirse birincil "Yol tarifi" karosu görünür (sürüş ekranında verilmez). */
  onDirections?: () => void;
  /**
   * Verilirse "Durağa ekle" karosu görünür — yalnız bir ROTA varken (sürüş
   * ekranı ya da yol tarifi açıkken ana ekran). `eklendi`: zaten ara durak,
   * karo "Rotada" olup pasifleşir. "Yol tarifi" karosu yoksa (sürüş) birincil
   * eylem odur.
   */
  durak?: { eklendi: boolean; onEkle: () => void };
};

/**
 * İstasyon kartının içeriği — Apple Haritalar yer kartı düzeni (V2, spec
 * "station"): üç eylem karosu, sonra gruplu bölümler. Ana sayfanın istasyon
 * paneli ve sürüş ekranından açılan `StationDetail` sayfası aynı içeriği
 * kullanır; kaydırma kabını çağıran verir.
 *
 * v1 `StationDetailScreen`'in bütün akışları korunur: canlı doluluk,
 * operatör tarifesi (yaklaşık), puan özeti, şikâyet et / kullanıcıyı engelle,
 * kaynak atıfları (TomTom, OCM lisansı).
 */
export default function StationDetailContent({ station, distanceM, onDirections, durak }: Props) {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const navigation = useNavigation();
  const { isGuest, signOut } = useAuth();
  const {
    summary,
    ratings,
    myRating,
    loading,
    safetyBusyUserId,
    safetyError,
    reportRating,
    blockRatingAuthor,
  } = useStationRatings(station.id);
  const { summary: doluluk, supported: dolulukVar } = useStationAvailability(station);
  const { priceFor } = useOperatorPrices();
  const tarife = priceFor(station);
  const tomtomAtfi = useTomTomAttribution();

  const haritalardaAc = useCallback(() => {
    secimSor(
      'Yol tarifini aç',
      mapAppOptions().map((secenek) => ({
        label: secenek.label,
        onPress: () => {
          void openDirections(secenek.id, station.coords, station.name).then((acildi) => {
            if (!acildi) uyariGoster('Açılamadı', 'Uygulama kaldırılmış olabilir, diğerini dene.');
          });
        },
      })),
    );
  }, [station]);

  const puanVer = useCallback(() => {
    if (isGuest) {
      uyariGoster(
        'Hesap gerekiyor',
        'Puan ve yorum için hesap aç ya da giriş yap. Misafir hesabın silinir.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Giriş yap', onPress: () => misafirdenCikOnayi(signOut) },
        ],
      );
      return;
    }
    navigation.navigate('RateStation', { station });
  }, [isGuest, navigation, signOut, station]);

  const yorumMenusu = useCallback(
    (rating: StationRating) => {
      secimSor(rating.authorName ?? 'Bir kullanıcı', [
        {
          label: 'Yorumu şikâyet et',
          destructive: true,
          onPress: () =>
            uyariGoster(
              'Yorumu şikâyet et',
              'Bu yorum moderasyon ekibine gönderilecek. Yorumu yazan kullanıcı da senin için engellenecek.',
              [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Şikâyet et',
                  style: 'destructive',
                  onPress: () => {
                    void reportRating(rating).then((ok) => {
                      if (ok) {
                        uyariGoster('Şikâyet alındı', 'Yorum gizlendi ve kullanıcı engellendi.');
                      }
                    });
                  },
                },
              ],
            ),
        },
        {
          label: 'Kullanıcıyı engelle',
          destructive: true,
          onPress: () =>
            uyariGoster(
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
            ),
        },
      ]);
    },
    [reportRating, blockRatingAuthor],
  );

  // Dört karo yan yana (Yol tarifi + Durağa ekle + iki sabit): dar karoda kompakt yazı.
  const kompakt = Boolean(onDirections && durak);
  const digerYorumlar = ratings.filter((r) => r.userId !== myRating?.userId);
  const konum = [station.province, station.town].filter(Boolean).join(' · ');

  return (
    <View>
      <View style={styles.karolar}>
        {onDirections ? (
          <ActionTile
            icon="car"
            label={distanceM !== null ? formatDistance(distanceM) : 'Yol tarifi'}
            accessibilityLabel="Yol tarifi"
            variant="primary"
            kompakt={kompakt}
            onPress={onDirections}
          />
        ) : null}
        {durak ? (
          <ActionTile
            icon={durak.eklendi ? 'checkmark' : 'plus'}
            label={durak.eklendi ? 'Rotada' : 'Durağa ekle'}
            accessibilityLabel={durak.eklendi ? 'Rotada ara durak' : 'Rotaya ara durak olarak ekle'}
            variant={onDirections ? 'secondary' : 'primary'}
            disabled={durak.eklendi}
            kompakt={kompakt}
            onPress={durak.onEkle}
          />
        ) : null}
        <ActionTile icon="map" label="Haritalarda aç" kompakt={kompakt} onPress={haritalardaAc} />
        <ActionTile
          icon={myRating ? 'star' : 'starOutline'}
          label={myRating ? 'Puanın' : 'Puan ver'}
          kompakt={kompakt}
          onPress={puanVer}
        />
      </View>

      <SectionHeader title="Şarj" />
      <ListSection
        footer={
          tarife
            ? `${tarife.operator} ilan ettiği tarife, ${tarifeTarihi(tarife.checkedAt)} alındı. Fiyat istasyona göre değişebilir; kesin tutar için operatörün uygulamasına bak.`
            : undefined
        }
      >
        <ListRow
          title="Durum"
          value={
            dolulukVar && doluluk
              ? `${doluluk.available} müsait · ${doluluk.occupied} dolu`
              : DOLULUK[station.availability]
          }
        />
        <ListRow
          title="Fiyat"
          value={
            tarife
              ? `≈ ${tarife.pricePerKwh.toLocaleString('tr')} ₺/kWh`
              : (station.price ?? 'Bilinmiyor')
          }
        />
        {station.connectors.map((c, i) => (
          <ListRow
            key={`${c.type}-${c.powerKw}-${i}`}
            leading={
              <IconCircle
                icon={DC_SOKETLER.has(c.type) ? 'bolt' : 'plug'}
                tone={DC_SOKETLER.has(c.type) ? 'dc' : 'ac'}
                size={30}
              />
            }
            title={soketBasligi(c)}
            subtitle={c.powerKw !== null ? `${Math.round(c.powerKw)} kW` : 'Güç bilinmiyor'}
            value={`×${c.count}`}
          />
        ))}
      </ListSection>

      <SectionHeader title="Puanlar" />
      <ListSection footer="Hakaret, tehdit, ayrımcılık, cinsel içerik ve spam yasaktır. Kurallara uymayan yorumları şikâyet edebilir ya da yazanı engelleyebilirsin.">
        {summary.average === null ? (
          <ListRow title="Henüz puan verilmemiş. İlk sen ol." titleLines={2} onPress={puanVer} />
        ) : (
          <ListRow
            titleNode={
              <View style={styles.ozet}>
                <Text style={styles.ortalama}>{summary.average.toFixed(1)}</Text>
                <View style={styles.ozetSag}>
                  <StarRating value={summary.average} size={16} />
                  <Text style={typeScale.subheadline}>{summary.count} değerlendirme</Text>
                </View>
              </View>
            }
            title={`Ortalama ${summary.average.toFixed(1)}, ${summary.count} değerlendirme`}
          />
        )}
        {loading ? (
          <ListRow
            title="Yorumlar yükleniyor"
            trailing={<ActivityIndicator color={colors.inkSoft} />}
          />
        ) : null}
        {myRating ? (
          <ListRow
            title="Senin puanın"
            subtitle={myRating.comment ?? undefined}
            trailing={<StarRating value={myRating.score} size={14} />}
            chevron
            onPress={puanVer}
          />
        ) : null}
        {digerYorumlar.map((r) => (
          <ListRow
            key={r.id}
            title={r.authorName ?? 'Bir kullanıcı'}
            subtitle={r.comment ?? undefined}
            leading={<StarRating value={r.score} size={12} />}
            trailing={
              safetyBusyUserId === r.userId ? (
                <ActivityIndicator color={colors.inkSoft} />
              ) : (
                <CircleButton
                  icon="ellipsis"
                  size={32}
                  accessibilityLabel={`${r.authorName ?? 'Kullanıcı'} yorumu için seçenekler`}
                  onPress={() => yorumMenusu(r)}
                />
              )
            }
          />
        ))}
      </ListSection>
      {safetyError ? <Text style={styles.hata}>{safetyError}</Text> : null}

      <SectionHeader title="Ayrıntılar" />
      <ListSection>
        {station.operator ? <ListRow title="İşletmeci" value={station.operator} /> : null}
        {station.address ? <ListRow title="Adres" subtitle={station.address} /> : null}
        {konum ? <ListRow title="Konum" value={konum} /> : null}
        {distanceM !== null ? <ListRow title="Uzaklık" value={formatDistance(distanceM)} /> : null}
        {station.access ? <ListRow title="Erişim" value={ERISIM[station.access]} /> : null}
        <ListRow title="Kaynak" value={kaynakAdi(station)} />
        <ListRow
          title="Sorun bildir"
          tint
          onPress={() => void destekEpostasiAc(`İstasyon bildirimi: ${station.name}`)}
        />
      </ListSection>

      {/* TomTom atfı zorunlu; EPDK ve OCM verisinde sağlayıcı + lisans görünür olmalı. */}
      {station.source === 'tomtom' ? <Text style={styles.atif}>{tomtomAtfi}</Text> : null}
      {station.source === 'ocm' ? (
        <Text style={styles.atif}>
          Veri sağlayıcısı: {station.attribution?.provider ?? 'Open Charge Map katkıcıları'} ·{' '}
          {station.attribution?.license ?? 'CC BY 4.0'}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  karolar: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  ozet: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ortalama: { ...t.largeTitle },
  ozetSag: { gap: spacing.xs },
  hata: { ...t.footnote, color: c.danger, marginTop: spacing.sm },
  atif: { ...t.footnote, textAlign: 'center', marginTop: spacing.lg },
}));
