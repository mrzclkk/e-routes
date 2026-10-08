import { expect, test } from 'vitest';
import {
  BOS_TAKIP_DURUMU,
  HAREKET_ESIGI_M,
  rotaTakibiAdimi,
  type RotaTakipGirdisi,
} from '@/screens/home/rotaOnizlemeTakibi';
import type { Coords } from '@/types';

const ROTA = { id: 'route-0' };
const SERDIVAN: Coords = { latitude: 40.7594, longitude: 30.3444 };

/** Kuzeye yaklaşık `metre` kadar kayık nokta (1° enlem ≈ 111 km). */
function kuzeye(nokta: Coords, metre: number): Coords {
  return { ...nokta, latitude: nokta.latitude + metre / 111_000 };
}

function girdi(kismi: Partial<RotaTakipGirdisi> = {}): RotaTakipGirdisi {
  return { rota: ROTA, konumdan: true, odakta: true, mod: 'none', konum: SERDIVAN, ...kismi };
}

test('ilk canlı konum yalnız başlangıç noktası olur, takip açılmaz', () => {
  const { durum, ac } = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi());
  expect(ac).toBe(false);
  expect(durum.baslangic).toEqual(SERDIVAN);
  expect(durum.bitti).toBe(false);
});

test('yerinde duran kullanıcı için takip açılmaz (rota görünümü bozulmaz)', () => {
  let durum = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi()).durum;
  // GPS titremesi: eşiğin altında.
  const sonuc = rotaTakibiAdimi(durum, girdi({ konum: kuzeye(SERDIVAN, HAREKET_ESIGI_M - 10) }));
  expect(sonuc.ac).toBe(false);
  durum = sonuc.durum;
  expect(durum.bitti).toBe(false);
});

test('eşik aşılınca takip bir kez açılır, sonra bir daha açılmaz', () => {
  const baslangic = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi()).durum;
  const ilerledi = rotaTakibiAdimi(
    baslangic,
    girdi({ konum: kuzeye(SERDIVAN, HAREKET_ESIGI_M + 10) }),
  );
  expect(ilerledi.ac).toBe(true);
  expect(ilerledi.durum.bitti).toBe(true);

  // Kullanıcı haritayı kaydırıp takibi kapattı (mod 'none'), ilerlemeye devam ediyor.
  const sonra = rotaTakibiAdimi(ilerledi.durum, girdi({ konum: kuzeye(SERDIVAN, 500) }));
  expect(sonra.ac).toBe(false);
});

test('rota kullanıcının konumundan başlamıyorsa (başka şehirde planlama) açılmaz', () => {
  const baslangic = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi({ konumdan: false })).durum;
  const sonuc = rotaTakibiAdimi(
    baslangic,
    girdi({ konumdan: false, konum: kuzeye(SERDIVAN, 500) }),
  );
  expect(sonuc.ac).toBe(false);
});

test('rota yokken hiçbir şey olmaz', () => {
  const sonuc = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi({ rota: null }));
  expect(sonuc.ac).toBe(false);
  expect(sonuc.durum.baslangic).toBeNull();
});

test('kullanıcı konum tuşunu rota varken kendisi açtıysa o rota için karar kapanır', () => {
  const baslangic = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi()).durum;
  const sonuc = rotaTakibiAdimi(baslangic, girdi({ mod: 'follow' }));
  expect(sonuc.ac).toBe(false);
  expect(sonuc.kapat).toBe(false);
  expect(sonuc.durum.bitti).toBe(true);
});

