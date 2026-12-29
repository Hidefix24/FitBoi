import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { MUSCLE_COLORS, type Exercise } from '@/constants/mockData';
import { Font } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';

/** `added` est fourni quand on choisit un exercice pour la séance : la ligne montre alors « + » ou « déjà ajouté ». */
export function ExerciseRow({ exercise, subtitle, last, added, onPress }: {
  exercise: Exercise; subtitle: string; last: boolean; added?: boolean; onPress: (exercise: Exercise) => void;
}) {
  const FORGE = useTheme();
  const color = MUSCLE_COLORS[exercise.muscle] ?? FORGE.accent;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: added }} onPress={() => onPress(exercise)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 16, paddingVertical: 8,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: FORGE.border,
        backgroundColor: pressed ? `${color}10` : 'transparent' })}>
      <ExerciseThumb exercise={exercise} color={color} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontFamily: Font.medium, color: FORGE.text1 }}>{exercise.name}</Text>
        <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>{subtitle}</Text>
      </View>
      {added !== undefined && <Ionicons name={added ? 'checkmark-circle' : 'add-circle'} size={22} color={FORGE.accent} />}
    </Pressable>
  );
}
