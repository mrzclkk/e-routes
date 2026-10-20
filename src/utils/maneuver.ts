/**
 * OSRM manevrasını (`step.maneuver.type` + `modifier`) bir ikon adına ve
 * Türkçe yön metnine çeviren saf eşleme (Spec 2B §3.3).
 *
 * Ayrı dosya çünkü `ManeuverBanner.tsx` `react-native` + `@expo/vector-icons`
 * import ediyor ve Vitest bunları çözemiyor; burası saf kalıyor, test
 * edilebiliyor (`navGuide.ts` deseni).
 *
 * Not: spec §3.3 `turn-right` / `turn-left` / `turn-slight-*` / `turn-sharp-*`
 * ailesini istiyordu ama bu MaterialCommunityIcons sürümünde yoklar; en yakın
 * karşılık olan çapraz oklar kullanılıyor. `type` bazlı dallar (döner ada,
 * rampa, çatal) eklendi — eskiden hepsi düz oka düşüyordu.
 */

/** `ManeuverBanner`'ın kullandığı MaterialCommunityIcons adlarının kapalı kümesi. */
export type ManeuverIconName =
  | 'arrow-up'
  | 'arrow-left-top'
  | 'arrow-right-top'
  | 'arrow-top-left'
  | 'arrow-top-right'
  | 'arrow-left-bottom'
  | 'arrow-right-bottom'
  | 'arrow-u-left-top'
  | 'merge'
  | 'sign-direction'
  | 'flag-checkered';

/** modifier → ikon (type özel bir dala girmediğinde kullanılan aile). */
const MODIFIER_IKON: Record<string, ManeuverIconName> = {
  left: 'arrow-left-top',
  right: 'arrow-right-top',
  'slight left': 'arrow-top-left',
  'slight right': 'arrow-top-right',
  'sharp left': 'arrow-left-bottom',
  'sharp right': 'arrow-right-bottom',
  straight: 'arrow-up',
};

const YON: Record<string, string> = {
  left: 'sola',
  right: 'sağa',
  'slight left': 'hafif sola',
  'slight right': 'hafif sağa',
  'sharp left': 'keskin sola',
  'sharp right': 'keskin sağa',
  straight: 'düz',
  uturn: 'geri dön',
};

const isLeftish = (modifier: string | undefined): boolean =>
  typeof modifier === 'string' && modifier.includes('left');

/**
 * Manevra ikonu. Öncelik: varış → U dönüşü → döner ada/kavşak → rampa/birleşme
 * → çatal → modifier ailesi → düz ok.
 */
export function maneuverIcon(type: string, modifier?: string): ManeuverIconName {
  if (type === 'arrive') return 'flag-checkered';
  if (type === 'uturn' || modifier === 'uturn') return 'arrow-u-left-top';
  if (type === 'roundabout' || type === 'rotary' || type === 'roundabout turn') {
    return 'sign-direction';
  }
  if (type === 'merge' || type === 'on ramp') return 'merge';
  if (type === 'off ramp' || type === 'fork') {
    return isLeftish(modifier) ? 'arrow-top-left' : 'arrow-top-right';
  }
  return (modifier ? MODIFIER_IKON[modifier] : undefined) ?? 'arrow-up';
}

/**
 * modifier → "sola" / "hafif sağa" / "geri dön" … ; yoksa "düz".
 *
 * `type: 'arrive'` (ara durağa varış) için modifier "durak sağda" demek, bir
 * dönüş yönü değil: banner "N m sonra sağa" diyerek sürücüyü yanıltmasın diye
 * "durak" döner.
 */
export function yonMetni(modifier?: string, type?: string): string {
  if (type === 'arrive') return 'durak';
  return (modifier && YON[modifier]) ?? 'düz';
}
