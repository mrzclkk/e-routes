import type { TrackingMode } from '@/screens/home/HomeContext';
import type { Coords } from '@/types';
import { distanceMeters } from '@/utils/geo';

/**
 * Konum bu kadar yer değiştirmeden kullanıcı "hareket etti" sayılmaz. GPS
 * dururken de birkaç metre titrer; eşik bunun üstünde, yürüme adımının altında.
 */
export const HAREKET_ESIGI_M = 40;

/** Rota önizlemesinde otomatik takibin o rota için durumu. */
export interface RotaTakipDurumu {
  /** Durumun ait olduğu rota (kimlik karşılaştırması); rota değişince sıfırlanır. */
  rota: unknown;
  /** Rota ekrandayken görülen ilk canlı konum — hareketin ölçüldüğü nokta. */
  baslangic: Coords | null;
  /** Bu rota için karar verildi: bir daha otomatik açılmaz. */
  bitti: boolean;
  /** Yeni rota için takibin kapanması isteniyor, `mod` henüz `none` olmadı. */
  kapaniyor: boolean;
}

export const BOS_TAKIP_DURUMU: RotaTakipDurumu = {
  rota: null,
  baslangic: null,
  bitti: false,
  kapaniyor: false,
};

export interface RotaTakipGirdisi {
  /** Haritada gösterilen seçili rota; yoksa `null`. */
  rota: unknown;
  /** Rota kullanıcının kendi konumundan mı başlıyor ("Konumunuz")? */
  konumdan: boolean;
  /** Ana ekran önde mi (sürüş ekranı ya da bir panel ekranı üstünde değil)? */
  odakta: boolean;
  /** Konum tuşunun şu anki modu. */
  mod: TrackingMode;
  /** Gerçek GPS okuması; önbellekten gelen bayat konum (`live: false`) için `null`. */
  konum: Coords | null;
}

/**
 * Rota önizlemesinde kamera kullanıcıyı ne zaman takip etmeye başlasın?
 *
 * Rota kurulunca kamera tüm rotaya sığdırılır (karşılaştırma için); kullanıcı
 * yerinde dururken bu görünüm bozulmamalı. Ama rota boyunca İLERLEMEYE
 * başlayınca konum noktası ekrandan çıkıyordu ve kamera sabit kalıyordu
 * (2026-10-08, kullanıcı bildirdi). Çözüm: kullanıcı `HAREKET_ESIGI_M`
 * kadar yer değiştirince konum tuşuna basılmış gibi takip açılır — rota başına
 * EN FAZLA BİR KEZ. Sonrası kullanıcının elinde: haritayı kaydırmak takibi
 * kapatır ve geri açmak konum tuşunun işi (elle kaydırırken altından çekmeme
 * kuralıyla aynı).
 *
 * Açılmaz: rota kullanıcının konumundan başlamıyorsa (başka şehirde planlama),
 * ana ekran önde değilse, takip zaten açıksa (kullanıcı kendi açtı).
 *
 * KAPANIR: takip açıkken yeni bir rota kümesi gelirse (kapatıp yenisini
 * kurmak, varışı/başlangıcı değiştirmek, durak eklemek) takip kapatılır. Alternatif
 * SEÇMEK yeni küme değil: kamera oynamıyor, takip sürer. Rota az önce ekrana
 * sığdırıldı; takip açık kalsaydı bir sonraki GPS okuması kamerayı kullanıcıya
 * çekip bu görünümü ezerdi (2026-10-08, emülatörde görüldü). Karar yeni rota
 * için baştan verilir: kullanıcı yine ilerlerse takip yeniden açılır.
 *
 * Saf: durumu verir, yeni durumu ve "şimdi aç / kapat" kararını döner.
 */
export function rotaTakibiAdimi(
  onceki: RotaTakipDurumu,
  girdi: RotaTakipGirdisi,
): { durum: RotaTakipDurumu; ac: boolean; kapat: boolean } {
  // Yeni rota ya da rota yok: baştan başla.
  const yeniRota = onceki.rota !== girdi.rota;
  const durum = yeniRota ? { ...BOS_TAKIP_DURUMU, rota: girdi.rota } : onceki;

  if (yeniRota && girdi.rota && girdi.mod !== 'none') {
    return { durum: { ...durum, kapaniyor: true }, ac: false, kapat: true };
  }
  // Kapatma isteği verildi, mod henüz `none` olmadı: o kapanmadan karar verme
  // (aksi hâlde bizim isteğimiz "kullanıcı kendisi açtı" diye okunurdu).
  if (durum.kapaniyor && girdi.mod !== 'none') return { durum, ac: false, kapat: false };
  const guncel = durum.kapaniyor ? { ...durum, kapaniyor: false } : durum;
  const degismedi = { durum: guncel, ac: false, kapat: false };

  if (!girdi.rota || !girdi.konumdan || guncel.bitti) return degismedi;
  // Ana ekran önde değil: hareket ölçümü de durur; dönünce yeni noktadan başlar.
  if (!girdi.odakta) return { durum: { ...guncel, baslangic: null }, ac: false, kapat: false };
  // Kullanıcı konum tuşunu kendisi açtı: bu rota için bizim işimiz yok.
  if (girdi.mod !== 'none') return { durum: { ...guncel, bitti: true }, ac: false, kapat: false };
  if (!girdi.konum) return degismedi;
  if (!guncel.baslangic) {
    return { durum: { ...guncel, baslangic: girdi.konum }, ac: false, kapat: false };
  }
  if (distanceMeters(guncel.baslangic, girdi.konum) < HAREKET_ESIGI_M) return degismedi;
  return { durum: { ...guncel, bitti: true }, ac: true, kapat: false };
}
