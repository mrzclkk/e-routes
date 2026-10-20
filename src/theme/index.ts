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
  /**
   * Koyu lacivert YÜZEY (manevra bandı, varış pini). `ink` açık temada koyu,
   * koyu temada açık olduğu için "koyu zemin" anlamında `ink` kullanılamaz;
   * zemin gerektiğinde bu token. İçindeki metin `onInk`.
   */
  inkSurface: '#0D2233',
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
  /**
   * Marka renginde DOLGU (birincil düğme, avatar, seçili çip) — üstündeki metin
   * `onInk` (beyaz). Açık temada `brand` ile aynı; koyu temada `brand` metin
   * olarak okunsun diye açılaştığı için dolgu ayrı token.
   */
  brandFill: '#2E9E73',
  /** Marka vurgusunun açık zemini (rozet, hafif vurgulu alan). */
  brandSoft: '#E1F5EC',

  /** Uygulama zemini: soğuk, çok açık gri — yol haritası kâğıdı. */
  paper: '#F1F4F6',
  /** Kart ve tab bar zemini. */
  surface: '#FFFFFF',
  /** Basılı/seçili durumlarda hafif zemin. */
  surfaceSunken: '#E7EDF1',
  /**
   * Taşıyıcı çizgiler ve girdi kenarlıkları. Liquid Glass'ta opak griden
   * alfa'ya geçti: cam bir yüzeyin üstünde opak gri çizgi "yapıştırılmış"
   * duruyor, saydam olan yüzeyle birlikte yaşıyor.
   */
  line: 'rgba(13, 34, 51, 0.10)',
  /** Liste içi ince ayraçlar — `line`'dan bir kademe daha silik. */
  separator: 'rgba(13, 34, 51, 0.06)',

  /**
   * Cam yüzey katmanları. Bunları DOĞRUDAN kullanma — cam bir yüzey her
   * zaman `GlassSurface` primitifinden geçer, katman sırası ve
   * gölge/kırpma tuzağı orada bir kez çözüldü.
   */
  glass: 'rgba(255, 255, 255, 0.55)',
  /** Yoğun harita üstünde okunabilirlik; Android'de blur olmadığı için yedek. */
  glassStrong: 'rgba(255, 255, 255, 0.78)',
  /** Üstteki 1px parlaklık şeridi — "ışık yüzeyden geçiyor" hissi. */
  glassEdge: 'rgba(255, 255, 255, 0.90)',
  /** Camı altındaki içerikten ayıran saç teli kenar. */
  glassBorder: 'rgba(13, 34, 51, 0.06)',
  /** Gece sürüşü camı — `GlassSurface koyu`. Koyu haritada açık yıkama sırıtıyor. */
  glassDark: 'rgba(30, 37, 47, 0.62)',
  glassDarkStrong: 'rgba(30, 37, 47, 0.85)',
  glassDarkEdge: 'rgba(255, 255, 255, 0.12)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.08)',
  /** Gece sürüşünde sayfanın opak zemini (koyu paletin `groupedBackground`'u ile aynı). */
  groupedBackgroundDark: '#242C37',
  /**
   * Gece sürüşünde liste kartının zemini (`ListSection koyu`). Düz renk değil
   * beyaz yıkama: sayfanın camı/opak zemini her ne ise onun BİR KADEME üstünde
   * kalıyor, iki zemin için ayrı değer gerekmiyor.
   */
  surfaceDark: 'rgba(255, 255, 255, 0.08)',
  /** Koyu liste kartında satır ayracı (`line`/`separator` koyu zeminde görünmüyor). */
  separatorDark: 'rgba(255, 255, 255, 0.11)',
  /** Koyu zeminde ikincil metin — `onInk`in soluk hâli. */
  onInkSoft: 'rgba(255, 255, 255, 0.70)',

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
  /** Kırmızı DOLGU (Bitir, yıkıcı düğme, rota uyarısı) — üstünde `onInk`. */
  dangerFill: '#B4232A',
  dangerSoft: '#FBEBEC',

  /** Beyaz üzerine yazı. */
  onInk: '#FFFFFF',
  /** Modal/overlay arka plan karartması (NavScreen çıkış onayı). */
  scrim: 'rgba(13, 34, 51, 0.45)',
  /**
   * Android dokunma dalgası (Material ripple) — mürekkebin %12'si. Yalnız
   * `PressableScale`'in Android dalı kullanıyor (spec 2026-09-25, alt iş A).
   */
  ripple: 'rgba(13, 34, 51, 0.12)',

  /**
   * Rotanın GEÇİLMİŞ kısmı (RouteScreen, canlı takip). Saydam gri —
   * `inkMuted`'in alfa'lısı — kalan yol (`brand`, dolu) ile karışmasın diye
   * bilinçli olarak soluk. Yalnızca bu anlamda kullanılır.
   */
  routeTraveled: 'rgba(141, 160, 173, 0.55)',

  /** V2 — büyük basamaktaki sayfa zemini (Apple `systemGroupedBackground` karşılığı). */
  groupedBackground: '#F1F4F6',
  /** V2 — arama kutusu ve tonlu tuş dolgusu (Apple tertiary fill). */
  fill: 'rgba(118, 118, 128, 0.12)',
  /** V2 — bir kademe silik dolgu (basılı satır, pasif çip). */
  fillSecondary: 'rgba(118, 118, 128, 0.08)',
  /** V2 — marka tonlu karo/çip zemini (Apple'ın açık mavi karolarının bizdeki yeşili). */
  tintSoft: 'rgba(46, 158, 115, 0.14)',
  /**
   * V2 — gidilecek YER ikonlarının gri dairesi. "İstasyon değil" demek; bu yüzden
   * turuncu/teal değil (turuncu = DC şarj anlamı).
   */
  placeIcon: '#8DA0AD',
} as const;

