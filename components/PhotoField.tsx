import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { FORGE, Font, Type } from '@/constants/theme';
import { photoUri, pickPhoto } from '@/constants/photo';

export function PhotoField({ photo, onChange }: { photo?: string; onChange: (photo: string | undefined) => void }) {
  async function pick(from: 'gallery' | 'camera') {
    const uri = await pickPhoto(from);
    if (uri) onChange(uri);
  }
  const action = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void, color: string = FORGE.accent) => (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: 12,
        backgroundColor: FORGE.bg2, opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={{ ...Type.body, flexShrink: 1, fontFamily: Font.semibold, color }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ ...Type.micro, fontFamily: Font.bold, marginBottom: 8 }}>Photo</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 112, height: 112, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.bg3 }}>
          {photo
            ? <Image source={photoUri(photo)} style={{ width: 112, height: 112 }} contentFit="cover" accessibilityLabel="Photo de l’exercice" />
            : <Ionicons name="image-outline" size={34} color={FORGE.text3} />}
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          {action('Prendre une photo', 'camera-outline', () => pick('camera'))}
          {action('Choisir une photo', 'images-outline', () => pick('gallery'))}
          {photo && action('Retirer la photo', 'close', () => onChange(undefined), FORGE.text2)}
        </View>
      </View>
    </View>
  );
}
