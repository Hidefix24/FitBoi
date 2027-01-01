import { useCallback, type ReactNode } from 'react';
import Animated, { Easing, cancelAnimation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useStore } from '@/constants/store';

/** Chaque teinte de peau a son ombre, pour le cou et le nez. */
export const SKINS: Record<string, [skin: string, shade: string]> = {
  Claire: ['#FFDCC4', '#F2B79C'], Pêche: ['#FFC59F', '#F5A988'], Dorée: ['#E8AE7C', '#CF8F5E'],
  Mate: ['#C68A5B', '#A86F44'], Brune: ['#95603C', '#784A2C'], Foncée: ['#6B4230', '#523022'],
};
export const HAIR_COLORS: Record<string, string> = {
  Brun: '#483747', Noir: '#1F1A24', Châtain: '#8A5A3A', Blond: '#E9BE62', Roux: '#C9572B', Gris: '#A9A7B4',
};
export const SHIRTS: Record<string, string> = {
  Bleu: '#59B9F7', Rouge: '#F0525F', Vert: '#35C68A', Jaune: '#FFC53D', Violet: '#9A6BF2', Blanc: '#ECEAF2',
};
export const HAIRS = ['Court', 'Rasé', 'Bouclé', 'Long', 'Chignon', 'Chauve'];
export const BEARDS = ['Sans', 'Moustache', 'Barbe'];

/** Demi-largeurs du corps, mesurées depuis le milieu du dessin. `face` étire le visage, `neckY` est la hauteur où le cou rejoint les épaules. */
interface Build { face: number; neck: number; neckY: number; shoulder: number; deltoid: number; elbow: number; wrist: number; armpit: number; chest: number; waist: number; hem: number }
export const BUILDS: Record<string, Build> = {
  Fin:    { face: 0.94, neck: 11, neckY: 93, shoulder: 36, deltoid: 61, elbow: 56, wrist: 58, armpit: 35, chest: 33, waist: 35, hem: 33 },
  Normal: { face: 1,    neck: 14, neckY: 91, shoulder: 44, deltoid: 81, elbow: 73, wrist: 76, armpit: 40, chest: 40, waist: 47, hem: 43 },
  Musclé: { face: 1,    neck: 20, neckY: 86, shoulder: 54, deltoid: 100, elbow: 84, wrist: 78, armpit: 50, chest: 49, waist: 45, hem: 38 },
  Rond:   { face: 1.13, neck: 19, neckY: 90, shoulder: 47, deltoid: 86, elbow: 83, wrist: 87, armpit: 46, chest: 43, waist: 64, hem: 66 },
};

export interface Avatar { build: string; skin: string; hair: string; hairColor: string; beard: string; shirt: string }
export const DEFAULT_AVATAR: Avatar = { build: 'Normal', skin: 'Pêche', hair: 'Court', hairColor: 'Brun', beard: 'Sans', shirt: 'Bleu' };

function Hair({ style, color }: { style: string; color: string }) {
  switch (style) {
    case 'Chauve': return null;
    case 'Rasé': return <Path fill={color} opacity={0.75} d="M61 46V38A26 26 0 0 1 87 12H93A26 26 0 0 1 119 38V46L113 30Q90 23 67 30Z" />;
    case 'Bouclé': return (
      <G fill={color}>
        <Path d="M64 32Q90 24 116 32V14H64Z" />
        {[[62, 41, 7], [64, 31, 10], [68, 20, 11], [80, 13, 12], [95, 12, 12], [109, 17, 11], [116, 29, 10], [118, 40, 7]].map(([cx, cy, r]) => <Circle key={cx} cx={cx} cy={cy} r={r} />)}
      </G>
    );
    case 'Long': return <Path fill={color} d="M59 50Q55 6 90 6Q125 6 121 50Q115 32 98 22Q84 34 66 37Q61 42 59 50Z" />;
    case 'Chignon': return (
      <G fill={color}>
        <Circle cx="90" cy="11" r="11" />
        <Path d="M60 46Q57 13 90 13Q123 13 120 46Q112 27 90 26Q68 27 60 46Z" />
      </G>
    );
    default: return <Path fill={color} d="M62 54Q53 28 62 17L59 9L69 10L66 4Q81 1 94 7L92 1Q125 4 121 37L118 54L113 25Q92 31 67 25Z" />;
  }
}

type Layers = Record<'backHair' | 'body' | 'head' | 'eyes' | 'pupils', ReactNode>;

const soft = Easing.inOut(Easing.sin);
const CYCLE = 12800;
const BLINKS = [1500, 4700, 4960, 8200, 11300];

