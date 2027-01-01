import { useState, type Ref } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SetFields, SetTypePicker, typeName } from '@/components/SetFields';
import { NeonButton } from '@/components/ui/kit';
import { Tap } from '@/components/ui/motion';
import { estimate1RM } from '@/constants/gamification';
import type { SetType } from '@/constants/mockData';
import { comma, EMPTY_DRAFT, toNumber, type Advice, type SetDraft } from '@/constants/sets';
import { FORGE, Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';

export type EntryDraft = SetDraft & { rir: number | null; type: SetType };
export const EMPTY_ENTRY: EntryDraft = { ...EMPTY_DRAFT, rir: null, type: 'normal' };

/** La prochaine série : conseil, deux cases, Valider. Le reste est rangé dans « Options ». */
export function SetEntry({ ref, number, draft, cardio, advice, notes, onChange, onConfirm, onUndo, onPlates, onNotes, onFocus, onBlur }: {
  ref?: Ref<View>; number: number; draft: EntryDraft; cardio: boolean; advice: Advice | null; notes: string;
  onChange: (patch: Partial<EntryDraft>) => void;
  /** false s'il manque les répétitions ou le temps. */
  onConfirm: () => boolean;
  onUndo?: () => void; onPlates: () => void; onNotes: (text: string) => void; onFocus: () => void; onBlur: () => void;
}) {
  const haptic = useHaptics();
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(0);
  const confirm = () => { if (!onConfirm()) setMissing(n => n + 1); };
  const oneRM = cardio ? 0 : estimate1RM(toNumber(draft.kg), toNumber(draft.reps));
  const chosen = [draft.type !== 'normal' && typeName(draft.type), draft.rir !== null && `RIR ${draft.rir}`, notes && 'Note'].filter(Boolean).join(' · ');

  return (
    <View style={{ padding: 13, gap: 10 }}>
      <View ref={ref} collapsable={false} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={Type.label}>Série {number}</Text>
          {oneRM > 0 && <Text style={Type.label}>1RM estimé <Text style={{ color: FORGE.accentTint, fontFamily: Font.extrabold }}>{oneRM} kg</Text></Text>}
        </View>
        {advice && draft.type === 'normal' && (
          <Tap depth={0.97} accessibilityRole="button" accessibilityHint="Remplit les cases"
            onPress={() => { haptic.selection(); onChange({ kg: comma(advice.weight), reps: String(advice.reps) }); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: FORGE.accentDim }}>
            <Ionicons name="bulb-outline" size={20} color={FORGE.accentTint} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Font.bold, fontSize: 15, color: FORGE.text1 }}>Essaie {advice.weight > 0 ? `${comma(advice.weight)} kg × ${advice.reps}` : `${advice.reps} répétitions`}</Text>
              <Text style={Type.caption}>{advice.why}</Text>
            </View>
            <Text style={{ fontFamily: Font.bold, fontSize: 13, color: FORGE.accentTint }}>Remplir</Text>
          </Tap>
        )}
        <SetFields draft={draft} cardio={cardio} base={advice} missing={missing} onChange={onChange} onFocus={onFocus} onBlur={onBlur} onSubmit={confirm} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NeonButton label="Valider la série" icon="checkmark" onPress={confirm} style={{ flex: 1 }} />
          {onUndo && (
            <Tap depth={0.9} onPress={onUndo} accessibilityRole="button" accessibilityLabel="Annuler la dernière série"
              style={{ width: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: FORGE.border2 }}>
              <Ionicons name="arrow-undo" size={18} color={FORGE.text2} />
            </Tap>
          )}
        </View>
      </View>

      <Pressable onPress={() => { haptic.selection(); setOpen(o => !o); }} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Ionicons name="options-outline" size={17} color={FORGE.text2} />
        <Text style={{ ...Type.body, fontFamily: Font.semibold }}>Options{chosen ? <Text style={{ color: FORGE.accentTint }}> · {chosen}</Text> : null}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={15} color={FORGE.text3} />
      </Pressable>

      {open && (
        <View style={{ gap: 12 }}>
          {!cardio && <>
            <SetTypePicker value={draft.type} onChange={type => onChange({ type })} />
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={Type.label}>RIR</Text>
                {[0, 1, 2, 3, 4, 5].map(r => (
                  <Tap key={r} depth={0.86} hitSlop={{ top: 3, bottom: 3 }} onPress={() => { haptic.selection(); onChange({ rir: draft.rir === r ? null : r }); }}
                    accessibilityRole="button" accessibilityLabel={`RIR ${r}`} accessibilityState={{ selected: draft.rir === r }}
                    style={{ flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: draft.rir === r ? FORGE.accentTint : 'rgba(255,255,255,0.05)' }}>
                    <Text style={{ ...Type.body, fontFamily: Font.semibold, color: draft.rir === r ? FORGE.bg : FORGE.text2 }}>{r}</Text>
                  </Tap>
                ))}
              </View>
              <Text style={Type.caption}>Répétitions encore possibles avant l’échec : 0 = à fond, 5 = facile</Text>
            </View>
            <Tap onPress={onPlates} accessibilityRole="button"
              style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, borderWidth: 1, borderColor: FORGE.border2 }}>
              <Ionicons name="disc-outline" size={18} color={FORGE.cyan} />
              <Text style={{ ...Type.body, fontFamily: Font.semibold }}>Calculer les disques</Text>
            </Tap>
          </>}
          <TextInput value={notes} onChangeText={onNotes} placeholder="Notes sur cet exercice…" placeholderTextColor={FORGE.text3}
            style={{ ...Type.body, minHeight: 48, borderBottomWidth: 1, borderBottomColor: FORGE.border2, paddingVertical: 6 }} />
        </View>
      )}
    </View>
  );
}
