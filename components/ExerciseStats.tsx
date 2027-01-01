import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseChart } from '@/components/ExerciseChart';
import { Card, ProgressBar, RankBadge, StatBox } from '@/components/ui/kit';
import { exerciseRank, exerciseSessions, formatKg, formatVolume, shortDate } from '@/constants/gamification';
import type { Exercise, ExerciseSet } from '@/constants/mockData';
import { clock, comma, isCardio, setText } from '@/constants/sets';
import { useStore } from '@/constants/store';
import { FORGE, Font, Type } from '@/constants/theme';

const FIRST = 10;
const SET_TYPES = { warmup: 'échauffement', drop: 'drop set', failure: 'échec' };

const dayLabel = (date: string) => shortDate(date) + (date.startsWith(String(new Date().getFullYear())) ? '' : ` ${date.slice(0, 4)}`);

function setLabel(set: ExerciseSet) {
  const type = set.type && set.type !== 'normal' ? ` · ${SET_TYPES[set.type]}` : '';
  return setText(set) + type;
}

/** Rang, statistiques et historique d’un exercice. */
export function ExerciseStats({ exercise }: { exercise: Exercise }) {
  const { workouts, profile } = useStore();
  const [showAll, setShowAll] = useState(false);
  const sessions = exerciseSessions(workouts, exercise);
  const rank = exerciseRank(sessions, exercise.id, profile.bodyWeight ?? 75);
  const sets = sessions.flatMap(session => session.sets);
  const heaviest = sets.reduce<ExerciseSet | null>((best, s) => !best || s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best, null);
  const timed = sets.filter(s => s.secs != null);
  const km = timed.reduce((sum, s) => sum + (s.km ?? 0), 0);
  const volume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
  const color = rank?.display.tier.color ?? FORGE.accent;

  return (
    <View style={{ gap: 14 }}>
      {!isCardio(exercise) && <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
        <RankBadge points={rank?.display.points ?? 0} size={64} unplaced={!rank} showLabel={false} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={Type.headline}>{rank ? rank.display.label : 'Non classé'}</Text>
          {rank ? (
            <>
              <ProgressBar value={rank.display.progress} color={color} />
              <Text style={Type.caption}>{rank.display.isMax ? 'Rang maximum atteint' : `Prochain rang · ${rank.display.nextLabel}`}</Text>
              {!profile.bodyWeight && <Text style={Type.caption}>Rang estimé : renseigne ton poids dans ton profil.</Text>}
            </>
          ) : <Text style={Type.caption}>Note une série avec un poids pour obtenir ton rang.</Text>}
        </View>
      </Card>}

      {timed.length > 0 && (
        <Card style={{ padding: 6, flexDirection: 'row' }}>
          <StatBox label="Temps total" value={clock(timed.reduce((sum, s) => sum + s.secs!, 0))} color={FORGE.amber} />
          {km > 0 && <StatBox label="Distance totale" value={`${comma(Math.round(km * 10) / 10)} km`} />}
          <StatBox label={sessions.length > 1 ? 'Séances' : 'Séance'} value={String(sessions.length)} />
        </Card>
      )}

      {heaviest && !timed.length && (
        <Card style={{ padding: 6 }}>
          <View style={{ flexDirection: 'row' }}>
            <StatBox label={rank ? 'Meilleure charge' : 'Meilleure série'} value={rank ? formatKg(heaviest.weight) : `${heaviest.reps} rép.`} sub={rank ? `× ${heaviest.reps} rép.` : undefined} color={FORGE.amber} />
            {rank && <StatBox label="Maximum estimé" value={formatKg(rank.best1RM)} sub="sur 1 rép." />}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <StatBox label={sessions.length > 1 ? 'Séances' : 'Séance'} value={String(sessions.length)} />
            <StatBox label={sets.length > 1 ? 'Séries' : 'Série'} value={String(sets.length)} />
            {rank && <StatBox label="Total soulevé" value={formatVolume(volume)} />}
          </View>
        </Card>
      )}

      {rank && (
        <Card style={{ padding: 12 }}>
          <Text style={{ ...Type.label, marginBottom: 6 }}>Évolution du maximum estimé (kg)</Text>
          <ExerciseChart sessions={sessions} />
        </Card>
      )}

      <View>
        <Text style={{ ...Type.headline, marginBottom: 4 }}>Historique</Text>
        {sessions.length === 0 && <Text style={Type.body}>Rien pour l’instant. Tes séries apparaîtront ici après ta première séance.</Text>}
        {(showAll ? sessions : sessions.slice(0, FIRST)).map(session => (
          <View key={session.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: FORGE.border, gap: 8 }}>
            <Text style={{ ...Type.label, color: FORGE.text1 }}>{dayLabel(session.date)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {session.sets.map((set, i) => (
                <View key={i} accessible accessibilityLabel={`Série ${i + 1}, ${setLabel(set)}${set.isNewPR ? ', record' : ''}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: set.isNewPR ? FORGE.amberDim : FORGE.bg3 }}>
                  {set.isNewPR && <Ionicons name="trophy" size={12} color={FORGE.amber} />}
                  <Text style={{ fontFamily: Font.semibold, fontSize: 13, color: set.isNewPR ? FORGE.amber : FORGE.text2, fontVariant: ['tabular-nums'] }}>{setLabel(set)}</Text>
                </View>
              ))}
            </View>
            {session.notes ? <Text style={Type.caption}>{session.notes}</Text> : null}
          </View>
        ))}
        {sessions.length > FIRST && !showAll && (
          <Pressable accessibilityRole="button" onPress={() => setShowAll(true)} style={{ minHeight: 48, justifyContent: 'center' }}>
            <Text style={{ ...Type.body, fontFamily: Font.semibold, color: FORGE.accent }}>Voir les {sessions.length} séances</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
