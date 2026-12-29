import { Fragment, useEffect, useRef, useState, type RefObject } from 'react';
import { BackHandler, FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MuscleFigure, hasFocus } from '@/components/BodyMap';
import { ExerciseRow } from '@/components/ExerciseRow';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { MUSCLE_COLORS, MUSCLE_FAMILIES, type Exercise } from '@/constants/mockData';
import { Font } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';

interface Group { muscle: string; exercises: Exercise[] }
type Closer = RefObject<(() => void) | null>;
interface Rect { x: number; y: number; width: number; height: number }

const CARD_HEIGHT = 88;
const FIGURE = 58;
const FIGURE_HEIGHT = CARD_HEIGHT - 2;
const count = (n: number) => `${n} exercice${n > 1 ? 's' : ''}`;

// Une recherche d’une lettre trouve des centaines d’exercices : les afficher tous figerait la saisie.
const MAX_RESULTS = 60;

const MUSCLE_ORDER = Object.keys(MUSCLE_COLORS);

export function buildGroups(all: Exercise[]) {
  const g = all.reduce<Record<string, Exercise[]>>((acc, ex) => {
    if (!acc[ex.muscle]) acc[ex.muscle] = [];
    acc[ex.muscle].push(ex);
    return acc;
  }, {});
  const rawKeys = Object.keys(g);
  const muscleGroups = [
    ...MUSCLE_ORDER.filter(m => rawKeys.includes(m)),
    ...rawKeys.filter(m => !MUSCLE_ORDER.includes(m)).sort(),
  ];
  return muscleGroups.map(muscle => ({ muscle, exercises: g[muscle] }));
}

function CardTitle({ group: { muscle, exercises } }: { group: Group }) {
  const FORGE = useTheme();
  return (
    <>
      <Text style={{ fontSize: 14, fontFamily: Font.bold, color: FORGE.text1 }}>{muscle}</Text>
      <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 2 }}>{count(exercises.length)}</Text>
    </>
  );
}

/** La zone du corps travaillée. Le cardio n’en a pas : il garde son mouvement. */
function GroupFigure({ group, color }: { group: Group; color: string }) {
  return (
    <View style={{ width: FIGURE, height: FIGURE_HEIGHT, justifyContent: 'center' }}>
      {hasFocus(group.muscle)
        ? <MuscleFigure muscle={group.muscle} color={color} width={FIGURE} height={FIGURE_HEIGHT} />
        : <ExerciseThumb exercise={group.exercises[0]} color={color} size={FIGURE} plain />}
    </View>
  );
}

