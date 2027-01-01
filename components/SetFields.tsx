import { useEffect, useRef } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Shake, Tap } from '@/components/ui/motion';
import type { SetType } from '@/constants/mockData';
import { comma, toNumber, type Advice, type SetDraft } from '@/constants/sets';
import { FORGE, Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';

const input = { flex: 1, minWidth: 0, height: 52, padding: 0, textAlign: 'center' as const, fontFamily: Font.black, fontSize: 34, letterSpacing: -1, color: FORGE.text1, fontVariant: ['tabular-nums' as const] };

/** Les deux grandes cases d'une série : poids et réps, ou temps et distance en cardio.
    `missing` augmente quand il manque la case obligatoire : elle se secoue et s'ouvre. */
export function SetFields({ draft, cardio, base, missing = 0, onChange, onFocus, onBlur, onSubmit }: {
  draft: SetDraft; cardio: boolean; base?: Advice | null; missing?: number;
  onChange: (patch: Partial<SetDraft>) => void; onFocus?: () => void; onBlur?: () => void; onSubmit?: () => void;
}) {
  const haptic = useHaptics();
  const required = useRef<TextInput>(null);
  useEffect(() => { if (missing) required.current?.focus(); }, [missing]);

  // Case vide : le premier appui part du conseil au lieu de zéro.
  const bump = (key: keyof SetDraft, delta: number, start = 0) => {
    haptic.selection();
    const next = draft[key].trim() === '' && start > 0 ? start : Math.max(0, toNumber(draft[key]) + delta);
    onChange({ [key]: comma(Math.round(next * 100) / 100) });
  };
  const field = (key: keyof SetDraft, label: string, decimal = false, ref?: typeof required, placeholder = '0') => (
    <TextInput ref={ref} value={draft[key]} onChangeText={text => onChange({ [key]: text })} onFocus={onFocus} onBlur={onBlur} onSubmitEditing={onSubmit}
      accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={FORGE.border2} selectTextOnFocus maxFontSizeMultiplier={1.2}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'} returnKeyType="done" maxLength={6} style={input} />
  );
  const box = (title: string, fields: React.ReactNode, less: () => void, more: () => void, step: string) => (
    <View style={{ flex: 1, padding: 8, paddingTop: 10, borderRadius: 16, backgroundColor: FORGE.bg3, borderWidth: 1, borderColor: FORGE.border2 }}>
      <Text style={{ ...Type.label, textAlign: 'center' }}>{title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>{fields}</View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {([['remove', less, `Enlever ${step}`], ['add', more, `Ajouter ${step}`]] as const).map(([icon, press, label]) => (
          <Tap key={icon} depth={0.9} onPress={press} accessibilityRole="button" accessibilityLabel={label}
            style={{ flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.bg4 }}>
            <Ionicons name={icon} size={22} color={FORGE.accentTint} />
          </Tap>
        ))}
      </View>
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {cardio ? (
        <>
          <Shake count={missing} style={{ flex: 1.2 }}>
            {box('Temps (min : s)', <>
              {field('min', 'Minutes', false, required)}
              <Text style={{ fontFamily: Font.black, fontSize: 26, color: FORGE.text3 }}>:</Text>
              {field('sec', 'Secondes', false, undefined, '00')}
            </>, () => bump('min', -1), () => bump('min', 1), '1 minute')}
          </Shake>
          {box('Distance (km)', field('km', 'Distance en kilomètres', true), () => bump('km', -0.5), () => bump('km', 0.5), '500 mètres')}
        </>
      ) : (
        <>
          {box('Poids (kg)', field('kg', 'Poids en kilogrammes', true), () => bump('kg', -2.5, base?.weight), () => bump('kg', 2.5, base?.weight), '2,5 kilos')}
          <Shake count={missing} style={{ flex: 1 }}>
            {box('Répétitions', field('reps', 'Répétitions', false, required), () => bump('reps', -1, base?.reps), () => bump('reps', 1, base?.reps), '1 répétition')}
          </Shake>
        </>
      )}
    </View>
  );
}

const TYPES = [
  { t: 'normal', icon: 'barbell-outline', c: FORGE.accentTint, label: 'Série normale', short: 'Normale' },
  { t: 'warmup', icon: 'flame-outline', c: FORGE.cyan, label: 'Série d’échauffement', short: 'Échauff.' },
  { t: 'drop', icon: 'trending-down', c: FORGE.orange, label: 'Drop set', short: 'Drop' },
  { t: 'failure', icon: 'skull-outline', c: FORGE.danger, label: 'Série à l’échec', short: 'Échec' },
] as const;
export const typeName = (type: SetType) => TYPES.find(({ t }) => t === type)!.short;

export function SetTypePicker({ value, onChange }: { value: SetType; onChange: (type: SetType) => void }) {
  const haptic = useHaptics();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {TYPES.map(({ t, icon, c, label, short }) => (
        <Tap key={t} depth={0.92} onPress={() => { haptic.selection(); onChange(t); }}
          accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: value === t }}
          style={{ flex: 1, minHeight: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: value === t ? c : 'rgba(255,255,255,0.05)' }}>
          <Ionicons name={icon} size={18} color={value === t ? FORGE.bg : FORGE.text2} />
          <Text numberOfLines={1} style={{ fontFamily: Font.bold, fontSize: 11, color: value === t ? FORGE.bg : FORGE.text2 }}>{short}</Text>
        </Tap>
      ))}
    </View>
  );
}