/**
 * Bir temanın renk paleti. Anahtar kümesi `colors` ile BİREBİR aynı olmak
 * zorunda (TypeScript zorluyor): açık palette olup koyuda olmayan token derlenmez.
 */
export type Palette = { [K in keyof typeof colors]: string };

/**
 * Koyu palet — Apple Haritalar'ın koyu görünümünden ÖLÇÜLDÜ (2026-10-20, iPhone 17
 * Pro simülatörü, iOS 26.5; ekran görüntüsünden piksel örneklendi). Apple'ın koyu
 * modu nötr-soğuk arduvaz: çekmece `#262F3B`, satır `#313A45`, arama alanı ve daire
 * düğmeler çekmeceden KOYU (`#1C242C`, ~%25 siyah), ikincil metin `#A8A8B0`,
 * vurgu tonlu karo vurgunun ~%12'si (`#213A52`). Önceki lacivert palet (`#0B1A26`
 * zemin) kullanıcıya göre ağırdı. Marka yeşili Apple'ın mavisinin yerini alıyor;
 * DC/AC anlamları korunur (turuncu yalnız DC, camgöbeği yalnız AC). Harita karşılığı
 * `mapStyle.ts` → `karanlikHaritaStili`.
 */
export const darkColors: Palette = {
  ink: '#F2F4F7',
  inkPressed: '#D3D8DE',
  // Çekmeceden bir kademe yukarıda duran koyu yüzey (manevra bandı, varış pini).
  inkSurface: '#333D4B',
  inkSoft: '#A6ABB4',
  inkMuted: '#7E8692',
  brand: '#3DB886',
  brandPressed: '#2E9E73',
  brandFill: '#2E9E73',
  brandSoft: 'rgba(61, 184, 134, 0.16)',
  paper: '#242C37',
  surface: '#313A46',
  surfaceSunken: '#3A4453',
  line: 'rgba(255, 255, 255, 0.16)',
  separator: 'rgba(255, 255, 255, 0.11)',
  glass: 'rgba(30, 37, 47, 0.60)',
  glassStrong: 'rgba(30, 37, 47, 0.85)',
  glassEdge: 'rgba(255, 255, 255, 0.12)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',
  glassDark: 'rgba(30, 37, 47, 0.62)',
  glassDarkStrong: 'rgba(30, 37, 47, 0.85)',
  glassDarkEdge: 'rgba(255, 255, 255, 0.12)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.08)',
  groupedBackgroundDark: '#242C37',
  surfaceDark: 'rgba(255, 255, 255, 0.08)',
  separatorDark: 'rgba(255, 255, 255, 0.11)',
  onInkSoft: 'rgba(255, 255, 255, 0.70)',
  dc: '#F26A25',
  dcSoft: 'rgba(242, 106, 37, 0.20)',
  ac: '#2AA7C9',
  acSoft: 'rgba(43, 179, 214, 0.20)',
  danger: '#F0646B',
  dangerFill: '#B4232A',
  dangerSoft: 'rgba(240, 100, 107, 0.20)',
  onInk: '#FFFFFF',
  scrim: 'rgba(0, 0, 0, 0.55)',
  ripple: 'rgba(255, 255, 255, 0.12)',
  routeTraveled: 'rgba(126, 134, 146, 0.55)',
  groupedBackground: '#242C37',
  // Apple'da arama alanı ve daire düğmeler çekmeceden KOYU: açık yıkama değil siyah.
  fill: 'rgba(0, 0, 0, 0.20)',
  fillSecondary: 'rgba(0, 0, 0, 0.12)',
  tintSoft: 'rgba(61, 184, 134, 0.14)',
  placeIcon: '#7E8692',
};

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
 *
 * Liquid Glass için ölçek bir kademe büyüdü — Apple'ın yüzeyleri belirgin
 * şekilde daha yuvarlak. `borderRadius` veren HER yüzeye ayrıca
 * `borderCurve: 'continuous'` de yaz: Apple'ın köşesi dairesel değil,
 * süreklilik eğrisi. Dairesel köşe uygulamayı anında yabancı gösteriyor.
 */
