import { useEffect, useRef } from 'react';
import { Image, ScrollView, View, Text, Pressable } from 'react-native';
import Animated, { FadeOutUp, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FORGE, Font, Type } from '@/constants/theme';
import { useStore, claimQuest, startWorkout } from '@/constants/store';
import { coachTips } from '@/constants/sets';
import { useHaptics } from '@/constants/useHaptics';
import { useCountUp } from '@/hooks/use-count-up';
import { PLACEMENTS_REQUIRED, computePlayer, dailyQuests, shortDate, toDateKey, weekActivity, workoutVolume } from '@/constants/gamification';
import { Card, NeonButton, ProgressBar, RankBadge } from '@/components/ui/kit';
import { Segments, Stamp, Tap } from '@/components/ui/motion';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { Coach } from '@/components/Coach';
import { BodyMap } from '@/components/BodyMap';
import { UpdateBanner } from '@/components/UpdateBanner';

const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

/** Le total d’XP : il défile et grossit un instant quand on en gagne. */
function XpCounter({ total }: { total: number }) {
  const shown = useCountUp(total);
  const before = useRef(total);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (total > before.current) scale.value = withSequence(withTiming(1.14, { duration: 140 }), withTiming(1, { duration: 700 }));
    before.current = total;
  }, [total, scale]);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[{ flexShrink: 1 }, motion]}>
      <Text style={Type.headline} adjustsFontSizeToFit numberOfLines={1}>
        {shown.toLocaleString('fr-FR')} <Text style={{ ...Type.label, color: FORGE.accent }}>XP</Text>
      </Text>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const { workouts, profile, active } = useStore();

  const player = computePlayer(workouts, profile);
  const quests = dailyQuests(workouts, profile.claimedQuests);
  const week = weekActivity(workouts);
  const recent = workouts.slice(0, 3);
  const totalVol = workouts.reduce((s, w) => s + workoutVolume(w), 0);
  const rank = player.liftoff;
  const goal = profile.weeklyGoal ?? 3;
  const sessions = workouts.filter(w => week.some(day => day.key === w.date)).length;
  const doneToday = week.some(day => day.isToday && day.done);
  const last = recent[0];
  const status = active ? `${active.exercises.length} exercice${active.exercises.length !== 1 ? 's' : ''} dans ta séance en cours.`
    : doneToday ? 'Séance terminée pour aujourd’hui. Bonne récupération !'
    : sessions >= goal ? 'Objectif de la semaine atteint !'
    : sessions ? 'Une nouvelle séance pour avancer vers ton objectif ?' : 'On lance la semaine ?';
  const muscles = Object.fromEntries((last?.exercises ?? []).map(e => [
    e.muscle, { points: 1, count: 1, display: { tier: { color: FORGE.accent } } },
  ]));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: FORGE.bg }}
      contentContainerStyle={{ paddingBottom: 52 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ backgroundColor: FORGE.bg2, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingTop: insets.top + 10, paddingHorizontal: 10, paddingBottom: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Ouvrir le profil" onPress={() => { haptic.selection(); router.push('/profil'); }}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <View style={{ borderRadius: 18, borderWidth: 1.5, borderColor: FORGE.accent, overflow: 'hidden' }}>
              {profile.photoUri ? <Image source={{ uri: profile.photoUri }} style={{ width: 32, height: 32 }} /> : <ProfileAvatar size={32} />}
            </View>
            <View style={{ width: 68, marginLeft: 6, gap: 4 }}>
              <Text style={{ ...Type.label, color: FORGE.text1, marginLeft: 4 }}>Niv. {player.level.level}</Text>
              <ProgressBar value={player.level.progress} height={6} track={FORGE.bg4} />
            </View>
          </Pressable>
          <View accessible accessibilityLabel={`${player.streak.current} jours de série`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="flame" size={22} color={FORGE.orange} />
            <Text style={Type.headline}>{player.streak.current}</Text>
          </View>
          <XpCounter total={player.totalXP} />
          <Pressable accessibilityLabel="Records" accessibilityRole="button" hitSlop={12} onPress={() => router.push('/prs')}>
            <Ionicons name="trophy" size={23} color={FORGE.amber} />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Historique des séances" onPress={() => router.push('/seance')} style={{ flexDirection: 'row', marginTop: 8 }}>
          {week.map(d => {
            const color = d.isToday ? FORGE.accent : FORGE.text2;
            const day = DAYS_FR[new Date(d.key + 'T12:00:00').getDay()];
            return (
              <View key={d.key} style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 5, borderRadius: 13, backgroundColor: d.isToday ? FORGE.accentDim : 'transparent' }}>
                <Text style={{ ...Type.caption, color, textTransform: 'capitalize' }}>{day.slice(0, 3)}</Text>
                <Text style={{ ...Type.headline, color }}>{Number(d.key.slice(8))}</Text>
                <View style={{ height: 10, justifyContent: 'center' }}>
                  {d.done ? <Ionicons name="checkmark" size={14} color={FORGE.accent} /> :
                    d.isToday && <View style={{ backgroundColor: FORGE.accent, width: 8, height: 4, borderRadius: 2 }} />}
                </View>
              </View>
            );
          })}
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/progres')}
          style={{ marginHorizontal: 8, marginTop: 8, gap: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={Type.label}>Cette semaine</Text>
          <Segments count={goal} filled={sessions} height={8} />
          <Text style={{ ...Type.label, color: FORGE.text1 }}>{sessions}/{goal} séance{goal > 1 ? 's' : ''}</Text>
          <Ionicons name="chevron-forward" size={16} color={FORGE.text2} />
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', paddingHorizontal: 16, paddingVertical: 20, gap: 12 }}>
        <Text style={{ ...Type.title, textAlign: 'center' }}>
          {doneToday ? 'Bel effort' : 'Salut'}, {profile.name.split(' ')[0]} !
        </Text>
        {/* Nouvelle clé quand la situation change : il reparle aussitôt, conseil d’abord. */}
        <Coach key={`${workouts.length}-${!!active}`} tips={[status, ...(active ? [] : coachTips(workouts, toDateKey(new Date()), profile.goal))]} />
      </View>

      <UpdateBanner />

      {last && !active && (
        <Tap depth={0.98} accessibilityRole="button" onPress={() => router.push('/seance')}>
          <Card style={{ marginHorizontal: 16, marginBottom: 16, flexDirection: 'row', paddingLeft: 16, paddingTop: 12, paddingRight: 6 }}>
            <View style={{ flex: 1, gap: 4, paddingBottom: 12 }}>
              <Text style={Type.headline} numberOfLines={1}>{last.name}</Text>
              <Text style={Type.body}>Terminée · {shortDate(last.date)}</Text>
              <Text style={Type.body}>{last.duration} min · {Math.round(workoutVolume(last)).toLocaleString('fr-FR')} kg</Text>
            </View>
            <BodyMap muscleRanks={muscles} side="front" size={46} />
            <BodyMap muscleRanks={muscles} side="back" size={46} />
          </Card>
        </Tap>
      )}

      {!active && (
        <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
          <NeonButton label="Commencer une séance" icon="play" onPress={() => { haptic.heavy(); startWorkout(); router.push('/workout'); }} />
        </View>
      )}

      <Tap depth={0.98} accessibilityRole="button" onPress={() => router.push('/rang')}>
        <Card style={{ marginHorizontal: 16, padding: 16, gap: 12, borderColor: `${rank.placed ? rank.display.tier.color : FORGE.accent}55` }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <RankBadge points={rank.points} unplaced={!rank.placed} size={62} showLabel={false} />
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={Type.headline}>{rank.placed ? rank.display.label : 'Premier rang'}</Text>
              <Text style={Type.body}>{rank.placed ? (rank.display.isMax ? 'Rang maximal atteint' : `Prochain rang · ${rank.display.nextLabel}`) :
                `${rank.placements} / ${PLACEMENTS_REQUIRED} exercices classés`}</Text>
              <View style={{ flexDirection: 'row' }}>
                <Segments count={PLACEMENTS_REQUIRED} filled={rank.placed ? rank.display.points % 5 + 1 : rank.placements}
                  color={rank.placed ? rank.display.tier.color : FORGE.accent} />
              </View>
            </View>
            <Ionicons name="chevron-forward" size={19} color={FORGE.text2} />
          </View>
          <Text style={{ ...Type.caption, textAlign: 'center', color: FORGE.text2 }}>
            {player.level.xpForNext - player.level.xpInLevel} XP avant le niveau {player.level.level + 1}
          </Text>
        </Card>
      </Tap>

      {/* Quests */}
      <View style={{ marginHorizontal: 16, marginTop: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 4 }}>
          <Text style={{ ...Type.headline, flex: 1 }}>Quêtes du jour</Text>
          <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>{quests.filter(q => q.done).length}/{quests.length}</Text>
        </View>
        {quests.map((q, i) => {
          const canClaim = q.done && !q.claimed;
          return (
            <Tap depth={0.98} key={q.id} accessibilityRole={canClaim ? "button" : undefined} accessibilityHint={canClaim ? "Récupérer les XP" : undefined} disabled={!canClaim} onPress={() => { haptic.success(); claimQuest(q.id, q.key); }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i < quests.length - 1 ? 1 : 0, borderBottomColor: FORGE.border }}>
                <Stamp when={q.claimed}>
                  <Ionicons name={q.claimed ? 'checkmark-circle' : q.icon as keyof typeof Ionicons.glyphMap}
                    size={24} color={q.claimed ? FORGE.success : q.icon === 'trophy' ? FORGE.amber : q.icon === 'flame' ? FORGE.orange : FORGE.accent} />
                </Stamp>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: q.claimed ? FORGE.text3 : FORGE.text1 }}>
                    {q.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 }}>
                    <View style={{ flex: 1 }}><ProgressBar value={q.progress / q.target} color={q.done ? FORGE.success : FORGE.accent} height={6} /></View>
                    <Text style={{ ...Type.caption, fontVariant: ['tabular-nums'] }}>{q.progress.toLocaleString('fr-FR')} / {q.target.toLocaleString('fr-FR')}</Text>
                  </View>
                </View>
                {canClaim ? (
                  <Animated.View exiting={FadeOutUp.duration(520)} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: FORGE.accentFill, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }}>
                    <Text style={{ fontFamily: Font.bold, fontSize: 12, color: FORGE.onAccentFill }}>+{q.xp} XP</Text>
                    <Ionicons name="checkmark" size={11} color={FORGE.onAccentFill} />
                  </Animated.View>
                ) : (
                  <Text style={{ ...Type.label, color: q.claimed ? FORGE.success : FORGE.accentTint }}>{q.claimed ? 'Reçu' : `+${q.xp} XP`}</Text>
                )}
              </View>
            </Tap>
          );
        })}
      </View>

      {/* Recent */}
      {recent.length > 0 && (
        <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 4 }}>
            <Text style={{ ...Type.headline, flex: 1 }}>Dernières séances</Text>
            <Pressable onPress={() => router.push('/(tabs)/seance')} accessibilityRole="button" hitSlop={16}>
              <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.accent }}>Tout voir</Text>
            </Pressable>
          </View>
          <Text style={Type.caption}>{workouts.length} séance{workouts.length > 1 ? 's' : ''} · {Math.round(totalVol).toLocaleString('fr-FR')} kg soulevés · {player.prs.length} record{player.prs.length !== 1 ? 's' : ''}</Text>
          {recent.map((w, i) => (
            <Pressable key={w.id} onPress={() => router.push('/(tabs)/seance')} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i < recent.length - 1 ? 1 : 0, borderBottomColor: FORGE.border }}>
                <Text style={{ fontFamily: Font.bold, fontSize: 12, color: FORGE.text3, width: 58 }}>{shortDate(w.date)}</Text>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.text1 }}>{w.name}</Text>
                  <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>{w.exercises.length} exercice{w.exercises.length > 1 ? 's' : ''} · {Math.round(workoutVolume(w)).toLocaleString('fr-FR')} kg</Text>
                </View>
                {!!w.xp && <Text style={{ fontFamily: Font.bold, fontSize: 12, color: FORGE.accent }}>+{w.xp} XP</Text>}
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
