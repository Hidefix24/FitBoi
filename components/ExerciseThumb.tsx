import { View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '@/constants/useTheme';
import { currentSlug, movementSlug } from '@/constants/movekit';
import { photoUri } from '@/constants/photo';
import { useStore } from '@/constants/store';
import type { Exercise } from '@/constants/mockData';

const images = require.context('../assets/exercises', false, /\.webp$/);
const womenImages = require.context('../assets/exercises-female', false, /\.webp$/);
const available = new Set(images.keys());

/** Le mouvement en boucle. `still` le fige, pour les longues listes affichées en entier. */
export function ExerciseThumb({ exercise, color, size = 48, plain = false, still = false }: {
  exercise: Pick<Exercise, 'id' | 'movement' | 'photo'>; color: string; size?: number; plain?: boolean; still?: boolean;
}) {
  const FORGE = useTheme();
  const { profile } = useStore();
  const reduceMotion = useReducedMotion();
  const slug = movementSlug(exercise.id) ?? currentSlug(exercise.movement);
  const file = `./${slug}.webp`;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: plain ? 'visible' : 'hidden', alignItems: 'center',
      justifyContent: 'center', ...(!plain && { backgroundColor: FORGE.bg3, borderWidth: 1, borderColor: `${color}55` }) }}>
      {exercise.photo
        ? <Image source={photoUri(exercise.photo)} style={{ width: size, height: size, borderRadius: plain ? 12 : 0 }} contentFit="cover" accessible={false} />
        : available.has(file)
        ? <Image source={(profile.sex === 'F' ? womenImages : images)(file)} style={{ width: size - 6, height: size - 6 }} contentFit="contain" autoplay={!still && !reduceMotion} accessible={false} />
        : <Ionicons name="barbell-outline" size={size * 0.45} color={color} />}
    </View>
  );
}
