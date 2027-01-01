import { Text, View } from 'react-native';
import { MUSCLE_COLORS, type WorkoutExercise } from '@/constants/mockData';
import { workedMuscles } from '@/constants/sets';
import { FORGE, Font } from '@/constants/theme';

/** Les muscles d’une séance en pastilles de couleur, du plus travaillé au moins travaillé. */
export function MuscleDots({ exercises, labels = false, max = 99, size = 10 }: { exercises: WorkoutExercise[]; labels?: boolean; max?: number; size?: number }) {
  const muscles = workedMuscles(exercises);
  return (
    <View accessible={muscles.length > 0} accessibilityLabel={muscles.join(', ')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: labels ? 12 : 3, rowGap: 5 }}>
      {muscles.slice(0, max).map(muscle => (
        <View key={muscle} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: MUSCLE_COLORS[muscle] ?? FORGE.text3 }} />
          {labels && <Text style={{ fontFamily: Font.semibold, fontSize: 13, color: FORGE.text1 }}>{muscle}</Text>}
        </View>
      ))}
    </View>
  );
}