/** La case touchée, qui grandit depuis sa place jusqu’à remplir la zone sous la recherche. */
function OpenGroup({ group, from, area, added, closer, onPress, onClosed }: {
  group: Group; from: Rect; area: Rect; added?: Set<string>; closer?: Closer; onPress: (exercise: Exercise) => void; onClosed: () => void;
}) {
  const FORGE = useTheme();
  const color = MUSCLE_COLORS[group.muscle] ?? FORGE.accent;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 380, easing: Easing.bezier(0.22, 1, 0.36, 1) });
  }, [progress]);

  function close() {
    progress.value = withTiming(0, { duration: 260, easing: Easing.inOut(Easing.cubic) }, done => {
      if (done) scheduleOnRN(onClosed);
    });
  }

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    if (closer) closer.current = close;
    return () => { back.remove(); if (closer) closer.current = null; };
  });

  const frame = useAnimatedStyle(() => ({
    left: interpolate(progress.value, [0, 1], [from.x, 0]),
    top: interpolate(progress.value, [0, 1], [from.y, 0]),
    width: interpolate(progress.value, [0, 1], [from.width, area.width]),
    height: interpolate(progress.value, [0, 1], [from.height, area.height]),
    borderBottomLeftRadius: interpolate(progress.value, [0, 1], [16, 0]),
    borderBottomRightRadius: interpolate(progress.value, [0, 1], [16, 0]),
  }));
  const figure = useAnimatedStyle(() => ({ right: interpolate(progress.value, [0, 1], [0, 60]) }));
  const content = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0.25, 0.8], [0, 1], 'clamp') }));

  return (
    <Animated.View accessibilityViewIsModal style={[{ position: 'absolute', overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16,
      backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: `${color}55` }, frame]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Fermer ${group.muscle}, ${count(group.exercises.length)}`} onPress={close}
        style={({ pressed }) => ({ height: CARD_HEIGHT - 2, justifyContent: 'center', paddingLeft: 12, paddingRight: FIGURE - 3, backgroundColor: `${color}${pressed ? '2A' : '14'}` })}>
        <CardTitle group={group} />
        <Animated.View style={[{ position: 'absolute', top: 0 }, figure]}>
          <GroupFigure group={group} color={color} />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', right: 6, top: (CARD_HEIGHT - 50) / 2, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, content]}>
          <Ionicons name="close" size={24} color={FORGE.text1} />
        </Animated.View>
      </Pressable>
      {/* Taille finale dès le départ : la case découvre la liste au lieu de la recalculer à chaque image. */}
      <Animated.View style={[{ width: area.width - 2, height: area.height - CARD_HEIGHT }, content]}>
        <FlatList data={group.exercises} keyExtractor={exercise => exercise.id} initialNumToRender={10} windowSize={5} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
          renderItem={({ item, index }) => (
            <ExerciseRow exercise={item} subtitle={`${item.equipment} · ${item.category}`} last={index === group.exercises.length - 1} added={added?.has(item.id)} onPress={onPress} />
          )} />
      </Animated.View>
    </Animated.View>
  );
}

/** Résultats de recherche, en liste. */
export function ExerciseResults({ exercises, added, onPress }: { exercises: Exercise[]; added?: Set<string>; onPress: (exercise: Exercise) => void }) {
  const FORGE = useTheme();
  const shown = exercises.slice(0, MAX_RESULTS);
  return (
    <View>
      <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginBottom: 10 }}>
        {exercises.length} résultat{exercises.length !== 1 ? 's' : ''}{exercises.length > MAX_RESULTS ? ` · ${MAX_RESULTS} premiers affichés, précise ta recherche` : ''}
      </Text>
      <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border }}>
        {shown.map((exercise, i) => (
          <ExerciseRow key={exercise.id} exercise={exercise} subtitle={`${exercise.muscle} · ${exercise.equipment}`} last={i === shown.length - 1} added={added?.has(exercise.id)} onPress={onPress} />
        ))}
      </View>
    </View>
  );
}

/** `closer` referme la case ouverte : dans une Modal, Android n’envoie pas le bouton retour à BackHandler. */
export function MuscleGrid({ groups, added, closer, onPress }: { groups: Group[]; added?: Set<string>; closer?: Closer; onPress: (exercise: Exercise) => void }) {
  const FORGE = useTheme();
  const root = useRef<View>(null);
  const cards = useRef<Record<string, View | null>>({});
  const [area, setArea] = useState<Rect | null>(null);
  const [open, setOpen] = useState<{ muscle: string; from: Rect } | null>(null);
  const openGroup = open && groups.find(group => group.muscle === open.muscle);
  // Le tri par équipement peut vider la case ouverte.
  if (open && !openGroup) setOpen(null);
  const familyOf = (group?: Group) => group && (MUSCLE_FAMILIES.find(family => group.muscle in family.colors)?.name ?? 'Autres');

  function expand(muscle: string) {
    root.current?.measureInWindow((rootX, rootY) => {
      cards.current[muscle]?.measureInWindow((x, y, width, height) => {
        setOpen({ muscle, from: { x: x - rootX, y: y - rootY, width, height } });
      });
    });
  }

  return (
    <View ref={root} collapsable={false} style={{ flex: 1 }} onLayout={event => setArea(event.nativeEvent.layout)}>
      <ScrollView showsVerticalScrollIndicator={false} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
        contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, paddingBottom: 32 }}>
        {groups.map((group, i) => {
          const family = familyOf(group);
          const color = MUSCLE_COLORS[group.muscle] ?? FORGE.accent;
          return (
            <Fragment key={group.muscle}>
            {family !== familyOf(groups[i - 1]) && (
              <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: i ? 10 : 0 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
                <Text accessibilityRole="header" style={{ fontFamily: Font.bold, fontSize: 15, color: FORGE.text1 }}>{family}</Text>
              </View>
            )}
            <Pressable ref={view => { cards.current[group.muscle] = view; }}
              accessibilityRole="button" accessibilityLabel={`${group.muscle}, ${count(group.exercises.length)}`}
              onPress={() => expand(group.muscle)}
              style={({ pressed }) => ({ flexBasis: '45%', flexGrow: 1, height: CARD_HEIGHT, borderRadius: 16, overflow: 'hidden',
                backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: pressed ? `${color}55` : FORGE.border,
                opacity: open?.muscle === group.muscle ? 0 : 1 })}>
              <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 12, paddingRight: FIGURE - 3, backgroundColor: `${color}14` }}>
                <CardTitle group={group} />
                <View style={{ position: 'absolute', top: 0, right: 0 }}>
                  <GroupFigure group={group} color={color} />
                </View>
              </View>
            </Pressable>
            </Fragment>
          );
        })}
      </ScrollView>
      {open && openGroup && area && (
        <OpenGroup key={open.muscle} group={openGroup} from={open.from} area={area} added={added} closer={closer} onPress={onPress} onClosed={() => setOpen(null)} />
      )}
    </View>
  );
}
