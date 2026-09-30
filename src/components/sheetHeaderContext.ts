import { createContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/**
 * Harita çekmecesinin canlı basamak değeri (gorhom `animatedIndex`: 0 küçük,
 * 1 orta, 2 büyük, sürüklerken aradaki kesirler). `MapSheet` panelleri bununla
 * sarar; `SheetHeader` varsa kapalı basamakta kompakt başlığa geçer.
 *
 * Bağlam yoksa (`null`) başlık her zaman tam boy: native formSheet ekranları
 * (Tercihler, Araçlarım…) çekmece değil, onlara dokunulmaz.
 *
 * Neden ayrı bağlam ve `SheetContext` değil: o `screens/home`'da, bileşenlerin
 * ekranlardan içe aktarması katman kuralına ters.
 */
export const SheetHeaderIndexContext = createContext<SharedValue<number> | null>(null);
