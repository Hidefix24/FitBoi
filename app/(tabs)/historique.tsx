import { useState } from 'react';
import {
  ScrollView, View, Text, Pressable, TextInput,
  Modal, KeyboardAvoidingView, Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Font, Type } from '@/constants/theme';
import { BackButton } from '@/components/ui/kit';
import { useTheme } from '@/constants/useTheme';
import { MovementField, Preview } from '@/components/Movement';
import { ExerciseResults, MuscleGrid, buildGroups } from '@/components/MuscleGrid';
import { RestInput } from '@/components/RestTimer';
import { EquipmentFilter } from '@/components/EquipmentFilter';
import { ExerciseStats } from '@/components/ExerciseStats';
import { OptionSheet } from '@/components/OptionSheet';
import { PhotoField } from '@/components/PhotoField';
import { discardPhoto, keepPhoto, photoUri } from '@/constants/photo';
import { currentSlug, movementSlug } from '@/constants/movekit';
import { EQUIPMENT_IMAGES } from '@/constants/equipmentImages';
import { EQUIPMENTS, MUSCLE_COLORS, type Exercise } from '@/constants/mockData';
import { useStore, getAllExercises, addCustomExercise, updateExercise, deleteProgram, setExerciseRestTimer } from '@/constants/store';
import { MOCK_PROGRAMS } from '@/constants/mockData';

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

function ExerciseModal({ visible, exercise, onClose }: {
  visible: boolean;
  exercise: Exercise | null; // null = création
  onClose: () => void;
}) {
  const FORGE = useTheme();
  const { restTimers, profile } = useStore();
  const isEdit   = exercise !== null;

  const [name,          setName]          = useState(exercise?.name      ?? '');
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
      const newEx = addCustomExercise({ name: name.trim(), muscle, equipment, category, movement, photo: kept });
      setExerciseRestTimer(newEx.id, restTimerSecs);
    }
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: FORGE.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
          <DropdownSelect label="Muscle" options={MUSCLES} value={muscle} onChange={setMuscle} />

          {/* Équipement */}
          <DropdownSelect label="Équipement" options={EQUIPMENTS} value={equipment} images={EQUIPMENT_IMAGES} onChange={setEquipment} />

          {/* Catégorie */}
          <DropdownSelect label="Catégorie" options={CATEGORIES} value={category} onChange={setCategory} />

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

// ─── Modal menu Créer ─────────────────────────────────────────────────────────
function CreateMenu({ visible, onClose, onCreateExercise }: {
  visible: boolean; onClose: () => void; onCreateExercise: () => void;
}) {
  const FORGE = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={onClose}>
        <View style={{ position: 'absolute', bottom: insets.bottom + 90, left: 16, right: 16,
          backgroundColor: FORGE.bg2, borderRadius: 24,
          borderWidth: 1, borderColor: FORGE.border2, overflow: 'hidden' }}>
          <Text style={{ fontSize: 12, fontFamily: Font.bold, color: FORGE.text3, textAlign: 'center', paddingTop: 18, paddingBottom: 4 }}>
            Que veux-tu créer ?
          </Text>
          {/* Exercice */}
          <Pressable onPress={() => { onClose(); setTimeout(onCreateExercise, 300); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14,
              paddingHorizontal: 20, paddingVertical: 18,
              borderTopWidth: 1, borderTopColor: FORGE.border,
              backgroundColor: pressed ? FORGE.accentDim : 'transparent' })}>
            <View style={{ width: 44, height: 44, borderRadius: 14,
              backgroundColor: FORGE.accentDim, borderWidth: 1, borderColor: 'rgba(172,139,239,0.3)',
              alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="barbell-outline" size={22} color={FORGE.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontFamily: Font.bold, color: FORGE.text1 }}>Exercice</Text>
              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>Ajouter un exercice à la bibliothèque</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={FORGE.text3} />
          </Pressable>
          {/* Programme */}
          <Pressable onPress={() => { onClose(); router.push('/create-program'); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14,
              paddingHorizontal: 20, paddingVertical: 18,
              borderTopWidth: 1, borderTopColor: FORGE.border,
              backgroundColor: pressed ? 'rgba(91,225,255,0.1)' : 'transparent' })}>
            <View style={{ width: 44, height: 44, borderRadius: 14,
              backgroundColor: 'rgba(91,225,255,0.15)', borderWidth: 1, borderColor: 'rgba(91,225,255,0.3)',
              alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="list-outline" size={22} color={FORGE.cyan} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontFamily: Font.bold, color: FORGE.text1 }}>Programme</Text>
              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>Créer un programme d’entraînement</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={FORGE.text3} />
          </Pressable>
          {/* Annuler */}
          <Pressable onPress={onClose}
            style={({ pressed }) => ({ paddingVertical: 18, alignItems: 'center',
              borderTopWidth: 1, borderTopColor: FORGE.border,
              backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : 'transparent' })}>
            <Text style={{ fontSize: 15, fontFamily: Font.semibold, color: FORGE.text2 }}>Annuler</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