/** Saute à l’arrivée, puis respire, penche la tête, cligne et regarde autour. S’arrête dès que la page est quittée. */
function LivingAvatar({ size, layers }: { size: number; layers: Layers }) {
  const unit = size / 180;
  const reduceMotion = useReducedMotion();
  const hop = useSharedValue(0);
  const clock = useSharedValue(0); // 0 → CYCLE en boucle : tous les gestes en découlent

  useFocusEffect(useCallback(() => {
    if (reduceMotion) return;
    const to = (value: number, duration: number, easing = soft) => withTiming(value, { duration, easing });
    hop.value = withSequence(to(-0.5, 110), to(1, 190, Easing.out(Easing.quad)), to(0, 170, Easing.in(Easing.quad)), to(-0.35, 80), to(0, 180));
    clock.value = 0;
    clock.value = withRepeat(withTiming(CYCLE, { duration: CYCLE, easing: Easing.linear }), -1);
    return () => { cancelAnimation(clock); cancelAnimation(hop); clock.value = 0; hop.value = 0; };
  }, [reduceMotion, hop, clock]));

  const jump = useAnimatedStyle(() => ({ transform: [
    { translateY: -18 * unit * Math.max(0, hop.value) }, { scaleY: 1 + 0.07 * hop.value }, { scaleX: 1 - 0.05 * hop.value },
  ] }));
  const chest = useAnimatedStyle(() => {
    const breath = (1 - Math.cos(clock.value / CYCLE * 8 * Math.PI)) / 2;
    return { transform: [{ scaleX: 1 + 0.014 * breath }, { scaleY: 1 + 0.018 * breath }] };
  });
  const head = useAnimatedStyle(() => {
    const breath = (1 - Math.cos(clock.value / CYCLE * 8 * Math.PI)) / 2;
    const tilt = 4 * Math.sin(clock.value / CYCLE * 4 * Math.PI);
    return { transform: [{ translateY: -2.2 * unit * breath }, { rotate: `${tilt}deg` }] };
  });
  const eyes = useAnimatedStyle(() => {
    const near = Math.min(...BLINKS.map(at => Math.abs(clock.value - at)));
    return { transform: [{ scaleY: interpolate(near, [0, 30, 110], [0.08, 0.08, 1], 'clamp') }] };
  });
  const pupils = useAnimatedStyle(() => ({ transform: [{ translateX: 2 * unit * interpolate(clock.value, [1900, 2100, 3100, 3350, 4300, 4500], [0, 1, 1, -1, -1, 0], 'clamp') }] }));

  const fill = { position: 'absolute', top: 0, left: 0, width: size, height: size } as const;
  const layer = (content: ReactNode) => <Svg width={size} height={size} viewBox="0 0 180 180" style={fill}>{content}</Svg>;
  // En tableau : écrit « 71.07px », React Native ne lirait que les décimales.
  const neck = { ...fill, transformOrigin: ['50%', 82 * unit, 0] };
  return (
    <Animated.View style={[{ width: size, height: size, transformOrigin: 'bottom' }, jump]}>
      <Animated.View style={[neck, head]}>{layer(layers.backHair)}</Animated.View>
      <Animated.View style={[fill, { transformOrigin: 'bottom' }, chest]}>{layer(layers.body)}</Animated.View>
      <Animated.View style={[neck, head]}>
        {layer(layers.head)}
        <Animated.View style={[fill, { transformOrigin: ['50%', 48 * unit, 0] }, eyes]}>
          {layer(layers.eyes)}
          <Animated.View style={[fill, pupils]}>{layer(layers.pupils)}</Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/** Le personnage du profil. `avatar` remplace celui enregistré, pour montrer un aperçu. `alive` l’anime. */
export function ProfileAvatar({ size = 184, avatar, alive = false }: { size?: number; avatar?: Avatar; alive?: boolean }) {
  const { profile } = useStore();
  const look = { ...DEFAULT_AVATAR, ...(avatar ?? profile.avatar) };
  // Un choix enregistré peut avoir disparu d’une version à l’autre.
  const [skin, shade] = SKINS[look.skin] ?? SKINS[DEFAULT_AVATAR.skin];
  const hair = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[DEFAULT_AVATAR.hairColor];
  const shirt = SHIRTS[look.shirt] ?? SHIRTS[DEFAULT_AVATAR.shirt];
  const b = BUILDS[look.build] ?? BUILDS[DEFAULT_AVATAR.build];
  const l = (half: number) => 90 - half;
  const r = (half: number) => 90 + half;
  const face = `matrix(${b.face} 0 0 1 ${90 * (1 - b.face)} 0)`;
  const layers: Layers = {
    backHair: look.hair === 'Long' && <Path fill={hair} transform={face} d="M57 44Q54 6 90 6Q126 6 123 44L130 110H50Z" />,
    body: <>
        <Path fill={skin} d={`M${l(b.wrist)} 180Q${l(b.wrist + 1)} 163 ${l(b.elbow)} 151Q${l(b.deltoid)} 113 ${l(b.shoulder)} 104L${l(b.neck)} ${b.neckY}V73H${r(b.neck)}V${b.neckY}L${r(b.shoulder)} 104Q${r(b.deltoid)} 113 ${r(b.elbow)} 151Q${r(b.wrist + 1)} 163 ${r(b.wrist)} 180H${r(b.armpit + 8)}L${r(b.armpit)} 145V180H${l(b.armpit)}V145L${l(b.armpit + 8)} 180Z`} />
        <Path fill={shade} d={`M${l(b.neck)} 78H${r(b.neck)}V${b.neckY}Q90 96 ${l(b.neck)} ${b.neckY}Z`} />
        <Path fill={shirt} d={`M${l(b.chest)} 102L${l(b.chest - 15)} 96Q90 123 ${r(b.chest - 15)} 96L${r(b.chest)} 102Q${r(b.chest - 1)} 135 ${r(b.waist)} 151L${r(b.hem)} 180H${l(b.hem)}L${l(b.waist)} 151Q${l(b.chest - 1)} 135 ${l(b.chest)} 102Z`} />
        <Path fill="#000" opacity={0.15} d={`M${l(b.waist)} 151Q${l(b.chest - 1)} 135 ${l(b.chest)} 102Q${l(b.chest - 6)} 142 ${l(b.waist - 4)} 158L${l(b.hem - 3)} 180H${l(b.hem)}ZM${r(b.waist)} 151Q${r(b.chest - 1)} 135 ${r(b.chest)} 102Q${r(b.chest - 6)} 142 ${r(b.waist - 4)} 158L${r(b.hem - 3)} 180H${r(b.hem)}Z`} />
        {look.build === 'Musclé' && <G fill="none" strokeWidth="3" strokeLinecap="round">
          <Path stroke="#000" opacity={0.18} d="M54 127Q74 140 90 128Q106 140 126 127M90 128V166M78 150H102M79 165H101" />
          <Path stroke={shade} d="M31 121Q37 127 37 137M149 121Q143 127 143 137" />
        </G>}
        {look.build === 'Rond' && <Path fill="none" stroke="#000" opacity={0.18} strokeWidth="3" strokeLinecap="round" d="M60 129Q74 137 86 130M94 130Q106 137 120 129M88 162H92" />}
    </>,
    head: (
        <G transform={face}>
        <Circle cx="62" cy="55" r="10" fill={skin} />
        <Circle cx="118" cy="55" r="10" fill={skin} />
        <Rect x="61" y="12" width="58" height="72" rx="26" fill={skin} />
        <Hair style={look.hair} color={hair} />
        {look.beard === 'Barbe' && <Path fill={hair} d="M61 52V58A26 26 0 0 0 87 84H93A26 26 0 0 0 119 58V52Q116 61 104 60Q90 57 76 60Q64 61 61 52Z" />}
        <Path d="M73 35Q78 33 82 34M98 34Q103 33 107 35" stroke={hair} strokeWidth="3" strokeLinecap="round" />
        <Path d="M78 64Q90 68 102 64C103 78 77 78 78 64" fill="#913B4C" />
        <Path d="M80 64Q90 67 100 64Q90 74 80 64" fill="white" />
        {look.beard === 'Moustache' && <Path fill={hair} d="M74 67Q79 58 90 61Q101 58 106 67Q98 65 90 66Q82 65 74 67Z" />}
        <Path d="M87 59Q90 50 93 59Q90 61 87 59Z" fill={shade} />
        </G>
    ),
    eyes: <G transform={face}><Path d="M71 52V47A7 7 0 0 1 85 47V52ZM95 52V47A7 7 0 0 1 109 47V52Z" fill="#FFF" /></G>,
    pupils: <G transform={face}><Path d="M75 52V47A4 4 0 0 1 83 47V52ZM97 52V47A4 4 0 0 1 105 47V52Z" fill="#201725" /></G>,
  };
  if (alive) return <LivingAvatar size={size} layers={layers} />;
  return <Svg width={size} height={size} viewBox="0 0 180 180">{layers.backHair}{layers.body}{layers.head}{layers.eyes}{layers.pupils}</Svg>;
}
