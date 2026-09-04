import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, type as typeScale } from '@/theme';

/**
 * `dc` ve `ac` yalnızca şarj tipi için kullanılır — turuncu bu uygulamada
 * "yüksek gerilim / DC" demek, süs değil. Nötr rozet diğer her şey için.
 */
type Tone = 'dc' | 'ac' | 'neutral';

type Props = {
  label: string;
  tone?: Tone;
};

export default function Badge({ label, tone = 'neutral' }: Props) {
  return (
    <View style={[styles.badge, styles[`bg_${tone}`]]}>
      <Text style={[styles.label, styles[`text_${tone}`]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  label: { ...typeScale.caption, fontWeight: '600' },

  bg_dc: { backgroundColor: colors.dcSoft },
  bg_ac: { backgroundColor: colors.acSoft },
  bg_neutral: { backgroundColor: colors.surfaceSunken },

  text_dc: { color: colors.dc },
  text_ac: { color: colors.ac },
  text_neutral: { color: colors.inkSoft },
});
