import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BEARDS, BUILDS, DEFAULT_AVATAR, HAIR_COLORS, HAIRS, ProfileAvatar, SHIRTS, SKINS, type Avatar } from '@/components/ProfileAvatar';
import { FORGE, Font, Type } from '@/constants/theme';
import { updateProfile, useStore } from '@/constants/store';
import { useHaptics } from '@/constants/useHaptics';

const SECTIONS: { key: keyof Avatar; title: string; options: string[]; color?: (option: string) => string }[] = [
  { key: 'build', title: 'Silhouette', options: Object.keys(BUILDS) },
  { key: 'skin', title: 'Peau', options: Object.keys(SKINS), color: option => SKINS[option][0] },
  { key: 'hair', title: 'Coiffure', options: HAIRS },
  { key: 'hairColor', title: 'Couleur des cheveux', options: Object.keys(HAIR_COLORS), color: option => HAIR_COLORS[option] },
  { key: 'beard', title: 'Barbe', options: BEARDS },
  { key: 'shirt', title: 'Débardeur', options: Object.keys(SHIRTS), color: option => SHIRTS[option] },
];

/** Personnalisation du personnage : chaque choix est enregistré tout de suite. */
export function AvatarEditor({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const haptic = useHaptics();
  const { profile } = useStore();
  const avatar = { ...DEFAULT_AVATAR, ...profile.avatar };

  return (
    <Modal animationType={reduced ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessible={false} onPress={onClose} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.65)' }} />
        <View style={{ maxHeight: height - insets.top - 24, backgroundColor: FORGE.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: FORGE.border2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingTop: 8 }}>
            <Text accessibilityRole="header" style={{ ...Type.headline, flex: 1 }}>Mon personnage</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fermer" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={24} color={FORGE.text1} />
            </Pressable>
          </View>
          <View style={{ alignItems: 'center' }}><ProfileAvatar alive size={140} avatar={avatar} /></View>
          <ScrollView style={{ flexShrink: 1, borderTopWidth: 1, borderTopColor: FORGE.border2 }} contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20, gap: 20 }}>
            {profile.photoUri && (
              <Pressable onPress={() => { haptic.selection(); updateProfile({ photoUri: null }); }} accessibilityRole="button"
                style={({ pressed }) => ({ minHeight: 48, padding: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.accentFill, opacity: pressed ? 0.8 : 1 })}>
                <Text style={{ fontFamily: Font.bold, fontSize: 14, textAlign: 'center', color: FORGE.onAccentFill }}>Retirer ma photo et afficher le personnage</Text>
              </Pressable>
            )}
            {SECTIONS.map(({ key, title, options, color }) => (
              <View key={key} accessibilityRole="radiogroup" accessibilityLabel={title}>
                <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.text2, marginBottom: 10 }}>{title}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {options.map(option => {
                    const selected = avatar[key] === option;
                    return (
                      <Pressable key={option} accessibilityRole="radio" accessibilityLabel={option} accessibilityState={{ checked: selected }} aria-checked={selected}
                        onPress={() => { haptic.selection(); updateProfile({ avatar: { ...avatar, [key]: option } }); }}
                        style={({ pressed }) => ({
                          alignItems: 'center', justifyContent: 'center', borderWidth: 2, opacity: pressed ? 0.7 : 1,
                          borderColor: selected ? FORGE.accent : color ? 'transparent' : FORGE.border,
                          ...(color ? { width: 48, height: 48, borderRadius: 24 } : { width: options.length === 4 ? 81 : 98, paddingVertical: 8, borderRadius: 14, backgroundColor: selected ? FORGE.accentDim : FORGE.bg3 }),
                        })}>
                        {color
                          ? <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color(option), borderWidth: 1, borderColor: FORGE.border2 }} />
                          : <>
                            <ProfileAvatar size={64} avatar={{ ...avatar, [key]: option }} />
                            <Text style={{ fontFamily: Font.semibold, fontSize: 12, marginTop: 6, color: selected ? FORGE.accent : FORGE.text1 }}>{option}</Text>
                          </>}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
