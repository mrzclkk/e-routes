import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, { PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { Button, Card } from '@/components';
import { useAuth, useLocation } from '@/hooks';
import type { Coords } from '@/types';
import { env } from '@/config/env';
import { colors, elevation, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

/**
 * Konum yokken haritanın açılacağı yer: Türkiye'yi bütün olarak gösteren
 * bir çerçeve. Boş griye değil, tanıdık bir şeye açılıyor.
 */
const TURKIYE: Region = {
  latitude: 39.0,
  longitude: 35.0,
  latitudeDelta: 12,
  longitudeDelta: 12,
};

/** "Beni bul" sonrası yakınlaşma seviyesi — sokak değil, mahalle ölçeği. */
const YAKIN_DELTA = 0.02;

function bolge(coords: Coords): Region {
  return {
    ...coords,
    latitudeDelta: YAKIN_DELTA,
    longitudeDelta: YAKIN_DELTA,
  };
}

export default function MapScreen() {
  const { status, coords, error, canAskAgain, request } = useLocation();
  const { isGuest, signOut } = useAuth();
  const mapRef = useRef<MapView>(null);
  const ilkOdaklandi = useRef(false);
  const [haritaHazir, setHaritaHazir] = useState(false);

  const konumaGit = useCallback((hedef: Coords, animasyonlu = true) => {
    mapRef.current?.animateToRegion(bolge(hedef), animasyonlu ? 500 : 0);
  }, []);

  // İlk konum geldiğinde bir kez otomatik odaklan. Sonrakilerde odaklamıyoruz:
  // kullanıcı haritayı elle kaydırmışken altından çekmek sinir bozucu olur --
  // ondan sonrası "beni bul" butonunun işi.
  useEffect(() => {
    if (!haritaHazir || !coords || ilkOdaklandi.current) return;
    ilkOdaklandi.current = true;
    konumaGit(coords, false);
  }, [haritaHazir, coords, konumaGit]);

  // Anahtar olmadan derlenmişse Google Maps SDK'sı binary'de yok; haritayı
  // yine de çizersek uygulama çöker. Çökmek yerine ne yapılacağını söylüyoruz.
  // Bu, `.env` dosyası olmayan bir makinede (yeni klon, ekip arkadaşı) en sık
  // karşılaşılacak durum.
  if (!env.googleMapsIosConfigured) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.izinGovde}>
          <MaterialCommunityIcons name="map-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Harita yapılandırılmamış</Text>
          <Text style={styles.izinAciklama}>
            Google Maps anahtarı olmadan derlendiği için harita gösterilemiyor.
          </Text>
          <Card>
            <Text style={typeScale.small}>
              1. `.env.example` dosyasını `.env` olarak kopyala{'\n'}
              2. `GOOGLE_MAPS_API_KEY_IOS` satırını doldur{'\n'}
              3. `npm run ios` ile yeniden derle{'\n\n'}
              Anahtar derleme zamanında okunuyor; sunucuyu yeniden başlatmak yetmez.
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  // İzin durumu okunana kadar haritayı ÇİZMİYORUZ. Çizseydik, MapView'in
  // `showsUserLocation` özelliği iOS'un izin penceresini kendiliğinden
  // açardı -- kullanıcı daha aşağıdaki açıklamayı görmeden. İstediğimiz sıra:
  // önce neden sorduğumuzu anlat, sonra kullanıcı butona bassın, sonra sor.
  if (status === 'checking') {
    return (
      <View style={styles.yukleniyor}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (status === 'denied') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.izinGovde}>
          <MaterialCommunityIcons name="map-marker-off-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Konum izni gerekli</Text>
          <Text style={styles.izinAciklama}>
            Sana en yakın şarj istasyonlarını gösterebilmek için konumunu bilmemiz gerekiyor.
            Konumun cihazından çıkmıyor.
          </Text>
          {error ? <Text style={styles.hata}>{error}</Text> : null}
          {/* Hook artık "izin bir daha istenebilir mi"yi söylüyor, o yüzden iki
              buton birden göstermek yerine doğru olanı gösteriyoruz. iOS bir
              kez reddedildikten sonra pencereyi bir daha açmıyor; o durumda
              "Konum iznini ver" hiçbir şey yapmayan bir butona dönüşüyordu. */}
          {canAskAgain ? (
            <View style={styles.izinButonlar}>
              <Button label="Konum iznini ver" onPress={request} />
            </View>
          ) : (
            <>
              <Card>
                <Text style={typeScale.small}>
                  Uygulama izni bir daha soramıyor. Ayarlar&apos;dan E-Route&apos;a konum erişimi
                  vermen gerekiyor.
                </Text>
              </Card>
              <View style={styles.izinButonlar}>
                <Button label="Ayarları aç" onPress={() => Linking.openSettings()} />
              </View>
            </>
          )}

          {/* Misafirin sekmesi yok; bu ekranda takılı kalırsa hesaba geçecek
              başka bir yolu kalmıyor. `signOut` anonim oturumu bırakıp giriş
              ekranına döndürüyor. */}
          {isGuest ? (
            <View style={styles.izinButonlar}>
              <Button label="Giriş yap veya hesap oluştur" variant="quiet" onPress={signOut} />
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.dolu}>
      <MapView
        ref={mapRef}
        // Provider'ı burada sabitliyoruz: Android'de zaten Google, iOS'ta ise
        // app.config.ts'teki anahtar sayesinde Google SDK'sı derlemeye bağlı.
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={TURKIYE}
        onMapReady={() => setHaritaHazir(true)}
        showsUserLocation
        // Google'ın kendi konum butonunu kapatıyoruz; kendi butonumuz var,
        // ikisi birden görünürse hangisi hangisi belli olmuyor.
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      />

      <SafeAreaView style={styles.katman} edges={['top', 'left', 'right']} pointerEvents="box-none">
        {/* Misafirde sekme çubuğu gizli olduğu için hesaba geçişin tek yolu
            bu. `signOut` anonim oturumu bırakıyor, RootNavigator giriş
            ekranına düşüyor. */}
        {isGuest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Giriş yap veya hesap oluştur"
            onPress={signOut}
            style={({ pressed }) => [styles.misafirHap, pressed && styles.beniBulBasili]}
          >
            <Text style={styles.misafirHapYazi}>Giriş yap</Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Konumuma git"
          disabled={!coords}
          onPress={() => coords && konumaGit(coords)}
          style={({ pressed }) => [
            styles.beniBul,
            pressed && styles.beniBulBasili,
            !coords && styles.beniBulPasif,
          ]}
        >
          <MaterialCommunityIcons name="crosshairs-gps" size={22} color={colors.ink} />
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.paper },
  yukleniyor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  safe: { flex: 1, backgroundColor: colors.paper },

  izinGovde: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    gap: spacing.lg,
  },
  izinAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  hata: { ...typeScale.small, color: colors.danger },
  izinButonlar: { gap: spacing.md, marginTop: spacing.xs },

  // Harita tam ekran; kontroller onun üstünde ayrı bir katmanda duruyor.
  katman: { flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end' },
  // `marginBottom: 'auto'` bu hapı yukarı itiyor, "beni bul" aşağıda kalıyor.
  misafirHap: {
    marginBottom: 'auto',
    marginTop: spacing.lg,
    marginRight: spacing.lg,
    paddingHorizontal: spacing.lg,
    height: 36,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    ...elevation.floating,
  },
  misafirHapYazi: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  beniBul: {
    width: HIT_SLOP_MIN,
    height: HIT_SLOP_MIN,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    margin: spacing.lg,
    ...elevation.floating,
  },
  beniBulBasili: { backgroundColor: colors.surfaceSunken },
  beniBulPasif: { opacity: 0.5 },
});
