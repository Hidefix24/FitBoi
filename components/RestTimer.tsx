import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, View, Text, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { FORGE, Font } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';

export const restClock = (secs: number) => `${Math.floor(Math.max(0, secs) / 60)}:${String(Math.max(0, secs) % 60).padStart(2, '0')}`;

/** Le repos, en haut de la séance : il continue pendant qu’on corrige ou prépare la suite. */
export function RestBar({ secs, total, onAdd, onSkip }: {
  secs: number; total: number; onAdd: () => void; onSkip: () => void;
}) {
  const haptic = useHaptics();
  const hapticRef = useRef(haptic);
  hapticRef.current = haptic;
  // les trois dernières secondes se sentent sans regarder l'écran
  useEffect(() => { if (secs > 0 && secs <= 3) hapticRef.current.light(); }, [secs]);
  return (
    <View style={{ marginHorizontal: 14, marginBottom: 6, borderRadius: 14, overflow: 'hidden', backgroundColor: FORGE.accentDim }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View accessible accessibilityRole="timer" accessibilityLabel={`Repos, ${restClock(secs)} restant`}
          style={{ flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14 }}>
          <Ionicons name="timer-outline" size={20} color={FORGE.accentTint} />
          <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.text2 }}>Repos</Text>
          <Text style={{ fontFamily: Font.black, fontSize: 20, color: FORGE.text1, fontVariant: ['tabular-nums'] }}>{restClock(secs)}</Text>
        </View>
        <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel="Ajouter 30 secondes" style={{ minWidth: 56, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.accentTint }}>+30 s</Text>
        </Pressable>
        <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel="Passer le repos" style={{ width: 48, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="close" size={20} color={FORGE.text2} />
        </Pressable>
      </View>
      <View style={{ height: 3, width: `${Math.min(100, Math.max(0, secs / total) * 100)}%`, backgroundColor: FORGE.accent }} />
    </View>
  );
}

/** Durée écrite à la main, en minutes et secondes. Vaut 0 si tout est effacé : à refuser à l’enregistrement. */
export function RestInput({ secs, onChange, fontSize = 40 }: { secs: number; onChange: (secs: number) => void; fontSize?: number }) {
  // Texte en cours de frappe ; en quittant le champ, 90 secondes redevient 1:30.
  const [draft, setDraft] = useState<{ min: string; sec: string } | null>(null);
  const shown = draft ?? { min: String(Math.floor(secs / 60)), sec: String(secs % 60).padStart(2, '0') };
  const field = (key: 'min' | 'sec', label: string, unit: string) => (
    <View style={{ alignItems: 'center' }}>
      <TextInput value={shown[key]} accessibilityLabel={label} keyboardType="number-pad" returnKeyType="done" maxLength={2} selectTextOnFocus
        onChangeText={text => {
          const next = { ...shown, [key]: text.replace(/\D/g, '') };
          setDraft(next);
          onChange(Number(next.min) * 60 + Number(next.sec));
        }}
        onBlur={() => setDraft(null)}
        style={{ width: fontSize * 1.7, height: fontSize * 1.5, padding: 0, borderRadius: 12, borderWidth: 1, borderColor: FORGE.border2, backgroundColor: FORGE.bg3,
          textAlign: 'center', fontFamily: Font.black, fontSize, color: FORGE.text1, fontVariant: ['tabular-nums'] }} />
      <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 4 }}>{unit}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {field('min', 'Minutes de repos', 'min')}
      <Text style={{ fontFamily: Font.black, fontSize, lineHeight: fontSize * 1.4, color: FORGE.text3 }}>:</Text>
      {field('sec', 'Secondes de repos', 's')}
    </View>
  );
}

/** Réglage du repos, pour un exercice ou pour tous. */
export function RestSettings({ initial, exercise, onSave, onClose }: {
  initial: number; exercise: string; onSave: (secs: number, all: boolean) => void; onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const haptic = useHaptics();
  const [secs, setSecs] = useState(initial);
  const step = (delta: number) => { haptic.selection(); setSecs(s => Math.max(Math.min(15, s), s + delta)); };
  return (
    <Modal visible transparent animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Pressable accessibilityLabel="Fermer" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }} onPress={onClose} />
      <View style={{ backgroundColor: FORGE.bg2, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: insets.bottom + 20, borderTopWidth: 1, borderTopColor: FORGE.border }}>
        <Text style={{ fontSize: 17, fontFamily: Font.extrabold, color: FORGE.text1 }}>Temps de repos</Text>
        <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, marginTop: 2 }}>Se lance tout seul après chaque série normale</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginVertical: 22 }}>
          <Pressable onPress={() => step(-15)} accessibilityRole="button" accessibilityLabel="Enlever 15 secondes"
            style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.bg3, opacity: pressed ? 0.6 : 1 })}>
            <Ionicons name="remove" size={24} color={FORGE.accentTint} />
          </Pressable>
          <RestInput secs={secs} onChange={setSecs} />
          <Pressable onPress={() => step(15)} accessibilityRole="button" accessibilityLabel="Ajouter 15 secondes"
            style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.bg3, opacity: pressed ? 0.6 : 1 })}>
            <Ionicons name="add" size={24} color={FORGE.accentTint} />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" disabled={!secs} onPress={() => onSave(secs, false)} style={({ pressed }) => ({ minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.accentFill, paddingHorizontal: 12, opacity: !secs ? 0.4 : pressed ? 0.8 : 1 })}>
          <Text numberOfLines={1} style={{ fontFamily: Font.bold, fontSize: 15, color: FORGE.onAccentFill }}>Pour {exercise}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={!secs} onPress={() => onSave(secs, true)} style={({ pressed }) => ({ minHeight: 50, marginTop: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: FORGE.border2, opacity: !secs ? 0.4 : pressed ? 0.8 : 1 })}>
          <Text style={{ fontFamily: Font.bold, fontSize: 15, color: FORGE.text1 }}>Pour tous les exercices</Text>
        </Pressable>
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
