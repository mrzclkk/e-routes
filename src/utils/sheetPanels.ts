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
  | { type: 'setDetent'; detent: SheetDetent }
  | { type: 'mapGesture' };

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
 * istasyonları görüyor. Yalnız arama kutusu isteyen aşağı çeker (ya da
 * haritayı kaydırır — `mapGesture` home'u `collapsed`'a indirir).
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
    case 'mapGesture': {
      const hedef: SheetDetent =
        ust.panel.kind === 'home' || ust.panel.kind === 'search'
          ? 'collapsed'
          : ust.detent === 'large'
            ? 'medium'
            : ust.detent;
      return hedef === ust.detent ? state : ustuDegistir(state, { ...ust, detent: hedef });
    }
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