test('takip açıkken yeni rota gelirse takip kapatılır (sığdırılan görünüm ezilmesin)', () => {
  const sonuc = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi({ mod: 'follow' }));
  expect(sonuc.kapat).toBe(true);
  expect(sonuc.ac).toBe(false);
  expect(sonuc.durum.rota).toBe(ROTA);
  expect(sonuc.durum.kapaniyor).toBe(true);
  // Kapanış bekleniyor: mod hâlâ 'follow' iken "kullanıcı kendisi açtı" denmez.
  const bekle = rotaTakibiAdimi(sonuc.durum, girdi({ mod: 'follow' }));
  expect(bekle.kapat).toBe(false);
  expect(bekle.durum.bitti).toBe(false);
  // Mod 'none' olunca normal akış: ilk okuma başlangıç noktası olur, sonra eşikle yeniden açılır.
  const kapandi = rotaTakibiAdimi(bekle.durum, girdi());
  expect(kapandi.durum.kapaniyor).toBe(false);
  expect(kapandi.durum.baslangic).toEqual(SERDIVAN);
  const ilerledi = rotaTakibiAdimi(kapandi.durum, girdi({ konum: kuzeye(SERDIVAN, 80) }));
  expect(ilerledi.ac).toBe(true);
});

test('otomatik takip açıkken yeni rota kümesi gelirse (yeni hesap) takip kapanır ve yeniden kurulur', () => {
  const baslangic = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi()).durum;
  const acildi = rotaTakibiAdimi(baslangic, girdi({ konum: kuzeye(SERDIVAN, 80) }));
  expect(acildi.ac).toBe(true);

  const yeniKume = [{ id: 'route-1' }];
  const sonuc = rotaTakibiAdimi(
    acildi.durum,
    girdi({ rota: yeniKume, mod: 'follow', konum: kuzeye(SERDIVAN, 80) }),
  );
  expect(sonuc.kapat).toBe(true);
  expect(sonuc.durum.rota).toBe(yeniKume);
  expect(sonuc.durum.bitti).toBe(false);
});

test('rota kapanınca (rota yok) takibe dokunulmaz', () => {
  const sonuc = rotaTakibiAdimi(
    { ...BOS_TAKIP_DURUMU, rota: ROTA, bitti: true },
    girdi({ rota: null, mod: 'follow' }),
  );
  expect(sonuc.kapat).toBe(false);
  expect(sonuc.ac).toBe(false);
});

test('ana ekran önde değilken ölçüm durur; dönünce yeni noktadan başlar', () => {
  const baslangic = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi()).durum;
  // Sürüş ekranı üstte, kullanıcı çok yol aldı: takip açılmaz, başlangıç silinir.
  const arkada = rotaTakibiAdimi(
    baslangic,
    girdi({ odakta: false, konum: kuzeye(SERDIVAN, 3000) }),
  );
  expect(arkada.ac).toBe(false);
  expect(arkada.durum.baslangic).toBeNull();
  // Önizlemeye dönüş: ilk okuma yeni başlangıç, yine takip açılmaz.
  const donus = rotaTakibiAdimi(arkada.durum, girdi({ konum: kuzeye(SERDIVAN, 3000) }));
  expect(donus.ac).toBe(false);
  expect(donus.durum.baslangic).toEqual(kuzeye(SERDIVAN, 3000));
});

test('rota değişince karar baştan verilir (alternatif seçimi, yeni varış)', () => {
  const bitmis = { ...BOS_TAKIP_DURUMU, rota: ROTA, baslangic: SERDIVAN, bitti: true };
  const yeniRota = { id: 'route-0' }; // yeni nesne: kimlik aynı olsa da yeni hesap
  const sonuc = rotaTakibiAdimi(bitmis, girdi({ rota: yeniRota }));
  expect(sonuc.durum.rota).toBe(yeniRota);
  expect(sonuc.durum.bitti).toBe(false);
  expect(sonuc.durum.baslangic).toEqual(SERDIVAN);
});

test('canlı konum yokken (izin ya da ilk GPS sabiti bekleniyor) bekler', () => {
  const sonuc = rotaTakibiAdimi(BOS_TAKIP_DURUMU, girdi({ konum: null }));
  expect(sonuc.ac).toBe(false);
  expect(sonuc.durum.baslangic).toBeNull();
});