export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  /** Sheet ve çekmece — en yuvarlak kademe. */
  xl: 28,
  pill: 999,
} as const;

/**
 * Dokunma hedefi alt sınırı. Uygulama araçta, tek elle, bazen hareket
 * hâlinde kullanılıyor — Apple'ın 44pt tavsiyesinin altına inme.
 */
export const HIT_SLOP_MIN = 44;

/**
 * `hitSlop` hesabı için dokunma alanı alt sınırı: Android'de Material'ın
 * 48dp'si, iOS'ta Apple'ın 44pt'si (Android denetimi D8). `HIT_SLOP_MIN`
 * yerleşim ölçüsü olarak da kullanılıyor (`Button`, `MapControlStack`…) —
 * onu 48 yapmak Android'de her şeyi büyütürdü; görünüm aynı kalsın, yalnız
 * dokunulan alan büyüsün diye ayrı sabit.
 */
export const DOKUNMA_MIN: number = Platform.select({ android: 48, default: 44 });

/**
 * Görünür boyutu `boyut` olan öğenin dokunma alanını `DOKUNMA_MIN`'e
 * tamamlayan KENAR BAŞINA pay (`hitSlop` değeri). Yeterince büyükse 0.
 */
export function dokunmaPayi(boyut: number): number {
  return Math.max(0, (DOKUNMA_MIN - boyut) / 2);
}

/**
 * Tek aile: **sistem yazı tipi** (iOS'ta SF Pro, Android'de Roboto).
 *
 * Faz 1'de başlıklar Barlow Semi Condensed'dı — Kaliforniya trafik
 * tabelalarından türetilmiş, dar oluşuyla uzun Türkçe kelimeleri sığdıran
 * bir yüz. Liquid Glass uyarlamasında (2026-09-09) bilinçli olarak geri
 * alındı: Apple'ın tasarım dili baştan sona SF Pro üzerine kurulu ve iki
 * aileyi karıştırmak camın altında yabancı duruyordu. Bedeli marka
 * tipografisi; kazancı Apple'a sadakat. Gerekçe kararlar.md'de.
 *
 * Üç anahtar da aynı aileye işaret ediyor — ayrım artık `fontWeight`'te.
 * Anahtarlar korundu ki mevcut tüketiciler kırılmasın.
 */
export const fonts = {
  display: Platform.select({ ios: 'System', default: 'sans-serif' }),
  displayMedium: Platform.select({ ios: 'System', default: 'sans-serif' }),
  body: Platform.select({ ios: 'System', default: 'sans-serif' }),
} as const;

/**
 * "Yarı kalın" başlık ağırlığı. iOS'ta SF Pro 600 gerçekten yarı kalın; Android'de
 * `sans-serif` ailesi yalnız 400 ve 700'ü ayırıyor — 500 ve 600 NORMAL çiziliyor
 * (emülatörde ölçüldü, 2026-10-01: bölüm başlığı satır metniyle aynı kalınlıkta
 * çıkıp hiyerarşiyi siliyordu). Bu yüzden Android'de 700. Yeni başlık stillerinde
 * `'600'` yazma, bunu kullan.
 */
