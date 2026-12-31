import { useState } from 'react';
import { ScrollView, View, Text, Pressable, Modal, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Font, Type } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';
import { useHaptics } from '@/constants/useHaptics';
import { MUSCLE_COLORS, Workout } from '@/constants/mockData';
import { formatVolume } from '@/constants/gamification';
import { BackButton } from '@/components/ui/kit';
import { useStore, updateWorkoutSet, deleteWorkoutSet, updateWorkoutMeta, deleteWorkout } from '@/constants/store';


const MONTHS_FR = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
const DAYS_FR   = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  return `${DAYS_FR[d.getDay()]} ${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
}

function WorkoutCard({ workout, onView, onOptions }: {
  workout: Workout;
  onView: (w: Workout) => void;
  onOptions: (workout: Workout) => void;
}) {
  const FORGE = useTheme();

  const totalVolume = workout.exercises.reduce(
    (sum, e) => sum + e.sets.reduce((ss, s) => ss + s.weight * s.reps, 0), 0,
  );
  const hasPR   = workout.exercises.some(e => e.sets.some(s => s.isNewPR));

  return (
    <View style={{
      borderRadius:    16,
      overflow:        'hidden',
      backgroundColor: FORGE.bg2,
      borderWidth:     1,
      borderColor:     FORGE.border,
    }}>
      <Pressable
        onPress={() => onView(workout)}
        style={({ pressed }) => ({ padding: 16, opacity: pressed ? 0.85 : 1 })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
              <Text style={{ fontSize: 15, fontFamily: Font.bold, color: FORGE.text1 }}>{workout.name}</Text>
              {hasPR && (
                <View style={{
                  flexDirection:   'row',
                  alignItems:      'center',
                  gap:             3,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius:    8,
                  backgroundColor: FORGE.amberDim,
                }}>
                  <Ionicons name="trophy" size={10} color={FORGE.amber} />
                  <Text style={{ fontSize: 11, color: FORGE.amber, fontFamily: Font.bold }}>PR</Text>
                </View>
              )}
            </View>

            <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 10 }}>
              {formatDate(workout.date)}
            </Text>

            <View style={{ flexDirection: 'row', gap: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Ionicons name="time-outline" size={13} color={FORGE.text3} />
                <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>{workout.duration} min</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Ionicons name="flame-outline" size={13} color={FORGE.text3} />
                <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>
                  {formatVolume(totalVolume)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <MaterialCommunityIcons name="dumbbell" size={13} color={FORGE.text3} />
                <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>{workout.exercises.length} ex.</Text>
              </View>
            </View>
          </View>

            <Pressable
              onPress={e => { e.stopPropagation?.(); onOptions(workout); }}
              accessibilityRole="button" accessibilityLabel={`Options de ${workout.name}`}
              hitSlop={12}
              style={{ padding: 4 }}
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={FORGE.text3} />
            </Pressable>

        </View>
      </Pressable>
    </View>
  );
}

export default function HistoriqueScreen() {
  const FORGE = useTheme();
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const { workouts } = useStore();
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [editSet, setEditSet] = useState<{ workoutId: string, exIdx: number, setIdx: number, weight: string, reps: string } | null>(null);
  const [editWorkout, setEditWorkout] = useState<{ id: string; name: string; date: string } | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [viewWorkoutId, setViewWorkoutId] = useState<string | null>(null);
  const viewWorkout = viewWorkoutId ? workouts.find(w => w.id === viewWorkoutId) ?? null : null;
  const setViewWorkout = (w: Workout | null) => setViewWorkoutId(w ? w.id : null);
  const [optionsWorkout, setOptionsWorkout] = useState<Workout | null>(null);
  const [optionsStep, setOptionsStep] = useState<'actions' | 'confirm'>('actions');

  function openOptions(w: Workout) {
    haptic.selection();
    setOptionsWorkout(w);
    setOptionsStep('actions');
  }

  const grouped: Record<string, Workout[]> = {};
  workouts.forEach(w => {
    const d   = new Date(w.date + 'T12:00:00');
    const key = `${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(w);
  });
  const months = Object.keys(grouped);

  const totalVolume = workouts.reduce(
    (sum, w) => sum + w.exercises.reduce((es, e) => es + e.sets.reduce((ss, s) => ss + s.weight * s.reps, 0), 0), 0,
  );
  const avgDuration = workouts.length
    ? Math.round(workouts.reduce((s, w) => s + w.duration, 0) / workouts.length)
    : 0;

  const visibleMonths = selectedMonth ? [selectedMonth] : months;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: FORGE.bg }}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 16 }}>
        <BackButton onPress={() => { haptic.selection(); router.navigate('/'); }} />
        <View style={{ flex: 1 }}>
          <Text style={Type.title}>Historique</Text>
          <Text style={Type.body}>Toutes tes séances enregistrées</Text>
        </View>
      </View>

      {/* Stats bar */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <View style={{
          flexDirection:   'row',
          borderRadius:    16,
          padding:         16,
          backgroundColor: FORGE.accentDim,
          borderWidth:     1,
          borderColor:     'rgba(172,139,239,0.2)',
        }}>
          {([
            { label: 'Séances',      value: String(workouts.length) },
            { label: 'Volume total', value: workouts.length ? formatVolume(totalVolume) : '—' },
            { label: 'Durée moy.',   value: avgDuration ? `${avgDuration} min` : '—' },
          ] as const).map(({ label, value }, i) => (
            <View
              key={label}
              style={{
                flex:            1,
                alignItems:      'center',
                borderLeftWidth: i > 0 ? 1 : 0,
                borderLeftColor: 'rgba(255,255,255,0.08)',
              }}
            >
              <Text style={{ fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1 }}>{value}</Text>
              <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 2 }}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {workouts.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 60 }}>
          <MaterialCommunityIcons name="dumbbell" size={44} color={FORGE.text3} />
          <Text style={{ fontSize: 16, fontFamily: Font.semibold, color: FORGE.text3, marginTop: 16 }}>
            Aucune séance enregistrée
          </Text>
          <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 }}>
            Lance une séance depuis l’onglet Séances.
          </Text>
        </View>
      ) : (
        <>
          {/* Filtre mois */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 4 }}
            style={{ marginBottom: 16 }}
          >
            {(['Tout', ...months] as const).map((m, idx) => {
              const isActive = idx === 0 ? !selectedMonth : selectedMonth === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setSelectedMonth(idx === 0 ? null : (m === selectedMonth ? null : m as string))}
                  style={{
                    paddingHorizontal: 14,
                    minHeight:         48,
                    justifyContent:    'center',
                    borderRadius:      12,
                    backgroundColor:   isActive ? FORGE.accentDim : 'rgba(255,255,255,0.05)',
                    borderWidth:       1,
                    borderColor:       isActive ? 'rgba(172,139,239,0.4)' : 'transparent',
                  }}
                >
                  <Text style={{
                    fontSize:   12,
                    fontFamily: isActive ? Font.semibold : Font.medium,
                    color:      isActive ? FORGE.accent : FORGE.text3,
                  }}>
                    {m}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Liste groupée */}
          <View style={{ paddingHorizontal: 16, gap: 24 }}>
            {visibleMonths.map(month => (
              <View key={month}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <Text style={{
                    ...Type.label,
                  }}>
                    {month}
                  </Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: FORGE.border }} />
                  <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3 }}>
                    {grouped[month]?.length} séance{(grouped[month]?.length ?? 0) > 1 ? 's' : ''}
                  </Text>
                </View>

                <View style={{ gap: 10 }}>
                  {(grouped[month] ?? []).map(w => (
                    <WorkoutCard
                      key={w.id}
                      workout={w}
                      onView={setViewWorkout}
                      onOptions={openOptions}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {/* ── Options Sheet ── */}
      <Modal visible={!!optionsWorkout} animationType="slide" transparent onRequestClose={() => setOptionsWorkout(null)}>
        <Pressable style={{ flex: 1 }} onPress={() => setOptionsWorkout(null)}>
          <View style={{ flex: 1, justifyContent: 'flex-end' }}>
            <Pressable>
              <View style={{
                backgroundColor: FORGE.bg2, borderTopLeftRadius: 28, borderTopRightRadius: 28,
                paddingTop: 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 16,
                borderTopWidth: 1, borderTopColor: FORGE.border,
              }}>
                <View style={{ alignItems: 'center', marginBottom: 16 }}>
                  <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: FORGE.border2 }} />
                </View>
                {optionsStep === 'actions' ? (
                  <>
                    <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, marginBottom: 16, paddingHorizontal: 4 }} numberOfLines={1}>
                      {optionsWorkout?.name}
                    </Text>
                    <Pressable
                      onPress={() => { haptic.light(); setOptionsWorkout(null); setEditWorkout(optionsWorkout ? { id: optionsWorkout.id, name: optionsWorkout.name, date: optionsWorkout.date } : null); }}
                      style={({ pressed }) => ({
                        flexDirection: 'row', alignItems: 'center', gap: 14,
                        padding: 16, borderRadius: 14, marginBottom: 8,
                        backgroundColor: pressed ? 'rgba(255,255,255,0.06)' : FORGE.bg3,
                      })}
                    >
                      <Ionicons name="pencil-outline" size={20} color={FORGE.text1} />
                      <Text style={{ fontSize: 16, fontFamily: Font.medium, color: FORGE.text1 }}>Modifier la séance</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setOptionsStep('confirm')}
                      style={({ pressed }) => ({
                        flexDirection: 'row', alignItems: 'center', gap: 14,
                        padding: 16, borderRadius: 14, marginBottom: 8,
                        backgroundColor: pressed ? 'rgba(255,92,108,0.12)' : 'rgba(255,92,108,0.08)',
                      })}
                    >
                      <Ionicons name="trash-outline" size={20} color={FORGE.danger} />
                      <Text style={{ fontSize: 16, fontFamily: Font.medium, color: FORGE.danger }}>Supprimer la séance</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setOptionsWorkout(null)}
                      style={({ pressed }) => ({
                        padding: 16, borderRadius: 14, alignItems: 'center',
                        backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : 'transparent',
                      })}
                    >
                      <Text style={{ fontSize: 16, fontFamily: Font.semibold, color: FORGE.text3 }}>Annuler</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Text style={{ fontSize: 16, fontFamily: Font.bold, color: FORGE.text1, marginBottom: 6, paddingHorizontal: 4 }}>
                      Supprimer cette séance ?
                    </Text>
                    <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, marginBottom: 20, paddingHorizontal: 4 }}>
                      Cette action est irréversible.
                    </Text>
                    <Pressable
                      onPress={() => { haptic.warning(); deleteWorkout(optionsWorkout!.id); setOptionsWorkout(null); }}
                      style={({ pressed }) => ({
                        padding: 16, borderRadius: 14, alignItems: 'center', marginBottom: 8,
                        backgroundColor: FORGE.danger, opacity: pressed ? 0.85 : 1,
                      })}
                    >
                      <Text style={{ fontSize: 16, fontFamily: Font.bold, color: FORGE.onAccent }}>Supprimer définitivement</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setOptionsStep('actions')}
                      style={({ pressed }) => ({
                        padding: 16, borderRadius: 14, alignItems: 'center',
                        backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : FORGE.bg3,
                      })}
                    >
                      <Text style={{ fontSize: 16, fontFamily: Font.semibold, color: FORGE.text2 }}>Retour</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* ── Edit Workout Modal ── */}
      <Modal
        visible={!!editWorkout}
        animationType="fade"
        transparent
        onRequestClose={() => { setEditWorkout(null); setShowDatePicker(false); }}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }}>
            <View style={{
              backgroundColor: FORGE.bg2, borderTopLeftRadius: 28, borderTopRightRadius: 28,
              padding: 24, paddingBottom: insets.bottom + 24,
              borderTopWidth: 1, borderTopColor: FORGE.border,
            }}>
              <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: FORGE.border2 }} />
              </View>
              <Text style={{ fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1, marginBottom: 20 }}>
                Modifier la séance
              </Text>

              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 6 }}>Nom</Text>
              <TextInput
                value={editWorkout?.name}
                onChangeText={v => setEditWorkout(prev => prev ? { ...prev, name: v } : null)}
                style={{
                  backgroundColor: FORGE.bg, borderRadius: 12, padding: 14,
                  color: FORGE.text1, fontSize: 15, borderWidth: 1, borderColor: FORGE.border2,
                  marginBottom: 14, fontFamily: Font.medium,
                }}
              />

              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 6 }}>Date</Text>
              <Pressable
                onPress={() => { if (Platform.OS === 'android') setShowDatePicker(true); }}
                style={({ pressed }) => ({
                  backgroundColor: FORGE.bg, borderRadius: 12, padding: 14,
                  borderWidth: 1, borderColor: FORGE.border2,
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  marginBottom: Platform.OS === 'ios' ? 0 : 20,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text style={{ color: FORGE.text1, fontSize: 15, fontFamily: Font.medium }}>
                  {editWorkout ? formatDate(editWorkout.date) : ''}
                </Text>
                <Ionicons name="calendar-outline" size={18} color={FORGE.text3} />
              </Pressable>
              {(showDatePicker || Platform.OS === 'ios') && editWorkout && (
                <DateTimePicker
                  value={new Date(editWorkout.date + 'T12:00:00')}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  maximumDate={new Date()}
                  themeVariant="dark"
                  style={{ marginBottom: 12 }}
                  onChange={(_: DateTimePickerEvent, selected?: Date) => {
                    if (Platform.OS === 'android') setShowDatePicker(false);
                    if (selected) {
                      const d = selected;
                      const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
                      setEditWorkout(prev => prev ? { ...prev, date: ds } : null);
                    }
                  }}
                />
              )}
              {Platform.OS === 'ios' && <View style={{ marginBottom: 20 }} />}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => { setEditWorkout(null); setShowDatePicker(false); }}
                  style={({ pressed }) => ({
                    flex: 1, padding: 15, borderRadius: 14, alignItems: 'center',
                    borderWidth: 1, borderColor: FORGE.border2, opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Text style={{ fontSize: 15, fontFamily: Font.semibold, color: FORGE.text2 }}>Annuler</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (editWorkout) {
                      updateWorkoutMeta(editWorkout.id, { name: editWorkout.name.trim() || 'Séance', date: editWorkout.date });
                      setEditWorkout(null);
                    }
                  }}
                  style={({ pressed }) => ({
                    flex: 1, padding: 15, borderRadius: 14, alignItems: 'center',
                    backgroundColor: FORGE.accentFill, opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text style={{ fontSize: 15, fontFamily: Font.bold, color: FORGE.onAccentFill }}>Enregistrer</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── View Workout Modal ── */}
      <Modal visible={!!viewWorkout} animationType="slide" transparent onRequestClose={() => setViewWorkout(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' }}>
          <Pressable style={{ flex: 1 }} onPress={() => setViewWorkout(null)} />
          <View style={{ backgroundColor: FORGE.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '85%', paddingBottom: insets.bottom }}>
            <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginBottom: 16 }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ fontSize: 20, fontFamily: Font.extrabold, color: FORGE.text1 }}>{viewWorkout?.name}</Text>
                    {viewWorkout?.exercises.some(e => e.sets.some(s => s.isNewPR)) && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: FORGE.amberDim, borderWidth: 1, borderColor: 'rgba(255,197,61,0.3)' }}>
                        <Ionicons name="trophy" size={11} color={FORGE.amber} />
                        <Text style={{ fontSize: 11, color: FORGE.amber, fontFamily: Font.extrabold }}>PR</Text>
                      </View>
                    )}
                  </View>
                  <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 3 }}>{viewWorkout && formatDate(viewWorkout.date)}</Text>
                  {viewWorkout && (
                    <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="time-outline" size={12} color={FORGE.text3} />
                        <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>{viewWorkout.duration} min</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="flame-outline" size={12} color={FORGE.text3} />
                        <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>
                          {(() => { const v = viewWorkout.exercises.reduce((s,e) => s+e.sets.reduce((a,st)=>a+st.weight*st.reps,0),0); return formatVolume(v); })()}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <MaterialCommunityIcons name="dumbbell" size={12} color={FORGE.text3} />
                        <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>{viewWorkout.exercises.length} ex.</Text>
                      </View>
                    </View>
                  )}
                </View>
                <Pressable onPress={() => setViewWorkout(null)} hitSlop={12} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: FORGE.bg2, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={16} color={FORGE.text2} />
                </Pressable>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, paddingTop: 10 }}>
              {viewWorkout?.exercises.map((exercise, i) => (
                <View key={i} style={{ paddingVertical: 14, borderBottomWidth: i < viewWorkout.exercises.length - 1 ? 1 : 0, borderBottomColor: FORGE.border }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: MUSCLE_COLORS[exercise.muscle] ?? FORGE.accent }} />
                    <Text style={{ fontSize: 16, fontFamily: Font.bold, color: FORGE.text1 }}>{exercise.name}</Text>
                  </View>
                  <View style={{ gap: 6, paddingLeft: 16 }}>
                    {exercise.sets.map((set, si) => (
                      <View key={si} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: FORGE.bg2, borderRadius: 10 }}>
                        <Text style={{ fontSize: 12, color: FORGE.text3, width: 20, fontFamily: Font.semibold }}>{si + 1}</Text>
                        <Text style={{ fontSize: 15, fontFamily: Font.bold, color: FORGE.text1, minWidth: 60 }}>{set.weight > 0 ? `${set.weight} kg` : 'PC'}</Text>
                        <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3 }}>×</Text>
                        <Text style={{ fontSize: 15, fontFamily: Font.bold, color: FORGE.text1 }}>{set.reps} reps</Text>
                        {set.isNewPR && (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: FORGE.amberDim }}>
                            <Ionicons name="trophy" size={11} color={FORGE.amber} />
                            <Text style={{ fontSize: 11, color: FORGE.amber, fontFamily: Font.extrabold }}>PR</Text>
                          </View>
                        )}
                        <Pressable
                          onPress={() => { setEditSet({ workoutId: viewWorkout.id, exIdx: i, setIdx: si, weight: String(set.weight), reps: String(set.reps) }); }}
                          style={({ pressed }) => ({ marginLeft: set.isNewPR ? 6 : 'auto', width: 32, height: 32, borderRadius: 8, backgroundColor: FORGE.bg3, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
                        >
                          <Ionicons name="pencil" size={13} color={FORGE.text3} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Edit Set Modal ── */}
      <Modal
        visible={!!editSet}
        animationType="fade"
        transparent
        onRequestClose={() => setEditSet(null)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 }}>
            <View style={{ backgroundColor: FORGE.bg2, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: FORGE.border }}>
              <Text style={{ fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1, marginBottom: 16 }}>
                Modifier la série (Historique)
              </Text>
              
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 6 }}>Poids (kg)</Text>
                  <TextInput
                    value={editSet?.weight}
                    onChangeText={v => setEditSet(prev => prev ? { ...prev, weight: v } : null)}
                    keyboardType="decimal-pad"
                    style={{ backgroundColor: FORGE.bg, borderRadius: 10, padding: 12, color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, fontFamily: Font.medium, fontSize: 16 }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 6 }}>Répétitions</Text>
                  <TextInput
                    value={editSet?.reps}
                    onChangeText={v => setEditSet(prev => prev ? { ...prev, reps: v } : null)}
                    keyboardType="number-pad"
                    style={{ backgroundColor: FORGE.bg, borderRadius: 10, padding: 12, color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, fontFamily: Font.medium, fontSize: 16 }}
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => {
                    if (editSet) {
                      deleteWorkoutSet(editSet.workoutId, editSet.exIdx, editSet.setIdx);
                      setEditSet(null);
                    }
                  }}
                  style={{ padding: 14, borderRadius: 12, backgroundColor: 'rgba(255,92,108,0.1)', flex: 1, alignItems: 'center' }}
                >
                  <Text style={{ color: FORGE.danger, fontFamily: Font.bold }}>Supprimer</Text>
                </Pressable>
                
                <Pressable
                  onPress={() => {
                    if (editSet) {
                      const w = parseFloat(editSet.weight.replace(',', '.')) || 0;
                      const r = parseInt(editSet.reps, 10) || 0;
                      if (r > 0) {
                        updateWorkoutSet(editSet.workoutId, editSet.exIdx, editSet.setIdx, { weight: w, reps: r });
                      }
                      setEditSet(null);
                    }
                  }}
                  style={{ padding: 14, borderRadius: 12, backgroundColor: FORGE.accentFill, flex: 1, alignItems: 'center' }}
                >
                  <Text style={{ color: FORGE.onAccentFill, fontFamily: Font.bold }}>Enregistrer</Text>
                </Pressable>
              </View>
              
              <Pressable
                onPress={() => setEditSet(null)}
                style={{ marginTop: 12, padding: 12, alignItems: 'center' }}
              >
                <Text style={{ color: FORGE.text3, fontFamily: Font.semibold }}>Annuler</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </ScrollView>
  );
}
