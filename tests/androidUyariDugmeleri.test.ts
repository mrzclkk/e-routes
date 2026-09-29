import { describe, expect, it } from 'vitest';
import withAndroidAlertDialog from '../plugins/withAndroidAlertDialog';

const { stilEkle } = withAndroidAlertDialog;

type Oge = { $: { name: string }; _: string };
type Stil = { $: { name: string; parent?: string }; item?: Oge[] };
type Stiller = { resources: { $?: Record<string, string>; style: Stil[] } };

/** `expo prebuild`'in ürettiği `styles.xml`'in ayrıştırılmış hâli (Expo SDK 57 şablonu). */
function sablon(): Stiller {
  return {
    resources: {
      $: { 'xmlns:tools': 'http://schemas.android.com/tools' },
      style: [
        {
          $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' },
          item: [
            { $: { name: 'colorPrimary' }, _: '@color/colorPrimary' },
            { $: { name: 'android:statusBarColor' }, _: '@android:color/transparent' },
          ],
        },
        { $: { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' } },
      ],
    },
  };
}

const stilBul = (s: Stiller, ad: string) => s.resources.style.find((x) => x.$.name === ad);
const ogeBul = (st: Stil | undefined, ad: string) => st?.item?.find((o) => o.$.name === ad)?._;

// Android denetimi D7: native uyarı düğmeleri cihaz diliyle BÜYÜK HARFE
// çevriliyor; en-US cihazda "Navigasyonu başlat" → "NAVIGASYONU BAŞLAT"
// (Türkçe İ kuralı uygulanmıyor).
describe('withAndroidAlertDialog — styles.xml dönüşümü', () => {
  it('AppTheme uyarı penceresi temasını yeni stile bağlar', () => {
    const s = stilEkle(sablon());
    expect(ogeBul(stilBul(s, 'AppTheme'), 'alertDialogTheme')).toBe('@style/AppAlertDialog');
  });

  it('uyarı teması düğme stilini yeni stile bağlar', () => {
    const s = stilEkle(sablon());
    const tema = stilBul(s, 'AppAlertDialog');
    expect(tema?.$.parent).toBe('Theme.AppCompat.DayNight.Dialog.Alert');
    expect(ogeBul(tema, 'buttonBarButtonStyle')).toBe('@style/AppAlertDialogButton');
  });

  it('düğme stili büyük harfi kapatır (AppCompat ve platform özniteliği)', () => {
    const s = stilEkle(sablon());
    const dugme = stilBul(s, 'AppAlertDialogButton');
    expect(dugme?.$.parent).toBe('Widget.AppCompat.Button.ButtonBar.AlertDialog');
    expect(ogeBul(dugme, 'textAllCaps')).toBe('false');
    expect(ogeBul(dugme, 'android:textAllCaps')).toBe('false');
  });

  it('mevcut AppTheme öğelerine ve diğer stillere dokunmaz', () => {
    const s = stilEkle(sablon());
    expect(ogeBul(stilBul(s, 'AppTheme'), 'colorPrimary')).toBe('@color/colorPrimary');
    expect(stilBul(s, 'Theme.App.SplashScreen')?.$.parent).toBe('Theme.SplashScreen');
  });

  // `expo prebuild` `--clean` olmadan mevcut dosyanın üstüne tekrar çalışabiliyor.
  it('ikinci kez uygulanınca öğe ve stil çoğaltmaz', () => {
    const s = stilEkle(stilEkle(sablon()));
    const tema = stilBul(s, 'AppTheme');
    expect(tema?.item?.filter((o) => o.$.name === 'alertDialogTheme')).toHaveLength(1);
    const adet = (ad: string) => s.resources.style.filter((x: Stil) => x.$.name === ad).length;
    expect(adet('AppAlertDialog')).toBe(1);
    expect(adet('AppAlertDialogButton')).toBe(1);
  });

  // Şablon değişirse sessizce eski (büyük harfli) davranışa dönmek yerine
  // prebuild dursun — sorun ancak cihazda görülürdü.
  it('AppTheme yoksa hata verir', () => {
    expect(() => stilEkle({ resources: { style: [] } })).toThrow(/withAndroidAlertDialog/);
  });
});