const YARI_KALIN: TextStyle['fontWeight'] = Platform.select({ ios: '600', default: '700' });

/**
 * Tip ölçeği — Apple'ın iOS ölçeğine hizalandı. Gövde 17 (Apple'ın gövde
 * boyu), vurgu başlıkları 34/28, panel başlığı 28 (`sheetTitle`) ve sıkı harf aralıklı.
 * Sekiz anahtarın hepsi Faz 1'den beri korunuyor; yalnız değerler değişti.
 * Android'de negatif harf aralığı 0 (Roboto'da sıkışık duruyor; boyutlar aynı —
 * spec 2026-09-25, alt iş A).
 */
export function createType(c: Palette) {
  return {
    display: {
      fontFamily: fonts.display,
      fontSize: 34,
      lineHeight: 41,
      fontWeight: '700',
      letterSpacing: Platform.select({ ios: -0.4, default: 0 }),
      color: c.ink,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      lineHeight: 34,
      fontWeight: '700',
      letterSpacing: Platform.select({ ios: -0.3, default: 0 }),
      color: c.ink,
    },
    subtitle: {
      fontFamily: fonts.displayMedium,
      fontSize: 20,
      lineHeight: 25,
      fontWeight: '600',
      letterSpacing: Platform.select({ ios: -0.2, default: 0 }),
      color: c.ink,
    },
    body: {
      fontFamily: fonts.body,
      fontSize: 17,
      lineHeight: 22,
      color: c.ink,
    },
    bodySoft: {
      fontFamily: fonts.body,
      fontSize: 17,
      lineHeight: 22,
      color: c.inkSoft,
    },
    small: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 20,
      color: c.inkSoft,
    },
    caption: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: c.inkSoft,
    },
    /** V2 — vurgu başlığı: giriş logosu, sürüş manevra mesafesi, puan ortalaması. Panel başlığı DEĞİL (bkz. `sheetTitle`). */
    largeTitle: {
      fontFamily: fonts.display,
      fontSize: 34,
      lineHeight: 41,
      fontWeight: '700',
      letterSpacing: Platform.select({ ios: -0.4, default: 0 }),
      color: c.ink,
    },
    /** V2 — vurgulu ara başlık: hesap adı, rota kartı süresi, avatar harfi. */
    title2: {
      fontFamily: fonts.display,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: YARI_KALIN,
      letterSpacing: Platform.select({ ios: -0.26, default: 0 }),
      color: c.ink,
    },
    /**
     * V2 — panel/sayfa başlığı ("Yol Tarifi", "Araçlarım", "Tercihler"). Eskiden
     * 34 pt kalın `largeTitle` idi: küçük ekranda ağır, kaba duruyor, tutamağa
     * yapışıyordu. 28 pt yarı kalın + sıkı aralık: daha ince ve modern.
     * `largeTitle` giriş logosu/rakam gibi vurgu yerlerinde duruyor.
     */
    sheetTitle: {
      fontFamily: fonts.display,
      fontSize: 28,
      lineHeight: 34,
      fontWeight: YARI_KALIN,
      letterSpacing: Platform.select({ ios: -0.4, default: 0 }),
      color: c.ink,
    },
    /**
     * V2 — bölüm başlığı ("Yakındaki İstasyonlar ›", "Son Arananlar") ve kapalı
     * çekmece başlığı. Ölçüler `subtitle` ile aynı; ayrı ad anlamı taşıdığı için
     * (başlık rolü) korunuyor.
     */
    sectionTitle: {
      fontFamily: fonts.display,
      fontSize: 20,
      lineHeight: 25,
      fontWeight: YARI_KALIN,
      letterSpacing: Platform.select({ ios: -0.2, default: 0 }),
      color: c.ink,
    },
    /** V2 — liste satırı başlığı. */
    headline: {
      fontFamily: fonts.body,
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '600',
      color: c.ink,
    },
    /** V2 — satır alt başlığı. */
    subheadline: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 20,
      color: c.inkSoft,
    },
    /** V2 — dipnot, atıf. */
    footnote: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: c.inkSoft,
    },
    /**
     * Sayısal veri: kW, fiyat, mesafe. `tabular-nums` rakamları eşit genişlik
     * yapar, böylece bir listede alt alta gelen sayılar hizalanır — Faz 5'teki
     * sıralanabilir istasyon listesinde bunun farkı gözle görülür. Barlow
     * gidince ağırlık `fontWeight: '600'`e taşındı.
     */
    data: {
      fontFamily: fonts.display,
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
      color: c.ink,
    },
  } satisfies Record<string, TextStyle>;
}

