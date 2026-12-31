import { useState } from 'react';
import { ScrollView, View, Text, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/constants/useTheme';
import { useHaptics } from '@/constants/useHaptics';
import { startWorkout, addExercise, useStore, deleteProgram } from '@/constants/store';
import { MOCK_PROGRAMS, type Program } from '@/constants/mockData';

const QUICK_PROGRAMS = [
  { name: 'Push A',    desc: 'Pectoraux · Épaules · Triceps', icon: 'arrow-up-circle' as const },
  { name: 'Pull A',   desc: 'Dos · Biceps',                   icon: 'arrow-down-circle' as const },
  { name: 'Jambes A', desc: 'Quadriceps · Ischio · Mollets',  icon: 'reload-circle' as const },
];

function startProgramWorkout(dayName: string, program: Program) {
  startWorkout();
  const day = program.days.find(d => d.name === dayName);
  if (day) {
    day.exercises.forEach(ex =>
      addExercise({ id: ex.exerciseId, name: ex.name, muscle: ex.muscle })
    );
  }
  router.push('/workout');
}

export default function EntrainementScreen() {
  const FORGE = useTheme();
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const { programs, active } = useStore();
  const [expandedPrograms, setExpandedPrograms] = useState<Set<string>>(new Set());

  function toggleProgram(id: string) {
    setExpandedPrograms(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleDeleteProgram(prog: Program) {
    Alert.alert(
      `Supprimer « ${prog.name} » ?`,
      'Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => { haptic.warning(); deleteProgram(prog.id); } },
      ]
    );
  }

  // Quick start uses the built-in PPL program
  function handleQuickStart(dayName: string) {
    haptic.heavy();
    const ppl = (programs ?? MOCK_PROGRAMS).find(p => p.id === 'prog1');
    if (ppl) {
      startProgramWorkout(dayName, ppl);
    } else {
      startWorkout();
      router.push('/workout');
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: FORGE.bg }}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Banner séance en cours */}
      {active && (
        <Pressable
          onPress={() => { haptic.heavy(); router.push('/workout'); }}
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 14,
            backgroundColor: FORGE.orange,
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="flame" size={20} color="#FFF" />
            <View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFF' }}>Séance en cours</Text>
              <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
                {active.exercises.length} exercice{active.exercises.length !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFF' }}>Reprendre</Text>
            <Ionicons name="chevron-forward" size={16} color="#FFF" />
          </View>
        </Pressable>
      )}

      {/* Header */}
      <View style={{
        paddingHorizontal: 20,
        paddingTop:        active ? 16 : insets.top + 16,
        paddingBottom:     20,
        backgroundColor:   FORGE.accentDim,
      }}>
        <Text style={{ fontSize: 26, fontWeight: '800', color: FORGE.text1, letterSpacing: -0.5 }}>
          Entraînement
        </Text>
        <Text style={{ fontSize: 14, color: FORGE.text2, marginTop: 2 }}>
          Lance une séance ou choisis un programme
        </Text>
      </View>

      <View style={{ paddingHorizontal: 16, gap: 24, marginTop: 20 }}>

        {/* CTA séance libre */}
        <Pressable
          onPress={() => { haptic.heavy(); startWorkout(); router.push('/workout'); }}
          style={({ pressed }) => ({
            borderRadius:    24,
            padding:         24,
            alignItems:      'center',
            backgroundColor: FORGE.accentFill,
            opacity:         pressed ? 0.9 : 1,
          })}
        >
          <View style={{
            width:           64,
            height:          64,
            borderRadius:    32,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems:      'center',
            justifyContent:  'center',
            marginBottom:    14,
          }}>
            <Ionicons name="flash" size={32} color="#FFFFFF" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 }}>
            Séance libre
          </Text>
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
            Commence sans programme, ajoute tes exercices
          </Text>
        </Pressable>

        {/* Démarrage rapide */}
        <View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: FORGE.text1, marginBottom: 12 }}>
            Démarrage rapide
          </Text>
          <View style={{ gap: 10 }}>
            {QUICK_PROGRAMS.map(prog => (
              <Pressable
                key={prog.name}
                onPress={() => handleQuickStart(prog.name)}
                style={({ pressed }) => ({
                  flexDirection:   'row',
                  alignItems:      'center',
                  gap:             14,
                  borderRadius:    16,
                  padding:         16,
                  backgroundColor: FORGE.bg2,
                  borderWidth:     1,
                  borderColor:     FORGE.border,
                  opacity:         pressed ? 0.8 : 1,
                })}
              >
                <View style={{
                  width:           44,
                  height:          44,
                  borderRadius:    14,
                  backgroundColor: FORGE.accentDim,
                  alignItems:      'center',
                  justifyContent:  'center',
                }}>
                  <Ionicons name={prog.icon} size={22} color={FORGE.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: FORGE.text1 }}>{prog.name}</Text>
                  <Text style={{ fontSize: 12, color: FORGE.text2, marginTop: 2 }}>{prog.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={FORGE.text3} />
              </Pressable>
            ))}
          </View>
        </View>

        {/* Programmes */}
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: FORGE.text1 }}>Mes programmes</Text>
            <Pressable
              onPress={() => { haptic.selection(); router.push('/create-program'); }}
              style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: 4,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name="add" size={16} color={FORGE.accentTint} />
              <Text style={{ fontSize: 13, color: FORGE.accentTint }}>Créer</Text>
            </Pressable>
          </View>

          <View style={{ gap: 10 }}>
            {(programs ?? []).map(prog => {
              const isExpanded = expandedPrograms.has(prog.id);
              return (
                <Pressable
                  key={prog.id}
                  onPress={() => toggleProgram(prog.id)}
                  onLongPress={() => handleDeleteProgram(prog)}
                  delayLongPress={500}
                  style={({ pressed }) => ({
                    borderRadius:    16,
                    backgroundColor: FORGE.bg2,
                    borderWidth:     1,
                    borderColor:     isExpanded ? 'rgba(172,139,239,0.35)' : FORGE.border,
                    overflow:        'hidden',
                    opacity:         pressed ? 0.8 : 1,
                  })}
                >
                  {/* Program header */}
                  <View style={{
                    flexDirection: 'row', alignItems: 'center',
                    justifyContent: 'space-between', padding: 16,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{
                        paddingHorizontal: 10,
                        paddingVertical:   4,
                        borderRadius:      8,
                        backgroundColor:   FORGE.cyanDim,
                      }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: FORGE.cyan }}>
                          {prog.days.length}j
                        </Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: FORGE.text1 }}>{prog.name}</Text>
                        <Text style={{ fontSize: 12, color: FORGE.text2, marginTop: 1 }}>{prog.description}</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                      <Pressable onPress={(e) => { e.stopPropagation(); haptic.selection(); router.push({ pathname: '/create-program', params: { editId: prog.id } }); }} hitSlop={10}>
                        <Ionicons name="pencil" size={16} color={FORGE.text3} />
                      </Pressable>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={FORGE.text3}
                      />
                    </View>
                  </View>

                  {/* Expanded days */}
                  {isExpanded && (
                    <View style={{ borderTopWidth: 1, borderTopColor: FORGE.border }}>
                      {prog.days.map((day, di) => (
                        <View
                          key={di}
                          style={{
                            paddingHorizontal: 16, paddingVertical: 12,
                            borderBottomWidth: di < prog.days.length - 1 ? 1 : 0,
                            borderBottomColor: FORGE.border,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: FORGE.text1 }}>{day.name}</Text>
                            <Pressable
                              onPress={() => { haptic.medium(); startProgramWorkout(day.name, prog); }}
                              style={({ pressed }) => ({
                                flexDirection: 'row', alignItems: 'center', gap: 5,
                                paddingHorizontal: 12, paddingVertical: 6,
                                borderRadius: 10, backgroundColor: FORGE.accentFill,
                                opacity: pressed ? 0.85 : 1,
                              })}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFF' }}>Lancer</Text>
                              <Ionicons name="arrow-forward" size={12} color="#FFF" />
                            </Pressable>
                          </View>
                          <Text style={{ fontSize: 12, color: FORGE.text3 }}>
                            {day.exercises.map(e => e.name).slice(0, 3).join(' · ')}
                            {day.exercises.length > 3 ? ` +${day.exercises.length - 3}` : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </Pressable>
              );
            })}

            {(programs ?? []).length === 0 && (
              <View style={{
                borderRadius: 16, padding: 24, alignItems: 'center',
                backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border,
              }}>
                <Ionicons name="list-outline" size={32} color={FORGE.text3} />
                <Text style={{ fontSize: 14, color: FORGE.text3, marginTop: 10, textAlign: 'center' }}>
                  Aucun programme.{'\n'}Appuie sur « Créer » pour commencer.
                </Text>
              </View>
            )}
          </View>
        </View>

      </View>
    </ScrollView>
  );
}
