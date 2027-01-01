import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseStats } from '@/components/ExerciseStats';
import { MovementField, Preview } from '@/components/Movement';
import { OptionSheet } from '@/components/OptionSheet';
import { PhotoField } from '@/components/PhotoField';
import { RestInput } from '@/components/RestTimer';
import { EQUIPMENT_IMAGES } from '@/constants/equipmentImages';
import { EQUIPMENTS, MUSCLE_COLORS, type Exercise } from '@/constants/mockData';
import { currentSlug, movementSlug } from '@/constants/movekit';
import { discardPhoto, keepPhoto, photoUri } from '@/constants/photo';
import { addCustomExercise, setExerciseRestTimer, updateExercise, useStore } from '@/constants/store';
import { Font } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';

const MUSCLES = Object.keys(MUSCLE_COLORS);
const CATEGORIES = ['Force','Isolation','Poids du corps','Cardio','Mobilité'];

// ─── Dropdown select ─────────────────────────────────────────────────────────
function DropdownSelect({ label, options, value, images, onChange }: {
  label: string; options: string[]; value: string; images?: Record<string, number>; onChange: (v: string) => void;
}) {
  const FORGE = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, marginBottom: 8 }}>
        {label}
      </Text>

      {/* Bouton déclencheur */}
      <Pressable onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13,
          backgroundColor: FORGE.bg4, borderWidth: 1,
          borderColor: open ? FORGE.accent : FORGE.border2,
          opacity: pressed ? 0.8 : 1,
        })}>
        {images?.[value] && <Image source={images[value]} style={{ width: 34, height: 34, marginVertical: -7, marginRight: 10 }} contentFit="contain" accessible={false} />}
        <Text style={{ flex: 1, fontSize: 15, fontFamily: Font.semibold, color: FORGE.text1 }}>{value}</Text>
        <Ionicons name="chevron-down" size={16} color={FORGE.text3} />
      </Pressable>

      {open && <OptionSheet label={label} options={options} value={value} images={images} onChange={onChange} onClose={() => setOpen(false)} />}
    </View>
  );
}

// ─── Modal Exercice (création / édition) ─────────────────────────────────────
const REST_PRESETS = [30, 60, 90, 120, 180, 300];

function formatRest(secs: number) {
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60), s = secs % 60;
  return s === 0 ? `${m} min` : `${m}:${String(s).padStart(2, '0')}`;
}

