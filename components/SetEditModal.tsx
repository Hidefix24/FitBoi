import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SetFields, SetTypePicker } from '@/components/SetFields';
import { Tap } from '@/components/ui/motion';
import type { ExerciseSet } from '@/constants/mockData';
import { draftOf, readDraft } from '@/constants/sets';
import { FORGE, Font, Type } from '@/constants/theme';

/** Corriger une série déjà notée. `withType` permet aussi de changer son type. */
export function SetEditModal({ set, withType, note, onSave, onDelete, onClose }: {
  set: ExerciseSet; withType?: boolean; note?: string;
  onSave: (patch: Partial<ExerciseSet>) => void; onDelete: () => void; onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [draft, setDraft] = useState(() => draftOf(set));
  const [type, setType] = useState(set.type ?? 'normal');
  const [missing, setMissing] = useState(0);
  // Une ancienne série de cardio notée en répétitions garde ses répétitions.
  const cardio = set.secs != null;
  const save = () => {
    const read = readDraft(draft, cardio);
    if (!read) { setMissing(n => n + 1); return; }
    onSave(withType ? { ...read, type } : read);
    onClose();
  };
  return (
    <Modal visible transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}>
          <Pressable accessibilityLabel="Fermer" onPress={onClose} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
          <View style={{ backgroundColor: FORGE.bg2, borderRadius: 20, padding: 16, gap: 14, borderWidth: 1, borderColor: FORGE.border }}>
            <View>
              <Text style={Type.headline}>Modifier la série</Text>
              {note && <Text style={{ ...Type.label, color: FORGE.accentTint, marginTop: 4, fontVariant: ['tabular-nums'] }}>{note}</Text>}
            </View>
            <SetFields draft={draft} cardio={cardio} missing={missing} onChange={patch => setDraft(d => ({ ...d, ...patch }))} onSubmit={save} />
            {withType && !cardio && <SetTypePicker value={type} onChange={setType} />}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Tap accessibilityRole="button" onPress={() => { onDelete(); onClose(); }} style={{ flex: 1, minHeight: 50, borderRadius: 12, backgroundColor: FORGE.dangerDim, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: FORGE.danger, fontFamily: Font.bold }}>Supprimer</Text>
              </Tap>
              <Tap accessibilityRole="button" onPress={save} style={{ flex: 1, minHeight: 50, borderRadius: 12, backgroundColor: FORGE.accentFill, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: FORGE.onAccentFill, fontFamily: Font.extrabold }}>Enregistrer</Text>
              </Tap>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