// ─── Écran principal ──────────────────────────────────────────────────────────
export default function BibliothequeScreen() {
  const FORGE = useTheme();
  const insets = useSafeAreaInsets();
  const { programs } = useStore();
  const exercises = getAllExercises();

  const [activeTab,    setActiveTab]    = useState<'exercices' | 'programmes'>('exercices');
  const [search,       setSearch]       = useState('');
  const [equipment,    setEquipment]    = useState<string | null>(null);
  const [selectedEx,   setSelectedEx]   = useState<Exercise | null>(null);
  const [showExModal,  setShowExModal]  = useState(false);
  const [showMenu,     setShowMenu]     = useState(false);
  const [isCreating,   setIsCreating]   = useState(false);

  const query = search.trim().toLowerCase();
  const matching = equipment ? exercises.filter(e => e.equipment === equipment) : exercises;
  const groups = buildGroups(matching);

  const flatFiltered = query
    ? matching.filter(e =>
        e.name.toLowerCase().includes(query) || e.muscle.toLowerCase().includes(query))
    : null;

  function openExercise(ex: Exercise) {
    setSelectedEx(ex); setIsCreating(false); setShowExModal(true);
  }
  function openCreate() {
    setSelectedEx(null); setIsCreating(true); setShowExModal(true);
  }

  const allPrograms = programs ?? MOCK_PROGRAMS;

  return (
    <View style={{ flex: 1, backgroundColor: FORGE.bg }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <BackButton onPress={() => router.navigate('/entrainement')} />
          <Text style={{ ...Type.title, flex: 1 }}>
            Bibliothèque
          </Text>
          <Pressable onPress={() => {
            if (activeTab === 'programmes') { router.push('/create-program'); }
            else { setShowMenu(true); }
          }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6,
              paddingHorizontal: 14, minHeight: 48, borderRadius: 12,
              backgroundColor: FORGE.accentDim, borderWidth: 1, borderColor: 'rgba(172,139,239,0.3)',
              opacity: pressed ? 0.75 : 1 })}>
            <Ionicons name="add" size={16} color={FORGE.accent} />
            <Text style={{ fontSize: 13, fontFamily: Font.semibold, color: FORGE.accent }}>Créer</Text>
          </Pressable>
        </View>

        {/* Tab Toggle */}
        <View style={{ flexDirection: 'row', backgroundColor: FORGE.bg2, borderRadius: 12, padding: 4, marginBottom: 14 }}>
          <Pressable onPress={() => setActiveTab('exercices')} accessibilityRole="tab" accessibilityState={{ selected: activeTab === 'exercices' }} style={{ flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8, backgroundColor: activeTab === 'exercices' ? FORGE.accentDim : 'transparent' }}>
            <Text style={{ fontFamily: activeTab === 'exercices' ? Font.bold : Font.medium, fontSize: 14, color: activeTab === 'exercices' ? FORGE.accent : FORGE.text3 }}>Exercices</Text>
          </Pressable>
          <Pressable onPress={() => setActiveTab('programmes')} accessibilityRole="tab" accessibilityState={{ selected: activeTab === 'programmes' }} style={{ flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8, backgroundColor: activeTab === 'programmes' ? FORGE.accentDim : 'transparent' }}>
            <Text style={{ fontFamily: activeTab === 'programmes' ? Font.bold : Font.medium, fontSize: 14, color: activeTab === 'programmes' ? FORGE.accent : FORGE.text3 }}>Programmes</Text>
          </Pressable>
        </View>

        {/* Recherche */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14,
          paddingHorizontal: 14, paddingVertical: 11, backgroundColor: FORGE.bg2,
          borderWidth: 1, borderColor: FORGE.border }}>
          <Ionicons name="search-outline" size={16} color={FORGE.text3} />
          <TextInput value={search} onChangeText={setSearch}
            placeholder={activeTab === 'programmes' ? 'Rechercher un programme…' : 'Rechercher un exercice…'} placeholderTextColor={FORGE.text3}
            style={{ flex: 1, fontFamily: Font.medium, fontSize: 14, color: FORGE.text1 }} />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Effacer la recherche" hitSlop={16}>
              <Ionicons name="close-circle" size={16} color={FORGE.text3} />
            </Pressable>
          )}
        </View>
        {activeTab === 'exercices' && <EquipmentFilter exercises={exercises} value={equipment} onChange={setEquipment} />}
      </View>

      {activeTab === 'exercices' && !flatFiltered ? <MuscleGrid groups={groups} onPress={openExercise} /> : (
      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}>
        {activeTab === 'programmes' ? (
          <View style={{ gap: 10 }}>
            {allPrograms.filter(p => p.name.toLowerCase().includes(query)).map(prog => (
              <Pressable
                key={prog.id}
                onLongPress={() => {
                  Alert.alert('Supprimer', `Supprimer « ${prog.name} » ?`, [
                    { text: 'Annuler', style: 'cancel' },
                    { text: 'Supprimer', style: 'destructive', onPress: () => deleteProgram(prog.id) }
                  ]);
                }}
                style={({ pressed }) => ({
                  borderRadius: 16, backgroundColor: FORGE.bg2, borderWidth: 1,
                  borderColor: FORGE.border, opacity: pressed ? 0.8 : 1, overflow: 'hidden'
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: FORGE.cyanDim }}>
                      <Text style={{ fontSize: 12, fontFamily: Font.bold, color: FORGE.cyan }}>{prog.days.length}j</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontFamily: Font.semibold, color: FORGE.text1 }}>{prog.name}</Text>
                      <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2, marginTop: 1 }}>{prog.description}</Text>
                    </View>
                  </View>
                  <Pressable onPress={() => router.push({ pathname: '/create-program', params: { editId: prog.id } })} accessibilityRole="button" accessibilityLabel={`Modifier ${prog.name}`} hitSlop={16}>
                    <Ionicons name="pencil" size={16} color={FORGE.text3} />
                  </Pressable>
                </View>
              </Pressable>
            ))}
            {allPrograms.length === 0 && (
              <Text style={{ ...Type.body, textAlign: 'center', marginTop: 20 }}>Aucun programme.</Text>
            )}
          </View>
        ) : flatFiltered && (
          <ExerciseResults exercises={flatFiltered} onPress={openExercise} />
        )}
      </ScrollView>
      )}

      {/* Modals */}
      <CreateMenu visible={showMenu} onClose={() => setShowMenu(false)} onCreateExercise={openCreate} />
      {showExModal && <ExerciseModal
        visible
        exercise={isCreating ? null : selectedEx}
        onClose={() => setShowExModal(false)}
      />}
    </View>
  );
}