/** `onCreated` reçoit l'exercice tout juste créé, après la fermeture. */
export function ExerciseModal({ exercise, initialName = '', onCreated, onClose }: {
  exercise: Exercise | null; // null = création
  initialName?: string;
  onCreated?: (exercise: Exercise) => void;
  onClose: () => void;
}) {
  const FORGE = useTheme();
  const { restTimers, profile } = useStore();
  const isEdit   = exercise !== null;

  const [name,          setName]          = useState(exercise?.name      ?? initialName);
  const [muscle,        setMuscle]        = useState(exercise?.muscle    ?? MUSCLES[0]);
  const [equipment,     setEquipment]     = useState(exercise?.equipment ?? EQUIPMENTS[0]);
  const [category,      setCategory]      = useState(exercise?.category  ?? CATEGORIES[0]);
  const [restTimerSecs, setRestTimerSecs] = useState(restTimers[exercise?.id ?? ''] ?? profile.restDefault ?? 90);

  // Un exercice fourni a son propre mouvement, seuls ceux créés par l’utilisateur en choisissent un.
  const ownMovement = exercise ? movementSlug(exercise.id) : undefined;
  const [movement, setMovement] = useState(ownMovement ?? exercise?.movement);
  const [photo, setPhoto] = useState(exercise?.photo);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'stats' | 'edit'>(isEdit ? 'stats' : 'edit');
  const shownMovement = ownMovement ?? currentSlug(movement);

  async function handleSave() {
    if (saving) return;
    if (!name.trim()) { Alert.alert('Nom requis', 'Merci de saisir un nom.'); return; }
    if (!restTimerSecs) { Alert.alert('Temps de repos requis', 'Merci de saisir un temps de repos.'); return; }
    let created: Exercise | null = null;
    let kept = photo;
    if (photo && photo !== exercise?.photo) {
      setSaving(true);
      try { kept = await keepPhoto(photo); }
      catch { setSaving(false); Alert.alert('Photo non enregistrée', 'Choisis une autre photo, ou retire-la, puis réessaie.'); return; }
    }
    if (isEdit) {
      updateExercise(exercise!.id, { name: name.trim(), muscle, equipment, category, movement, photo: kept });
      if (exercise!.photo && exercise!.photo !== kept) discardPhoto(exercise!.photo);
      setExerciseRestTimer(exercise!.id, restTimerSecs);
    } else {
      created = addCustomExercise({ name: name.trim(), muscle, equipment, category, movement, photo: kept });
      setExerciseRestTimer(created.id, restTimerSecs);
    }
    onClose();
    if (created) onCreated?.(created);
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: FORGE.bg }} behavior="padding">
        {/* Header modal */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
          borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={22} color={FORGE.text2} />
          </Pressable>
          <Text style={{ fontSize: 17, flexShrink: 1, fontFamily: Font.bold, color: FORGE.text1 }}>
            {isEdit ? 'Détails' : 'Nouvel exercice'}
          </Text>
          <Pressable onPress={handleSave} hitSlop={12}>
            <Text style={{ fontSize: 15, fontFamily: Font.bold, color: FORGE.accent }}>
              {isEdit ? 'Enregistrer' : 'Créer'}
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          {tab === 'stats' && photo
            ? <Image source={photoUri(photo)} style={{ width: '100%', aspectRatio: 1.2, borderRadius: 16, marginBottom: 16 }} contentFit="cover" accessibilityLabel="Photo de l’exercice" />
            : (ownMovement || tab === 'stats') && shownMovement && <View style={{ marginBottom: 16 }}><Preview slug={shownMovement} aspectRatio={1.2} /></View>}

          {isEdit && (
            <View style={{ flexDirection: 'row', backgroundColor: FORGE.bg2, borderRadius: 12, padding: 4, marginBottom: 16 }}>
              {([['stats', 'Mes résultats'], ['edit', 'Réglages']] as const).map(([id, label]) => (
                <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)}
                  style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: tab === id ? FORGE.accentDim : 'transparent' }}>
                  <Text style={{ fontFamily: tab === id ? Font.bold : Font.medium, fontSize: 14, color: tab === id ? FORGE.accent : FORGE.text3 }}>{label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {tab === 'stats' && exercise ? <ExerciseStats exercise={exercise} /> : <>
          {!ownMovement && <PhotoField photo={photo} onChange={setPhoto} />}
          {!ownMovement && <MovementField slug={movement} onChange={setMovement} />}

          {/* Nom */}
          <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, marginBottom: 8 }}>Nom</Text>
          <TextInput
            value={name} onChangeText={setName}
            placeholder="Ex : Développé couché..."
            placeholderTextColor={FORGE.text3}
            style={{ borderRadius: 12, padding: 14, backgroundColor: FORGE.bg2,
              borderWidth: 1, borderColor: FORGE.border, fontFamily: Font.medium, fontSize: 16,
              color: FORGE.text1, marginBottom: 16 }}
          />

          {/* Muscle */}
          <DropdownSelect label="Muscle" options={MUSCLES} value={muscle} onChange={m => { setMuscle(m); if (m === 'Cardio') setCategory(m); }} />

          {/* Équipement */}
          <DropdownSelect label="Équipement" options={EQUIPMENTS} value={equipment} images={EQUIPMENT_IMAGES} onChange={setEquipment} />

          {/* Catégorie */}
          <DropdownSelect label="Catégorie" options={CATEGORIES} value={category} onChange={c => { setCategory(c); if (c === 'Cardio') setMuscle(c); }} />

          {/* Temps de repos */}
          <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, marginBottom: 10 }}>
            Temps de repos
          </Text>
          <View style={{ marginBottom: 12 }}><RestInput secs={restTimerSecs} onChange={setRestTimerSecs} fontSize={28} /></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
            {REST_PRESETS.map(secs => {
              const sel = restTimerSecs === secs;
              return (
                <Pressable key={secs} onPress={() => setRestTimerSecs(secs)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12,
                    backgroundColor: sel ? FORGE.accentFill : FORGE.bg4,
                    borderWidth: 1.5, borderColor: sel ? FORGE.accent : FORGE.border2,
                    opacity: pressed ? 0.75 : 1,
                  })}>
                  <Text style={{ fontSize: 14, fontFamily: Font.bold, color: sel ? FORGE.onAccentFill : FORGE.text3 }}>
                    {formatRest(secs)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          </>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
