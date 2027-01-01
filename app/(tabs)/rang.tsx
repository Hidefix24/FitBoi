import { useState } from 'react';
import { ScrollView, View, Text, Pressable, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FORGE, Font, Type } from '@/constants/theme';
import { useStore } from '@/constants/store';
import { useHaptics } from '@/constants/useHaptics';
import {
  computePlayer, currentSeason, BADGES, PLACEMENTS_REQUIRED,
} from '@/constants/gamification';
import { MUSCLE_ORDER } from '@/constants/mockData';
import { BodyMap } from '@/components/BodyMap';
import { Card, NeonButton, ProgressBar, RankBadge, TabIndicator } from '@/components/ui/kit';
import { Segments, Stamp, Tap } from '@/components/ui/motion';

export default function RangScreen() {
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const { workouts, profile } = useStore();
  const player = computePlayer(workouts, profile);
  const season = currentSeason();
  const { width, fontScale } = useWindowDimensions();
  const tabs = ['Aperçu', 'Exercices', 'Galerie'];
  const [tab, setTab] = useState('Aperçu');
  const [showAll, setShowAll] = useState(false);
  const [badgeId, setBadgeId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('Tout');

  const rank = player.liftoff;
  const tint = rank.placed ? rank.display.tier.color : FORGE.accent;
  const muscles = MUSCLE_ORDER.filter(m => player.muscleRanks[m]).sort((a, b) => player.muscleRanks[b].points - player.muscleRanks[a].points);
  const filtered = player.exerciseRanks.filter(r => filter === 'Tout' || r.muscle === filter);
  const shown = showAll ? filtered : filtered.slice(0, 6);
  const badge = BADGES.find(b => b.id === badgeId);
  const openMuscle = (muscle: string) => { haptic.selection(); setFilter(muscle); setTab('Exercices'); };
  const earned = new Set(player.badges.map(b => b.id));

  return (
    <View style={{ flex: 1, backgroundColor: FORGE.bg }}>
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, ...Type.screenTitle }}>RANGS FITBOI</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Voir mes records" onPress={() => router.push('/prs')} hitSlop={12}>
          <Ionicons name="trophy-outline" size={26} color={FORGE.accent} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12, marginBottom: 18 }}>
        {tabs.map(name => (
          <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }}
            onPress={() => { haptic.selection(); setTab(name); }}
            style={{ flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontFamily: tab === name ? Font.bold : Font.medium, fontSize: 16, color: tab === name ? FORGE.accent : FORGE.text2 }}>{name}</Text>
          </Pressable>
        ))}
        <TabIndicator index={tabs.indexOf(tab)} count={tabs.length} />
      </View>
      <Animated.ScrollView entering={FadeIn.duration(150).reduceMotion(ReduceMotion.System)} key={tab} contentContainerStyle={{ paddingBottom: 52 }} showsVerticalScrollIndicator={false}>
        {tab === 'Aperçu' && (
          <View style={{ paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginLeft: 26, marginVertical: 6, borderRadius: 18, borderWidth: 1, borderColor: tint + '88', backgroundColor: tint + '1F', paddingVertical: 12, paddingRight: 16 }}>
              <Stamp when={rank.placed} onMount delay={120} style={{ marginLeft: -26, marginVertical: -14 }}>
                <RankBadge points={rank.points} size={80} unplaced={!rank.placed} showLabel={false} />
              </Stamp>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ ...Type.headline, textTransform: 'uppercase' }}>{rank.placed ? rank.display.label : 'Non classé'}</Text>
                <Text style={{ ...Type.caption, color: FORGE.text2 }}>
                  {rank.placed ? `${player.exerciseRanks.length} exercices classés` : `${rank.placements} / ${PLACEMENTS_REQUIRED} exercices placés`}
                </Text>
                <View style={{ flexDirection: 'row', marginTop: 4 }}>
                  <Segments count={PLACEMENTS_REQUIRED} filled={rank.placed ? rank.display.points % 5 + 1 : rank.placements} color={tint} track={FORGE.border2} gap={5} />
                </View>
              </View>
            </View>

            <View style={{ alignItems: 'center', marginVertical: 24 }}>
              <View style={{ position: 'absolute', bottom: -10, backgroundColor: FORGE.bg3, width: '94%', height: 36, borderRadius: '50%' }} />
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
                {(['front', 'back'] as const).map(side => (
                  <BodyMap key={side} muscleRanks={player.muscleRanks} side={side} size={Math.min(200, (width - 48) / 2)} onMuscle={openMuscle} />
                ))}
              </View>
            </View>

            <Card style={{ padding: 16, marginTop: 12, gap: 12 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <Text style={Type.headline}>{season.name}</Text>
                <Text style={{ ...Type.caption, color: FORGE.accentTint }}>{season.daysLeft} jour{season.daysLeft > 1 ? 's restants' : ' restant'}</Text>
              </View>
              <Text style={Type.body}>
                {muscles.length ? 'Chaque muscle prend la couleur de son rang moyen.' : 'Enregistre une séance avec des poids pour colorer tes muscles.'}
              </Text>
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ ...Type.body, flex: 1 }}>Muscles classés</Text>
                  <Text style={{ ...Type.body, color: FORGE.text1 }}>{muscles.length} / {MUSCLE_ORDER.length}</Text>
                </View>
                <ProgressBar value={muscles.length / MUSCLE_ORDER.length} height={8} />
              </View>
              {muscles.length > 0 && (
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {[['Plus fort', muscles[0]], ['Plus faible', muscles.length > 1 ? muscles[muscles.length - 1] : '—']].map(([label, value]) => (
                    <View key={label} style={{ flex: 1 }}>
                      <Text style={Type.caption}>{label}</Text>
                      <Text style={{ ...Type.body, color: FORGE.text1 }}>{value}</Text>
                    </View>
                  ))}
                </View>
              )}
              {rank.placed && <Text style={Type.body}>Prochain rang · {rank.display.nextLabel}</Text>}
              <NeonButton label="Voir mes rangs par exercice" onPress={() => { setFilter('Tout'); setTab('Exercices'); }} />
            </Card>
            {!profile.bodyWeight && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/profil')} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 10 }}>
                <Ionicons name="alert-circle" size={18} color={FORGE.amber} />
                <Text style={{ ...Type.body, flexShrink: 1 }}>
                  Rang estimé · <Text style={{ color: FORGE.accent, fontFamily: Font.semibold }}>Renseigner mon poids</Text>
                </Text>
              </Pressable>
            )}
            {muscles.length > 0 && <Text style={{ ...Type.headline, marginTop: 28, marginBottom: 10 }}>Rangs musculaires</Text>}
            {muscles.map(m => {
              const muscle = player.muscleRanks[m];
              return (
                <Tap depth={0.98} key={m} accessibilityRole="button" onPress={() => openMuscle(m)}
                  style={{ flexDirection: 'row', gap: 16, alignItems: 'center', padding: 14, backgroundColor: '#1E2B44', borderRadius: 16, marginBottom: 8 }}>
                  <RankBadge points={muscle.points} size={46} showLabel={false} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: FORGE.accent, fontFamily: Font.bold, fontSize: 16 }}>{m}</Text>
                    <Text style={{ color: FORGE.accentTint, fontFamily: Font.medium, fontSize: 13 }}>{muscle.display.label} · {muscle.count} exercice{muscle.count > 1 ? 's' : ''}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={FORGE.accent} />
                </Tap>
              );
            })}
          </View>
        )}

        {tab === 'Exercices' && (
          <View style={{ paddingHorizontal: 16, marginBottom: 26 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 10 }}>
              <Text style={{ flex: 1, fontFamily: Font.bold, fontSize: 16, color: FORGE.text1, letterSpacing: -0.3 }}>Rangs par exercice</Text>
              {filtered.length > 6 && (
                <Pressable onPress={() => { haptic.selection(); setShowAll(v => !v); }} accessibilityRole="button" hitSlop={14}>
                  <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.accent }}>{showAll ? 'Réduire' : 'Tout voir'}</Text>
                </Pressable>
              )}
            </View>

            {player.exerciseRanks.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 10 }}>
                {['Tout', ...muscles].map(m => (
                  <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: filter === m }} onPress={() => { haptic.selection(); setFilter(m); }} style={{ paddingHorizontal: 11, minHeight: 48, justifyContent: 'center', borderRadius: 16, backgroundColor: filter === m ? FORGE.accentFill : 'rgba(255,255,255,0.04)' }}>
                    <Text style={{ fontFamily: Font.semibold, fontSize: 13, color: filter === m ? FORGE.onAccentFill : FORGE.text3 }}>{m}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {shown.map((r, i) => (
              <View key={r.exerciseId} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderBottomColor: FORGE.border }}>
                <RankBadge points={r.points} size={42} showLabel={false} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={2} style={{ flex: 1, fontFamily: Font.semibold, fontSize: 14, color: FORGE.text1 }}>{r.name}</Text>
                    <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: r.display.tier.color }}>{r.display.label}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>1RM {r.best1RM} kg</Text>
                    <View style={{ flex: 1 }}><ProgressBar value={(r.points % 5) / 5} color={r.display.tier.color} height={3} /></View>
                    <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>{r.sessions} séance{r.sessions > 1 ? 's' : ''}</Text>
                  </View>
                </View>
              </View>
            ))}

            {shown.length === 0 && (
              <View style={{ alignItems: 'center', paddingVertical: 18 }}>
                <Ionicons name="lock-closed-outline" size={18} color={FORGE.text3} />
                <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 6, textAlign: 'center' }}>
                  Aucun rang pour l’instant. Enregistre une séance avec des poids.
                </Text>
              </View>
            )}
          </View>
        )}

        {tab === 'Galerie' && (
          <View style={{ paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 }}>
              <Text style={{ flex: 1, fontFamily: Font.bold, fontSize: 16, color: FORGE.text1, letterSpacing: -0.3 }}>Badges</Text>
              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>{earned.size}/{BADGES.length}</Text>
            </View>
            <View accessibilityLiveRegion="polite" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Animated.View key={badgeId} entering={FadeIn.duration(160)}>
                <Text style={{ ...Type.body, color: badge ? FORGE.text1 : FORGE.text2 }}>
                  {badge ? `${badge.desc} · ${earned.has(badge.id) ? 'obtenu' : `+${badge.xp} XP`}` : 'Touche un badge pour voir comment l’obtenir.'}
                </Text>
              </Animated.View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {BADGES.map(b => {
                const got = earned.has(b.id);
                return (
                  <Tap depth={0.9} key={b.id} onPress={() => { haptic.selection(); setBadgeId(b.id); }} accessibilityRole="button" accessibilityState={{ selected: badgeId === b.id }} accessibilityLabel={`${b.name}, ${got ? 'obtenu' : 'verrouillé'}, ${b.desc}`}
                    style={{ width: fontScale > 1.15 || width < 360 ? '33.33%' : '25%', alignItems: 'center', paddingVertical: 12 }}>
                    <View style={{
                      width: 44, height: 44, borderRadius: 14,
                      backgroundColor: got ? `${b.color}18` : 'rgba(255,255,255,0.03)',
                      borderWidth: 1, borderColor: badgeId === b.id ? FORGE.accent : got ? `${b.color}55` : FORGE.border,
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Ionicons name={b.icon as keyof typeof Ionicons.glyphMap} size={24} color={got ? b.color : FORGE.text3} />
                      {!got && (
                        <View style={{ position: 'absolute', right: -5, bottom: -4, padding: 3, backgroundColor: FORGE.bg, borderRadius: 10 }}>
                          <Ionicons name="lock-closed" size={12} color={FORGE.text2} />
                        </View>
                      )}
                    </View>
                    <Text style={{ textAlign: 'center', fontFamily: Font.medium, fontSize: 12, color: got ? FORGE.text1 : FORGE.text2, marginTop: 8 }}>{b.name}</Text>
                  </Tap>
                );
              })}
            </View>
          </View>
        )}
        <View style={{ paddingHorizontal: 16, marginTop: 18 }}>
          <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, lineHeight: 17 }}>
            Chaque exercice est classé selon ta meilleure série estimée (1RM) par rapport à ton poids de corps.
            Plus tu soulèves lourd, plus ton rang monte. Le rang d’un muscle est la moyenne de tes exercices classés.
          </Text>
        </View>
      </Animated.ScrollView>
    </View>
  );
}
