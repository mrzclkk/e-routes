import { Platform, type TextStyle } from 'react-native';

/**
 * E-Route tasarım belirteçleri (design tokens).
 *
 * Renk ve tipografi seçimleri süs değil; hepsi elektrikli araç dünyasından
 * geliyor. Gerekçeler kararlar.md'de "Faz 1 — tasarım dili" başlığında.
 * Yeni bir renk gerektiğinde buraya ekle; ekran dosyalarına doğrudan hex
 * yazma, yoksa tema tek merkez olmaktan çıkar.
 */

export const colors = {
  /** Otoyol tabelası lacivert-siyahı. Ana metin — logodaki "route" ve harita
   *  şekliyle aynı aile. Faz 1'de seçildi, logo (2026-09-07) geldiğinde
   *  değiştirmeye gerek kalmadı: ikisi zaten örtüşüyordu. */
  ink: '#0D2233',
  /** ink'in basılı hâli. */
  inkPressed: '#081926',
  /** İkincil metin: yeterince okunur, ana metinle yarışmıyor. */
  inkSoft: '#5A7183',
  /** Üçüncül metin, devre dışı durumlar. */
  inkMuted: '#8DA0AD',

  /**
   * Marka vurgusu — logodaki pin/şimşek ve "e-" nane yeşili. Etkileşimli
   * "seçili/aktif" durumlar için: birincil buton, sekme aktif rengi, seçili
   * kart/çip/alan kenarlığı. Değer logo görselinden gözle tahmin edildi
   * (piksel örneklenmedi); ton tutmadığı görülürse düzeltilecek.
   *
   * DC/AC renkleriyle (`dc`, `ac`) KARIŞTIRMA — onlar marka değil, gerçek
   * şarj standardı anlamı taşıyor (bkz. aşağı), bu yüzden dokunulmadı.
   */
  brand: '#2E9E73',
  /** brand'in basılı hâli. */
  brandPressed: '#237A59',
  /** Marka vurgusunun açık zemini (rozet, hafif vurgulu alan). */
  brandSoft: '#E1F5EC',

  /** Uygulama zemini: soğuk, çok açık gri — yol haritası kâğıdı. */
  paper: '#F1F4F6',
  /** Kart ve tab bar zemini. */
  surface: '#FFFFFF',
  /** Basılı/seçili durumlarda hafif zemin. */
  surfaceSunken: '#E7EDF1',
  /** Saç teli çizgiler ve kenarlıklar. Gölge yerine bunu kullanıyoruz. */
  line: '#DAE2E7',

  /**
   * DC hızlı şarj. Elektrikli araçlarda yüksek gerilim kabloları ISO/SAE
   * standardı gereği turuncudur — bu renk uydurulmadı, aracın içinden geldi.
   * SADECE yüksek güç/DC anlamında kullanılır; dekorasyon için kullanma.
   */
  dc: '#E4570D',
  /** DC rozetlerinin açık zemini. */
  dcSoft: '#FDEDE3',

  /** AC şarj. DC'nin karşıtı: soğuk, sakin, yavaş. */
  ac: '#0E7490',
  /** AC rozetlerinin açık zemini. */
  acSoft: '#E3F1F5',

  /** Hata durumları (form doğrulama, başarısız istek). */
  danger: '#B4232A',
  dangerSoft: '#FBEBEC',

  /** Beyaz üzerine yazı. */
  onInk: '#FFFFFF',
  /** Modal/overlay arka plan karartması (NavScreen çıkış onayı). */
  scrim: 'rgba(13, 34, 51, 0.45)',

  /**
   * Rotanın GEÇİLMİŞ kısmı (RouteScreen, canlı takip). Saydam gri —
   * `inkMuted`'in alfa'lısı — kalan yol (`brand`, dolu) ile karışmasın diye
   * bilinçli olarak soluk. Yalnızca bu anlamda kullanılır.
   */
  routeTraveled: 'rgba(141, 160, 173, 0.55)',
} as const;

/**
 * 4'ün katları. Tek bir ölçek, her yerde: kenar boşluğu, iç boşluk, aralık.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/**
 * Yuvarlaklık hiyerarşi taşır: küçük öğe az yuvarlak, kart daha yuvarlak,
 * rozet tam yuvarlak. Her şeye aynı değeri verme.
 */
export const radius = {
  sm: 8,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

/**
 * Dokunma hedefi alt sınırı. Uygulama araçta, tek elle, bazen hareket
 * hâlinde kullanılıyor — Apple'ın 44pt tavsiyesinin altına inme.
 */
export const HIT_SLOP_MIN = 44;

/**
 * Tipografi iki aileden oluşuyor:
 *
 * - **Barlow Semi Condensed** — başlıklar, sekme etiketleri ve sayısal veri.
 *   Barlow, Kaliforniya trafik tabelalarının grotesk harflerinden türetildi;
 *   bir yol uygulaması için doğrudan akrabalık. Dar oluşu Türkçenin uzun
 *   kelimelerini ("İstasyonlar", "Elektrikli") telefon genişliğine sığdırıyor.
 * - **Sistem yazı tipi** (iOS'ta SF Pro, Android'de Roboto) — gövde metni ve
 *   form alanları. Kullanıcının işletim sisteminde zaten en okunur olan yüz.
 */
export const fonts = {
  display: 'BarlowSemiCondensed_700Bold',
  displayMedium: 'BarlowSemiCondensed_600SemiBold',
  body: Platform.select({ ios: 'System', default: 'sans-serif' }),
} as const;

/**
 * Tip ölçeği. Gövde 16'dan başlıyor (araçta kol mesafesinden okunacak),
 * yukarı doğru yaklaşık 1.25 oranıyla ilerliyor.
 */
export const type = {
  display: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.2,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fonts.displayMedium,
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
  bodySoft: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.inkSoft,
  },
  small: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSoft,
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 16,
    color: colors.inkSoft,
  },
  /**
   * Sayısal veri: kW, fiyat, mesafe. `tabular-nums` rakamları eşit genişlik
   * yapar, böylece bir listede alt alta gelen sayılar hizalanır — Faz 5'teki
   * sıralanabilir istasyon listesinde bunun farkı gözle görülür.
   */
  data: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
    color: colors.ink,
  },
} satisfies Record<string, TextStyle>;

/**
 * Tek gölge, tek yerde: sekme çubuğu haritanın üstünde gerçekten "yüzdüğü"
 * için. Kartlar gölge değil, saç teli kenarlık kullanır — aksi hâlde her şey
 * aynı yumuşak gri gölgeyle birbirine benzer.
 */
export const elevation = {
  floating: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOpacity: 0.08,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -2 },
    },
    default: { elevation: 8 },
  }),
} as const;

export const theme = { colors, spacing, radius, type, fonts, elevation } as const;
