import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, SlideInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FORGE, Font } from '@/constants/theme';
import { Tap } from '@/components/ui/motion';

/** Liste de choix qui monte du bas de l’écran. `detail` ajoute un texte à droite, comme un nombre d’exercices.
    `images` remplace la liste par des cases illustrées. */
export function OptionSheet({ label, options, value, detail, images, onChange, onClose }: {
  label: string; options: string[]; value: string; detail?: (option: string) => string; images?: Record<string, number>; onChange: (value: string) => void; onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Animated.View entering={SlideInDown.duration(300).easing(Easing.out(Easing.cubic))}>
        <Pressable onPress={e => e.stopPropagation()} style={{
          backgroundColor: FORGE.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24,
          borderWidth: 1, borderColor: FORGE.border2, paddingBottom: insets.bottom + 8,
        }}>
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: FORGE.border2 }} />
          </View>
          <Text style={{ fontSize: 13, fontFamily: Font.bold, color: FORGE.text3, textAlign: 'center', marginBottom: 8 }}>{label}</Text>
          <ScrollView style={{ maxHeight: images ? height * 0.72 : 420 }} showsVerticalScrollIndicator={false}
            contentContainerStyle={images && { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 }}>
            {images ? options.map(option => {
              const selected = option === value;
              return (
                <Tap key={option} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => { onChange(option); onClose(); }}
                  style={{
                    flexGrow: 1, flexBasis: '30%', maxWidth: '32%', alignItems: 'center', padding: 8, borderRadius: 14, borderWidth: 1,
                    borderColor: selected ? FORGE.accent : FORGE.border, backgroundColor: selected ? FORGE.accentDim : FORGE.bg4,
                  }}>
                  {images[option]
                    ? <Image source={images[option]} style={{ width: 72, height: 72 }} contentFit="contain" accessible={false} />
                    : <View style={{ height: 72, justifyContent: 'center' }}><Ionicons name="grid-outline" size={34} color={FORGE.text2} /></View>}
                  <View style={{ flex: 1, minHeight: 34, marginTop: 6, justifyContent: 'center' }}>
                    <Text style={{ fontSize: 13, lineHeight: 17, textAlign: 'center', fontFamily: Font.semibold, color: selected ? FORGE.accent : FORGE.text1 }}>{option}</Text>
                  </View>
                  {detail && <Text style={{ fontSize: 12, fontFamily: Font.medium, color: FORGE.text2 }}>{detail(option)}</Text>}
                </Tap>
              );
            }) : options.map((option, i) => {
              const selected = option === value;
              return (
                <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => { onChange(option); onClose(); }}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: 10,
                    paddingHorizontal: 22, paddingVertical: 16,
                    borderTopWidth: i > 0 ? 1 : 0, borderTopColor: FORGE.border,
                    backgroundColor: pressed ? FORGE.accentDim : selected ? 'rgba(172,139,239,0.08)' : 'transparent',
                  })}>
                  <Text style={{ flex: 1, fontSize: 16, fontFamily: selected ? Font.bold : Font.regular, color: selected ? FORGE.accent : FORGE.text1 }}>{option}</Text>
                  {detail && <Text style={{ fontSize: 13, fontFamily: Font.medium, color: FORGE.text3 }}>{detail(option)}</Text>}
                  {selected && <Ionicons name="checkmark" size={18} color={FORGE.accent} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
