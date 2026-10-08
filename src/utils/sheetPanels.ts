import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Coords, Station, StationCategory } from '@/types';

/**
 * V2 ana sayfanın panel yığını — saf reducer (spec K4).
 *
 * Apple Haritalar'da incelenen davranışın modeli: yer kartı → yol tarifi →
 * ✕ → yer kartına geri dönüş; aramadan bir sonuç seçilince arama paneli
 * kartla YER DEĞİŞTİRİR (kart kapanınca ana sayfaya dönülür). Yığının dibinde
 * HEP `home` var. Her panel kendi son basamağını hatırlar.
 */
export type SheetDetent = 'collapsed' | 'medium' | 'large';
export type SearchMode = 'explore' | 'destination' | 'origin' | 'addStop';

export type Panel =
  | { kind: 'home' }
  | { kind: 'search'; mode: SearchMode }
  | { kind: 'category'; category: StationCategory; center: Coords | null }
  | { kind: 'stationList' }
  | { kind: 'station'; station: Station }
  | { kind: 'place'; place: PlaceResult }
  | { kind: 'directions' }
  | { kind: 'routeStations' };

export interface PanelEntry {
  panel: Panel;
  detent: SheetDetent;
}

export interface SheetState {
  stack: readonly PanelEntry[];
}

export type SheetAction =
  | { type: 'push'; panel: Panel; detent?: SheetDetent }
  | { type: 'replaceTop'; panel: Panel; detent?: SheetDetent }
  | { type: 'pop' }
  | { type: 'reset'; detent?: SheetDetent }
  | { type: 'setDetent'; detent: SheetDetent };

export const DEFAULT_DETENT: Record<Panel['kind'], SheetDetent> = {
  home: 'collapsed',
  search: 'large',
  category: 'medium',
  stationList: 'large',
  station: 'medium',
  place: 'medium',
  directions: 'medium',
  routeStations: 'large',
};

export const DETENT_INDEX: Record<SheetDetent, 0 | 1 | 2> = { collapsed: 0, medium: 1, large: 2 };
export const INDEX_DETENT: readonly SheetDetent[] = ['collapsed', 'medium', 'large'];

/**
 * Açılış ORTA basamakta: kullanıcı uygulamayı açar açmaz yakındaki
 * istasyonları görüyor. Yalnız arama kutusu isteyen aşağı çeker. Haritayı
 * kaydırmak sayfayı ETKİLEMEZ (2026-10-01, kullanıcı kararı): eskiden
 * `mapGesture` home'u `collapsed`'a indiriyordu, telefonda "ortalık karışıyor,
 * çekmece kapanıyor" diye bildirildi.
 */
export const INITIAL_SHEET: SheetState = {
  stack: [{ panel: { kind: 'home' }, detent: 'medium' }],
};

export function topEntry(state: SheetState): PanelEntry {
  return state.stack[state.stack.length - 1];
}

function ustuDegistir(state: SheetState, entry: PanelEntry): SheetState {
  return { stack: [...state.stack.slice(0, -1), entry] };
}

export function sheetReducer(state: SheetState, action: SheetAction): SheetState {
  const ust = topEntry(state);
  switch (action.type) {
    case 'push': {
      const entry = {
        panel: action.panel,
        detent: action.detent ?? DEFAULT_DETENT[action.panel.kind],
      };
      // Aynı türden panel (başka bir istasyon pini) yığını derinleştirmez.
      if (ust.panel.kind === action.panel.kind && state.stack.length > 1) {
        return ustuDegistir(state, entry);
      }
      return { stack: [...state.stack, entry] };
    }
    case 'replaceTop': {
      const entry = {
        panel: action.panel,
        detent: action.detent ?? DEFAULT_DETENT[action.panel.kind],
      };
      // `home`'un yerine geçilmez — dipteki ana sayfa hep kalır.
      if (state.stack.length === 1) return { stack: [...state.stack, entry] };
      // Üstün ALTINDAKİ panel zaten aynı türdense onunla birleşir (`push`'un
      // "aynı tür yığını derinleştirmez" kuralının karşılığı). Yol tarifi
      // açıkken üstüne açılan istasyon kartından "Yol tarifi"ne basmak yığını
      // [home, directions, directions] yapıyordu: ✕ rotayı siliyor ama altta
      // boş bir ikinci "Yol Tarifi" paneli kalıyordu.
      const alt = state.stack[state.stack.length - 2];
      if (state.stack.length > 2 && alt.panel.kind === action.panel.kind) {
        return { stack: [...state.stack.slice(0, -2), entry] };
      }
      return ustuDegistir(state, entry);
    }
    case 'pop':
      return state.stack.length > 1 ? { stack: state.stack.slice(0, -1) } : state;
    case 'reset':
      return { stack: [{ panel: { kind: 'home' }, detent: action.detent ?? 'collapsed' }] };
    case 'setDetent':
      return ust.detent === action.detent
        ? state
        : ustuDegistir(state, { ...ust, detent: action.detent });
  }
}

