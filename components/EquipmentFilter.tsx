import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { OptionSheet } from '@/components/OptionSheet';
import { EQUIPMENT_IMAGES } from '@/constants/equipmentImages';
import type { Exercise } from '@/constants/mockData';
import { FORGE, Font } from '@/constants/theme';

const ALL = 'Tous les équipements';

/** `value` null : aucun tri. */
export function EquipmentFilter({ exercises, value, onChange }: { exercises: Exercise[]; value: string | null; onChange: (value: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const counts: Record<string, number> = {};
  for (const e of exercises) counts[e.equipment] = (counts[e.equipment] ?? 0) + 1;
  const options = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const color = value ? FORGE.accent : FORGE.text2;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 10, borderRadius: 12, borderWidth: 1,
      backgroundColor: value ? FORGE.accentDim : FORGE.bg2, borderColor: value ? FORGE.accent : FORGE.border }}>
      <Pressable accessibilityRole="button" accessibilityLabel={value ? `Équipement : ${value}` : 'Trier par équipement'} onPress={() => setOpen(true)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingLeft: 12, paddingRight: value ? 4 : 12, opacity: pressed ? 0.7 : 1 })}>
        {value && EQUIPMENT_IMAGES[value]
          ? <Image source={EQUIPMENT_IMAGES[value]} style={{ width: 30, height: 30 }} contentFit="contain" accessible={false} />
          : <Ionicons name="options-outline" size={17} color={color} />}
        <Text style={{ fontFamily: Font.semibold, fontSize: 14, color }}>{value ?? 'Équipement'}</Text>
        {!value && <Ionicons name="chevron-down" size={15} color={color} />}
      </Pressable>
      {value && (
        <Pressable accessibilityRole="button" accessibilityLabel="Afficher tous les équipements" onPress={() => onChange(null)}
          style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Ionicons name="close" size={18} color={color} />
        </Pressable>
      )}
      {open && (
        <OptionSheet label="Équipement" options={[ALL, ...options]} value={value ?? ALL} images={EQUIPMENT_IMAGES}
          detail={option => String(counts[option] ?? exercises.length)}
          onChange={option => onChange(option === ALL ? null : option)} onClose={() => setOpen(false)} />
      )}
    </View>
  );
}
