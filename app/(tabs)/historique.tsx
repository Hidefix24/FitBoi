import { useState } from 'react';
import { ScrollView, View, Text, Pressable, TextInput, Modal, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Font, Type } from '@/constants/theme';
import { BackButton } from '@/components/ui/kit';
import { useTheme } from '@/constants/useTheme';
import { ExerciseResults, MuscleGrid, buildGroups } from '@/components/MuscleGrid';
import { EquipmentFilter } from '@/components/EquipmentFilter';
import { ExerciseModal } from '@/components/ExerciseModal';
import { type Exercise } from '@/constants/mockData';
import { useStore, getAllExercises, deleteProgram } from '@/constants/store';
import { MOCK_PROGRAMS } from '@/constants/mockData';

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
        exercise={isCreating ? null : selectedEx}
        onClose={() => setShowExModal(false)}
      />}
    </View>
  );
}

