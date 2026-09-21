import { createContext, useContext, useMemo, useReducer } from 'react';
import type { Dispatch, ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import {
  INITIAL_SHEET,
  sheetReducer,
  topEntry,
  type PanelEntry,
  type SheetAction,
  type SheetState,
} from '@/utils/sheetPanels';
import { collapsedBottomGap } from '@/components';
import { sheet, spacing } from '@/theme';

/** Sayfanın tutamaç şeridi yüksekliği (`MapSheet` → `Tutamac`). */
export const SHEET_HANDLE_HEIGHT = sheet.handleHeight;
/** Arama satırının yüksekliği (SearchBar 44 pt). */
const ARAMA_SATIRI = 44;

export interface SheetMetrics {
  /** gorhom `snapPoints` — alttan yükseklik, pt: [küçük, orta, büyük]. */
  snapPoints: [number, number, number];
  /** Küçük basamakta kapsülün ekran altından yüksekliği (Apple: ev çubuğunun üstünde yüzer). */
  collapsedBottomGap: number;
}

export interface SheetContextValue {
  state: SheetState;
  top: PanelEntry;
  dispatch: Dispatch<SheetAction>;
  metrics: SheetMetrics;
  /** gorhom'un yazdığı canlı değerler — kontroller ve zemin sayfayla birlikte akar. */
  animatedIndex: SharedValue<number>;
  animatedPosition: SharedValue<number>;
}

const SheetContext = createContext<SheetContextValue | null>(null);

/**
 * V2 ana sayfanın durumu (panel yığını + basamak) ve ölçüleri. Harita
 * bağlamından AYRI: görünen çerçeve her kaydırmada değişiyor, paneller bu
 * yüzden yeniden çizilmesin.
 */
export function SheetProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(sheetReducer, INITIAL_SHEET);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const animatedIndex = useSharedValue(0);
  const animatedPosition = useSharedValue(height);

  const metrics = useMemo<SheetMetrics>(() => {
    const altBosluk = collapsedBottomGap(insets.bottom);
    return {
      collapsedBottomGap: altBosluk,
      snapPoints: [
        SHEET_HANDLE_HEIGHT + ARAMA_SATIRI + spacing.md + altBosluk,
        Math.round(height * sheet.mediumRatio),
        height - (insets.top + sheet.largeTopGap),
      ],
    };
  }, [height, insets.top, insets.bottom]);

  const value = useMemo<SheetContextValue>(
    () => ({ state, top: topEntry(state), dispatch, metrics, animatedIndex, animatedPosition }),
    [state, metrics, animatedIndex, animatedPosition],
  );

  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>;
}

export function useSheet(): SheetContextValue {
  const deger = useContext(SheetContext);
  if (!deger) throw new Error('useSheet, SheetProvider içinde kullanılmalı');
  return deger;
}