/** Panelin kimliği — geçiş animasyonu `key`'i ve "bu panel için bir kez" kilitleri. */
export function panelKey(panel: Panel): string {
  switch (panel.kind) {
    case 'station':
      return `station:${panel.station.id}`;
    case 'place':
      return `place:${panel.place.id}`;
    case 'search':
      return `search:${panel.mode}`;
    case 'category':
      return `category:${panel.category}`;
    default:
      return panel.kind;
  }
}

/**
 * gorhom'un `onChange(i)` bildirimini reducer'a yazmalı mıyız? (2026-09-30)
 *
 * `bekleyen`: programla gönderilen (`snapToIndex`) ve henüz varılmamış hedef.
 * Beklerken hedefle uyuşmayan bildirim, ÖNCEKİ bir animasyonun gecikmiş
 * sonucudur — yazılırsa reducer'ı eski basamağa çeker. Telefonda görüldü:
 * aramayı kapatıp hemen yeniden açınca kapanışın `onChange(0)`'ı yeni "arama /
 * büyük" hedefini ezdi; sayfa küçükte kaldı, klavye açık ("klavye açıldı ama
 * arama ekranı açılmadı").
 */
export function sayfaDegistiBildirimi(
  bekleyen: number | null,
  i: number,
): { kabul: boolean; bekleyen: number | null } {
  if (bekleyen === null) return { kabul: true, bekleyen: null };
  if (i === bekleyen) return { kabul: true, bekleyen: null };
  return { kabul: false, bekleyen };
}

/**
 * gorhom `onAnimate(_, hedefIndex)`: başka bir hedefe animasyon başladıysa
 * (kullanıcı sayfayı sürükledi) bekleme düşer; sonraki bildirim kullanıcınındır.
 */
export function sayfaAnimasyonuBasladi(bekleyen: number | null, hedefIndex: number): number | null {
  return bekleyen !== null && hedefIndex === bekleyen ? bekleyen : null;
}

/**
 * Kullanıcı sayfayı sürükleyip bıraktığında hedef basamağı animasyon BAŞLARKEN
 * reducer'a yazalım mı? gorhom `onChange`'i animasyon BİTİNCE veriyor; harita
 * alt payı basamağa bağlı olduğu için harita, sayfa yerine oturduktan SONRA
 * kayıyordu. Erken bildirimle ikisi birlikte hareket eder.
 *
 * Dönen: bildirilecek basamak indeksi ya da `null` (bildirme). Programla
 * gönderilen snap sürerken (`bekleyen`) reducer hedefi zaten biliyor.
 */
export function sayfaErkenBildirimi(
  bekleyen: number | null,
  bildirilen: number,
  hedefIndex: number,
): number | null {
  if (bekleyen !== null) return null;
  if (hedefIndex < 0 || hedefIndex >= INDEX_DETENT.length) return null;
  return hedefIndex === bildirilen ? null : hedefIndex;
}

/**
 * Üstteki hızlı filtre çiplerinden (DC / HPC / AC) hangisi AKTİF? Harita
 * süzgeciyle AYNI kaynak: en üstteki panel kategori paneliyse onun kategorisi
 * (`HomeScreen` → `haritaKategorisi`). Üstte başka bir panel varsa (ör.
 * listeden açılan istasyon kartı) harita da süzülmüyor, çip de sönük.
 */
export function aktifKategori(state: SheetState): StationCategory | null {
  const { panel } = topEntry(state);
  return panel.kind === 'category' ? panel.category : null;
}

/**
 * Haritada İŞARETLENECEK yer: panel yığınındaki EN ÜSTTEKİ yer kartı (`place`).
 * Aramadan seçilen yerin kartı açıkken ve üstüne bir panel açılınca ("Yakındaki
 * istasyonlar", istasyon kartı) da yer pini haritada kalır — kart hâlâ altta
 * duruyor, geri dönülünce aynı yere. Kart kapanınca (yığından çıkınca) pin de gider.
 * Yığında yer kartı yoksa `null`.
 */
export function aktifYer(state: SheetState): PlaceResult | null {
  for (let i = state.stack.length - 1; i >= 0; i--) {
    const { panel } = state.stack[i];
    if (panel.kind === 'place') return panel.place;
  }
  return null;
}

/**
 * Hızlı filtre çipine dokunuş (2026-10-01, kullanıcı istedi): aktif çipe
 * tekrar dokunmak filtreyi KALDIRIR (kategori paneli kapanır, önceki panele
 * dönülür); başka bir çip kategoriyi değiştirir. Eskiden aktif çip her
 * dokunuşta aynı paneli yeniden açıyordu — filtrenin açık olduğu da, nasıl
 * kapanacağı da belli değildi.
 */
export function kategoriCipiEylemi(state: SheetState, category: StationCategory): SheetAction {
  return aktifKategori(state) === category
    ? { type: 'pop' }
    : { type: 'push', panel: { kind: 'category', category, center: null } };
}
