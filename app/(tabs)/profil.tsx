import { useReducedMotion } from 'react-native-reanimated';
import { useState } from 'react';
import {
  ScrollView, View, Text, Pressable, TextInput, Modal, Alert, Switch,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { pickPhoto } from '@/constants/photo';
import { FORGE, Font, Type } from '@/constants/theme';
import {
  useStore, updateProfile, addBodyMetric, deleteBodyMetric,
} from '@/constants/store';
import { useHaptics } from '@/constants/useHaptics';
import { AvatarEditor } from '@/components/AvatarEditor';
import { ShortcutIcon } from '@/components/ShortcutIcon';
import { Tap } from '@/components/ui/motion';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { BodyMap } from '@/components/BodyMap';
import { WorkoutCalendar } from '@/components/WorkoutCalendar';
import { weekActivity, computePlayer, toDateKey, shortDate, formatKg, BADGES } from '@/constants/gamification';
import { ProgressBar, RankBadge } from '@/components/ui/kit';

const card = { marginHorizontal: 16, marginBottom: 14, padding: 16, borderRadius: 16, backgroundColor: FORGE.bg2 };

function SectionTitle({ icon, children, right }: { icon: keyof typeof Ionicons.glyphMap; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
      <Ionicons name={icon} size={20} color={FORGE.accent} />
      <Text style={{ ...Type.headline, flex: 1 }}>{children}</Text>
      {right}
    </View>
  );
}

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const haptic = useHaptics();
  const { workouts, profile, bodyMetrics } = useStore();
  const player = computePlayer(workouts, profile);

  const [editName, setEditName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [weightInput, setWeightInput] = useState('');

  const today = toDateKey(new Date());

  const lastMetrics = bodyMetrics.slice(0, 6);
  const latestWeight = lastMetrics[0]?.weight ?? profile.bodyWeight;
  const prevWeight = lastMetrics[1]?.weight;
  const delta = latestWeight && prevWeight ? latestWeight - prevWeight : 0;
  const weights = lastMetrics.map(m => m.weight ?? 0);
  const minWeight = Math.min(...weights);
  const weightRange = Math.max(...weights) - minWeight || 1;

  const [calendar, setCalendar] = useState(false);
  const [avatarEditor, setAvatarEditor] = useState(false);
  const lastWeek = new Date();
  lastWeek.setDate(lastWeek.getDate() - 7);
  const weeks = [weekActivity(workouts, lastWeek), weekActivity(workouts)];
  const shortcuts = [
    ['rangs', FORGE.accent, 'Rangs', () => router.push('/rang')],
    ['records', FORGE.amber, 'Records', () => router.push('/prs')],
    ['agenda', FORGE.pink, 'Agenda', () => setCalendar(true)],
    ['historique', FORGE.cyan, 'Historique', () => router.push('/seance')],
    ['photo', FORGE.cyan, 'Photo', changePhoto],
    ['routines', FORGE.amber, 'Routines', () => router.push('/entrainement')],
    ['exercices', FORGE.accent, 'Exercices', () => router.push('/historique')],
    ['personnage', FORGE.pink, 'Personnage', () => setAvatarEditor(true)],
  ] as const;

  async function changePhoto() {
    const uri = await pickPhoto();
    if (uri) updateProfile({ photoUri: uri });
  }

  function saveWeight() {
    const w = parseFloat(weightInput.replace(',', '.'));
    if (!w || w < 20 || w > 400) return;
    haptic.success();
    addBodyMetric({ date: today, weight: w });
    setWeightInput('');
  }

  const inputStyle = {
    backgroundColor: FORGE.bg, borderRadius: 12, padding: 12, fontSize: 14, minWidth: 0, minHeight: 48,
    color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, fontFamily: Font.medium,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: FORGE.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110, paddingTop: insets.top + 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Pressable onPress={() => { haptic.selection(); setNameInput(profile.name); setEditName(true); }}
            accessibilityRole="button" accessibilityLabel={`Modifier le nom, ${profile.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: Font.extrabold, fontSize: 24, color: FORGE.text1, letterSpacing: -0.6 }}>{profile.name}</Text>
            <Ionicons name="pencil" size={16} color={FORGE.text3} />
          </Pressable>
          <Pressable onPress={() => { haptic.selection(); router.push('/settings'); }} hitSlop={12} accessibilityRole="button" accessibilityLabel="Réglages">
            <Ionicons name="settings-outline" size={26} color={FORGE.text2} />
          </Pressable>
        </View>

        <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Changer la photo de profil"
          style={{ alignSelf: 'center', marginBottom: 24 }}>
          {profile.photoUri ? (
            <Image source={{ uri: profile.photoUri }} style={{ width: 156, height: 156, borderRadius: 78 }} contentFit="cover" />
          ) : <ProfileAvatar alive size={156} />}
        </Pressable>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginBottom: 28 }}>
          {shortcuts.map(([icon, color, label, action]) => (
            <Tap key={label} depth={0.9} accessibilityRole="button" accessibilityLabel={label} onPress={() => { haptic.selection(); action(); }}
              style={{ width: '25%', alignItems: 'center', gap: 8, minHeight: 52 }}>
              {icon === 'personnage' ? <ProfileAvatar size={42} /> : <ShortcutIcon name={icon} color={color} />}
              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text1 }} adjustsFontSizeToFit numberOfLines={1}>{label}</Text>
            </Tap>
          ))}
        </View>

        <View style={card}>
          <SectionTitle icon="calendar" right={
            <Pressable accessibilityRole="button" onPress={() => setCalendar(true)} hitSlop={15}>
              <Text style={{ fontFamily: Font.medium, fontSize: 14, color: FORGE.accent }}>Voir tout ›</Text>
            </Pressable>
          }>Souvenirs</SectionTitle>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'].map(day => (
              <Text key={day} style={{ flex: 1, textAlign: 'center', fontFamily: Font.medium, color: FORGE.text3 }}>{day}</Text>
            ))}
          </View>
          {weeks.map((week, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 5, marginTop: 10 }}>
              {week.map(day => (
                <View key={day.key} accessibilityLabel={day.done ? `${day.key}, séance réalisée` : day.key} accessible style={{
                  flex: 1, minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: day.done ? FORGE.limeDim : FORGE.bg3, borderWidth: 1,
                  borderColor: day.key === today ? FORGE.accent : 'transparent',
                }}>
                  {day.done && <Ionicons name="barbell" size={20} color={FORGE.accent} />}
                  <Text style={{ fontFamily: Font.semibold, color: day.key === today ? FORGE.accent : day.done ? FORGE.text1 : FORGE.text2, fontVariant: ['tabular-nums'] }}>{Number(day.key.slice(-2))}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <View style={card}>
          <SectionTitle icon="body" right={
            <Pressable accessibilityRole="button" onPress={() => router.push('/rang')} hitSlop={15}>
              <Text style={{ fontFamily: Font.medium, fontSize: 14, color: FORGE.accent }}>Voir plus ›</Text>
            </Pressable>
          }>Performance</SectionTitle>
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            <BodyMap muscleRanks={player.muscleRanks} side="front" size={116} />
            <BodyMap muscleRanks={player.muscleRanks} side="back" size={116} />
          </View>
        </View>

        <View style={card}>
          <SectionTitle icon="diamond">Niveau {player.level.level}</SectionTitle>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <RankBadge unplaced={!player.liftoff.placed} points={player.liftoff.points} size={56} showLabel={false} />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={{ fontFamily: Font.semibold, fontSize: 15, color: FORGE.text1 }}>{player.level.title} · {player.totalXP.toLocaleString('fr-FR')} XP</Text>
              <ProgressBar value={player.level.progress} color={FORGE.accent} height={14} />
              <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text2 }}>
                {player.liftoff.placed ? player.liftoff.display.label : 'Placement'} · <Ionicons name="flame" color={FORGE.orange} size={14} /> {player.streak.current} j · <Ionicons name="medal" color={FORGE.amber} size={14} /> {player.badges.length}/{BADGES.length}
              </Text>
            </View>
          </View>
        </View>

        {/* Body weight */}
        <View style={card}>
          <SectionTitle icon="scale" right={<Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>{latestWeight ? formatKg(latestWeight) : 'Aucune pesée'}</Text>}>
            Poids de corps
          </SectionTitle>
          {lastMetrics.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: 10 }}>
              {[...lastMetrics].reverse().map((m, i) => (
                <View key={m.id} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                  <Text numberOfLines={1} style={{ ...Type.micro, marginBottom: 4, fontVariant: ['tabular-nums'] }}>{String(m.weight ?? '').replace('.', ',')}</Text>
                  <View style={{ width: '100%', height: 12 + (((m.weight ?? 0) - minWeight) / weightRange) * 28, borderRadius: 4, backgroundColor: i === lastMetrics.length - 1 ? FORGE.accent : 'rgba(172,139,239,0.25)' }} />
                </View>
              ))}
            </View>
          )}
          {lastMetrics.length === 0 && (
            <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 10 }}>Ajoute ton premier poids pour suivre ton évolution.</Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput
              value={weightInput} onChangeText={setWeightInput} placeholder="Poids (kg)" placeholderTextColor={FORGE.text3}
              keyboardType="decimal-pad" onSubmitEditing={saveWeight} style={{ ...inputStyle, flex: 1 }}
            />
            <Pressable onPress={saveWeight} accessibilityRole="button" accessibilityLabel="Ajouter le poids" style={({ pressed }) => ({ backgroundColor: FORGE.accentFill, borderRadius: 12, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Ionicons name="add" size={20} color={FORGE.onAccentFill} />
            </Pressable>
          </View>
          {delta !== 0 && (
            <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: delta < 0 ? FORGE.success : FORGE.orange, marginTop: 7 }}>
              {delta > 0 ? '+' : ''}{delta.toFixed(1).replace('.', ',')} kg depuis la dernière pesée
            </Text>
          )}
          {lastMetrics.length > 0 && (
            <Pressable onPress={() => { const m = lastMetrics[0]; Alert.alert('Supprimer cette pesée ?', `${formatKg(m.weight ?? 0)} · ${shortDate(m.date)}`, [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => deleteBodyMetric(m.id) }]); }} accessibilityRole="button" hitSlop={14} style={{ marginTop: 6 }}>
              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>{shortDate(lastMetrics[0].date)} · touche pour supprimer</Text>
            </Pressable>
          )}
        </View>

        {/* Settings */}
        <View style={card}>
          <SectionTitle icon="settings">Réglages rapides</SectionTitle>
          <View style={{ borderTopWidth: 1, borderTopColor: FORGE.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
              <Ionicons name="calendar-outline" size={16} color={FORGE.accentTint} />
              <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 13, color: FORGE.text1 }}>Séances par semaine</Text>
              <Pressable onPress={() => updateProfile({ weeklyGoal: Math.max(1, (profile.weeklyGoal ?? 3) - 1) })} accessibilityRole="button" accessibilityLabel="Une séance de moins" hitSlop={12}><Ionicons name="remove-circle-outline" size={24} color={FORGE.text3} /></Pressable>
              <Text style={{ fontFamily: Font.black, fontSize: 16, color: FORGE.accent, minWidth: 16, textAlign: 'center' }}>{profile.weeklyGoal ?? 3}</Text>
              <Pressable onPress={() => updateProfile({ weeklyGoal: Math.min(7, (profile.weeklyGoal ?? 3) + 1) })} accessibilityRole="button" accessibilityLabel="Une séance de plus" hitSlop={12}><Ionicons name="add-circle-outline" size={24} color={FORGE.accent} /></Pressable>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
              <Ionicons name="body-outline" size={16} color={FORGE.pink} />
              <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 13, color: FORGE.text1 }}>Silhouettes</Text>
              {(['H', 'F'] as const).map(s => (
                <Pressable key={s} onPress={() => updateProfile({ sex: s })} accessibilityRole="button" accessibilityState={{ selected: profile.sex === s }} hitSlop={6} style={{ paddingHorizontal: 8, paddingVertical: 10, borderRadius: 8, backgroundColor: profile.sex === s ? FORGE.accentFill : 'rgba(255,255,255,0.05)' }}>
                  <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: profile.sex === s ? FORGE.onAccentFill : FORGE.text3 }}>{s === 'H' ? 'Homme' : 'Femme'}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
              <Ionicons name="phone-portrait-outline" size={16} color={FORGE.cyan} />
              <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 13, color: FORGE.text1 }}>Vibrations</Text>
              <Switch
                value={profile.hapticsEnabled !== false}
                onValueChange={v => updateProfile({ hapticsEnabled: v })}
                trackColor={{ false: FORGE.border2, true: `${FORGE.accent}80` }}
                thumbColor={profile.hapticsEnabled !== false ? FORGE.accent : FORGE.text3}
              />
            </View>
            <Pressable onPress={() => router.push('/settings')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, opacity: pressed ? 0.7 : 1 })}>
              <Ionicons name="cloud-download-outline" size={16} color={FORGE.accentTint} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text1 }}>Données & import</Text>
                <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>Importer FitNotes, réglages avancés</Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={FORGE.text3} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <WorkoutCalendar visible={calendar} onClose={() => setCalendar(false)} workouts={workouts} />
      {avatarEditor && <AvatarEditor onClose={() => setAvatarEditor(false)} />}

      {/* Edit name */}
      <Modal visible={editName} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setEditName(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: FORGE.bg2, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: FORGE.border }}>
            <Text style={{ fontFamily: Font.bold, fontSize: 16, color: FORGE.text1, marginBottom: 14 }}>Modifier le nom</Text>
            <TextInput value={nameInput} onChangeText={setNameInput} autoFocus style={{ ...inputStyle, marginBottom: 16 }} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setEditName(false)} style={{ flex: 1, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: FORGE.border2, alignItems: 'center' }}>
                <Text style={{ fontFamily: Font.semibold, color: FORGE.text2 }}>Annuler</Text>
              </Pressable>
              <Pressable onPress={() => { if (nameInput.trim()) updateProfile({ name: nameInput.trim() }); setEditName(false); }} style={{ flex: 1, padding: 13, borderRadius: 12, backgroundColor: FORGE.accentFill, alignItems: 'center' }}>
                <Text style={{ fontFamily: Font.bold, color: FORGE.onAccentFill }}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