/** Açık temanın tipografisi (geri uyum). Koyu için `useTheme().type`. */
export const type = createType(colors);

/**
 * Üç kademe gölge — yükseklik hiyerarşi taşır.
 *
 * Eskiden tek `floating` vardı ve gölgesi YUKARI bakıyordu (`height: -2`),
 * çünkü tek müşterisi sekme çubuğuydu. Liquid Glass'ta sekme çubuğu kendi
 * cam kenarını taşıdığı için yön aşağı döndü ve ölçek üçe ayrıldı. `floating`
 * adı korundu — mevcut tüketiciler kırılmasın.
 */
export const elevation = {
  /** Kağıt zeminin üstündeki kart — neredeyse görünmez, sadece ayrışsın diye. */
  resting: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOpacity: 0.04,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
    },
    default: { elevation: 2 },
  }),
  /** Haritanın üstünde gerçekten yüzen yüzey. */
  floating: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOpacity: 0.1,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 4 },
    },
    default: { elevation: 8 },
  }),
  /** Sheet / modal — en yüksek katman. */
  lifted: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOpacity: 0.14,
      shadowRadius: 28,
      shadowOffset: { width: 0, height: 8 },
    },
    default: { elevation: 16 },
  }),
} as const;

/**
 * BlurView parametreleri tek yerde. `GlassSurface` dışında kullanma.
 * `intensity` 40: Apple'ın "thin material"ına yakın — altındaki harita
 * renkleri sızsın ama üstündeki metin okunsun.
 */
export const glassBlur = { intensity: 40, tint: 'systemThinMaterialLight' } as const;

/**
 * V2 hareket token'ları. Reanimated `withSpring` yapılandırması olarak
 * doğrudan verilir. Değerler Apple Haritalar incelemesinden (2026-09-17):
 * basma hızlı ve sert, sayfa hafif esneyen ama salınmayan.
 */
export const motion = {
  pressSpring: { damping: 20, stiffness: 400, mass: 0.6 },
  sheetSpring: { damping: 28, stiffness: 260, mass: 0.9 },
  duration: { fast: 150, base: 220, slow: 350 },
} as const;

/** V2 ana sayfa ölçüleri (spec K5). */
export const sheet = {
  /**
   * NavScreen (sürüş çekmecesi) küçük basamağının içerik yüksekliği. Home
   * çekmecesinin küçük basamağı FARKLI: bkz. `collapsedBodyHeight`.
   */
  collapsedContentHeight: 64,
  /**
   * Home çekmecesinin küçük basamağında tutamacın ALTINDA görünen içerik
   * yüksekliği: arama satırı (44) + altındaki boşluk (`spacing.md`).
   * `SheetContext.snapPoints[0]` DOĞRUDAN bunu kullanıyor (kopyalanmış formül
   * değil, tek kaynak); panel başlıkları (`SheetHeader`) kapalıyken bu
   * yüksekliğe sığacak kompakt hâle geçer.
   */
  collapsedBodyHeight: 44 + spacing.md,
  /** Sürükleme tutamacının kapladığı yükseklik — kapalı basamak hesabına girer. */
  handleHeight: 16,
  mediumRatio: 0.45,
  /** Büyük basamağın üst güvenli alandan aşağı boşluğu. */
  largeTopGap: 10,
  radius: 32,
  /**
   * Zeminin ekran kenarından yan boşluğu. Apple Haritalar ölçümü (iPhone 17 Pro):
   * küçük kapsül ~28 pt, orta ~8 pt, büyük kenardan kenara.
   */
  inset: { collapsed: 28, medium: 8, large: 0 },
  /** İçeriğin ekran kenarından yan boşluğu — zeminle birlikte daralıp genişler. */
  contentInset: { collapsed: 40, medium: 24, large: 16 },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  type,
  fonts,
  elevation,
  glassBlur,
  motion,
  sheet,
} as const;
