import { useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Font } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';
import { useHaptics } from '@/constants/useHaptics';
import { MUSCLE_COLORS, type Workout } from '@/constants/mockData';

const MONTHS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const DAYS_SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

interface Props {
  visible: boolean;
  onClose: () => void;
  workouts: Workout[];
}

export function WorkoutCalendar({ visible, onClose, workouts }: Props) {
  const FORGE = useTheme();
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const dateToMuscles = new Map<string, string[]>();
  workouts.forEach(w => {
    const muscles = w.exercises.map(e => e.muscle);
    const existing = dateToMuscles.get(w.date) || [];
    dateToMuscles.set(w.date, [...new Set([...existing, ...muscles])]);
  });
  const isFuture = year > today.getFullYear() || (year === today.getFullYear() && month > today.getMonth());

  function prevMonth() {
    haptic.light();
    if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (isFuture) return;
    haptic.light();
    if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1);
  }

  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDow).fill(null)];
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthWorkouts = workouts
    .filter(w => { const d = new Date(w.date + 'T12:00:00'); return d.getFullYear() === year && d.getMonth() === month; })
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' }} onPress={onClose}>
        <Pressable onPress={e => e.stopPropagation()} style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          backgroundColor: FORGE.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24,
          paddingBottom: insets.bottom + 24,
        }}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginTop: 12, marginBottom: 16 }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 18 }}>
            <Ionicons name="calendar-outline" size={20} color={FORGE.accent} />
            <Text style={{ flex: 1, fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1, marginLeft: 10 }}>Calendrier</Text>
            <Pressable onPress={() => { haptic.light(); onClose(); }} hitSlop={12} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={16} color={FORGE.text2} />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 }}>
            <Pressable onPress={prevMonth} hitSlop={12} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Ionicons name="chevron-back" size={18} color={FORGE.text2} />
            </Pressable>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontFamily: Font.bold, color: FORGE.text1 }}>{MONTHS_FR[month]} {year}</Text>
            <Pressable onPress={nextMonth} hitSlop={12} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border, alignItems: 'center', justifyContent: 'center', opacity: isFuture || pressed ? 0.35 : 1 })}>
              <Ionicons name="chevron-forward" size={18} color={FORGE.text2} />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginBottom: 8 }}>
            {DAYS_SHORT.map((d, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, }}>{d}</Text>
            ))}
          </View>

          <View style={{ paddingHorizontal: 12, marginBottom: 16 }}>
            {Array.from({ length: cells.length / 7 }, (_, row) => (
              <View key={row} style={{ flexDirection: 'row', marginBottom: 4 }}>
                {cells.slice(row * 7, row * 7 + 7).map((day, col) => {
                  if (!day) return <View key={col} style={{ flex: 1, height: 44 }} />;
                  const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const muscles = dateToMuscles.get(ds) || [];
                  const hasWorkout = muscles.length > 0;
                  const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
                  const isSelected = selectedDate === ds;
                  return (
                    <Pressable key={col} onPress={() => setSelectedDate(isSelected ? null : ds)} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                      <View style={{
                        width: 30, height: 30, borderRadius: 15,
                        backgroundColor: isSelected ? FORGE.accentFill : isToday ? 'rgba(255,255,255,0.05)' : 'transparent',
                        borderWidth: isToday && !isSelected ? 1 : 0, borderColor: FORGE.accent,
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Text style={{ fontSize: 13, fontFamily: hasWorkout || isToday ? Font.bold : Font.regular, color: isSelected ? FORGE.onAccentFill : hasWorkout ? FORGE.text1 : isToday ? FORGE.accent : FORGE.text2 }}>
                          {day}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 3, marginTop: 4, height: 4, justifyContent: 'center', width: '100%' }}>
                        {muscles.slice(0, 4).map(m => (
                          <View key={m} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: MUSCLE_COLORS[m] ?? FORGE.accent }} />
                        ))}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={{ paddingHorizontal: 20 }}>
            <View style={{ backgroundColor: FORGE.bg2, borderRadius: 14, borderWidth: 1, borderColor: FORGE.border, padding: 14, minHeight: 120 }}>
              {selectedDate ? (
                // --- SELECTED DAY ---
                (() => {
                  const dayWorkouts = workouts.filter(w => w.date === selectedDate);
                  if (dayWorkouts.length === 0) {
                    return <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, textAlign: 'center', marginTop: 20 }}>Aucune séance ce jour-là</Text>;
                  }
                  return (
                    <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                      <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text1, marginBottom: 12 }}>
                        Séances du {selectedDate.slice(8)}/{selectedDate.slice(5, 7)}
                      </Text>
                      {dayWorkouts.map(w => (
                        <View key={w.id} style={{ marginBottom: 12 }}>
                          <Text style={{ fontSize: 14, fontFamily: Font.bold, color: FORGE.text1, marginBottom: 4 }}>{w.name}</Text>
                          {w.exercises.map((e, i) => (
                            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: MUSCLE_COLORS[e.muscle] ?? FORGE.accent }} />
                              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>{e.name}</Text>
                              <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3 }}>({e.sets.length} séries)</Text>
                            </View>
                          ))}
                        </View>
                      ))}
                    </ScrollView>
                  );
                })()
              ) : (
                // --- MONTH SUMMARY ---
                monthWorkouts.length > 0 ? (
                  <>
                    <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, marginBottom: 10 }}>
                      {monthWorkouts.length} séance{monthWorkouts.length > 1 ? 's' : ''} ce mois
                    </Text>
                    {monthWorkouts.slice(0, 4).map(w => (
                      <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: FORGE.accent }} />
                        <Text style={{ flex: 1, fontSize: 13, color: FORGE.text1, fontFamily: Font.medium }} numberOfLines={1}>{w.name}</Text>
                        <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3 }}>{w.date.slice(8)}/{w.date.slice(5, 7)}</Text>
                      </View>
                    ))}
                    {monthWorkouts.length > 4 && (
                      <Text style={{ fontSize: 11, color: FORGE.accent, marginTop: 8, fontFamily: Font.semibold }}>+ {monthWorkouts.length - 4} autres</Text>
                    )}
                  </>
                ) : (
                  <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, textAlign: 'center', marginTop: 20 }}>Aucune séance ce mois</Text>
                )
              )}
            </View>

            {/* Legend */}
            {monthWorkouts.length > 0 && (
              <View style={{ marginTop: 16 }}>
                <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, marginBottom: 8, }}>Légende musculaire</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {[...new Set(monthWorkouts.flatMap(w => w.exercises.map(e => e.muscle)))].map(m => (
                    <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: MUSCLE_COLORS[m] ?? FORGE.accent }} />
                      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text2 }}>{m}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
