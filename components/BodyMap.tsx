import Svg, { Circle, G, Path } from 'react-native-svg';
import { useStore, type Profile } from '@/constants/store';
import { useTheme } from '@/constants/useTheme';

interface MuscleRankMap { [muscle: string]: { points: number; display: { tier: { color: string } }; count: number } }

export function BodyMap({ muscleRanks, side, size = 210, sex, onMuscle }: {
  muscleRanks: MuscleRankMap;
  side: 'front' | 'back';
  size?: number;
  /** Par défaut, celui du profil. */
  sex?: Sex;
  /** Rend chaque muscle touchable. */
  onMuscle?: (muscle: string) => void;
}) {
  return (
    <Svg width={size} height={size * 1.9} viewBox="0 0 160 304">
      <Body front={side === 'front'} sex={sex} onMuscle={onMuscle} color={muscle => muscleRanks[muscle]?.display.tier.color ?? '#C8CBE0'} />
    </Svg>
  );
}

// Vue et cadrage (x, y, largeur) qui montrent le mieux chaque muscle.
const FOCUS: Record<string, { front: boolean; x: number; y: number; w: number }> = {
  Pectoraux: { front: true, x: 25, y: 2, w: 110 },
  Épaules: { front: true, x: 25, y: 2, w: 110 },
  Dos: { front: false, x: 25, y: 6, w: 110 },
  Biceps: { front: true, x: 20, y: 24, w: 120 },
  Triceps: { front: false, x: 20, y: 24, w: 120 },
  'Avant-bras': { front: true, x: 10, y: 34, w: 140 },
  Abdominaux: { front: true, x: 28, y: 46, w: 104 },
  Fessiers: { front: false, x: 33, y: 86, w: 94 },
  Quadriceps: { front: true, x: 33, y: 112, w: 94 },
  'Ischio-jambiers': { front: false, x: 33, y: 122, w: 94 },
  Mollets: { front: false, x: 36, y: 186, w: 88 },
  'Corps entier': { front: true, x: -27, y: 0, w: 214 },
};
export const hasFocus = (muscle: string) => Object.hasOwn(FOCUS, muscle);

/** Le corps en sourdine, avec un seul muscle allumé. */
export function MuscleFigure({ muscle, color, width, height }: { muscle: string; color: string; width: number; height: number }) {
  const FORGE = useTheme();
  const { front, x, y, w } = FOCUS[muscle];
  return (
    <Svg width={width} height={height} viewBox={`${x} ${y} ${w} ${w * height / width}`}>
      <Body front={front} color={name => name === muscle || muscle === 'Corps entier' ? color : '#565069'} skin="#474159" hair="#353044" line={FORGE.bg2} />
    </Svg>
  );
}

type Sex = NonNullable<Profile['sex']>;

// Moitié gauche du corps, l’autre est son reflet.
const SHAPES = {
  H: {
    hairBehind: '',
    hairTop: 'M65 26Q61 20 65 6L63 3L77 4L75 1Q100 0 95 26L92 27L90 16Q80 13 70 16L68 27Z',
    hairBack: 'M66 13H94V27Q81 47 66 27Z',
    skin: 'M80 47H73L63 55L47 59Q31 63 32 84L27 108Q20 114 19 131L13 145L6 152L2 162Q3 165 9 157L6 169Q9 176 13 170L19 157L20 162Q24 163 22 148L38 123L48 98L55 120L53 142Q45 173 51 199L53 222Q47 239 55 265L56 284L46 295Q44 301 50 301H70L69 283L75 243L72 218L79 170H80Z',
    shoulder: 'M55 58Q31 55 32 84L45 80Z',
    upperArm: 'M32 84L45 80Q49 103 29 111Q26 102 32 84Z',
    forearm: 'M29 111L41 103Q36 128 21 146L14 143Q19 135 20 123Q22 115 29 111Z',
    chest: 'M80 64Q66 55 55 58L45 80Q51 91 80 85Z',
    abs: 'M45 80Q51 91 80 85V151L56 133Q57 115 45 80ZM63 87Q61 111 66 140M62 101H80M63 115H80M64 128H80',
    back: 'M80 48L73 47L55 58L45 80Q57 107 56 134L80 126ZM55 58L80 87M45 80L80 94L57 125',
    glutes: 'M56 134L80 126V163Q70 172 51 160Z',
    quads: 'M56 133L79 158Q81 181 70 213L54 209Q43 171 56 133ZM56 133Q59 184 70 213',
    hamstrings: 'M51 160Q70 172 79 163L72 207L64 217L53 207Z',
    calfFront: 'M69 221Q81 237 68 267L64 249Z',
    calfBack: 'M54 221L71 221Q81 245 68 260L62 253L54 258Q48 240 54 221ZM62 253L63 224',
  },
  F: {
    hairBehind: 'M64 20Q60 1 80 1Q100 1 96 20Q96 40 102 53Q92 60 86 50H74Q68 60 58 53Q64 40 64 20Z',
    hairTop: 'M65 29Q59 2 80 2Q101 2 95 29Q93 17 84 11Q76 18 67 19Z',
    hairBack: 'M64 20Q60 1 80 1Q100 1 96 20Q96 40 102 53Q92 62 80 62Q68 62 58 53Q64 40 64 20Z',
    skin: 'M80 47H74L66 56L53 60Q39 63 39 83L33 108Q27 115 25 131L18 145L11 152L7 162Q8 165 14 157L11 169Q14 175 17 169L23 157L24 161Q28 162 26 148L40 123L50 97Q53 108 61 117Q59 128 51 141Q44 172 53 201L55 222Q50 240 57 265L58 284L49 295Q47 301 53 301H71L70 283L75 243L73 218L79 170H80Z',
    shoulder: 'M59 59Q38 56 39 83L49 80Z',
    upperArm: 'M39 83L49 80Q51 102 35 110Q32 101 39 83Z',
    forearm: 'M35 110L45 102Q40 127 25 146L19 143Q24 134 26 123Q28 115 35 110Z',
    chest: 'M80 66Q68 56 59 59L49 80Q50 95 64 95Q76 95 80 86Z',
    abs: 'M49 80Q50 95 64 95Q76 95 80 86V151L55 134Q60 126 61 117Q51 104 49 80ZM66 95Q65 118 68 142M65 107H80M65 120H80M66 133H80',
    back: 'M80 48L74 47L59 59L49 80Q51 104 61 117Q60 126 55 134L80 126ZM59 59L80 87M49 80L80 94L61 119',
    glutes: 'M55 134L80 126V165Q68 175 48 160Q49 145 55 134Z',
    quads: 'M55 134L79 158Q81 181 71 213L56 210Q42 171 55 134ZM55 134Q60 184 71 213',
    hamstrings: 'M48 160Q68 175 79 165L73 207L65 217L55 207Z',
    calfFront: 'M70 221Q80 237 69 267L65 249Z',
    calfBack: 'M56 221L72 221Q81 245 69 260L63 253L56 258Q51 240 56 221ZM63 253L64 224',
  },
};

function Body({ front, color, sex, skin = '#E5E7F5', hair = '#BBBFD8', line = '#F0F2FC', onMuscle }: {
  front: boolean; color: (muscle: string) => string; onMuscle?: (muscle: string) => void; sex?: Sex; skin?: string; hair?: string; line?: string;
}) {
  const { profile } = useStore();
  const shape = SHAPES[sex ?? profile.sex ?? 'H'];
  const muscle = (name: string) => ({ fill: color(name), onPress: onMuscle && (() => onMuscle(name)) });
  return (
    <>
      {!!shape.hairBehind && <Path fill={hair} d={shape.hairBehind} />}
      <Path fill={skin} d="M66 23Q60 2 80 4Q100 2 94 23Q101 20 95 31L93 32Q91 41 86 43L87 52H73L74 43Q68 40 67 32L65 31Q59 20 66 23"/>
      <Path fill={hair} d={shape.hairTop}/>
      {front ? (
        <G fill="#949AB9">
          <Circle cx={74} cy={26} r={2.2} />
          <Circle cx={86} cy={26} r={2.2} />
          <Path d="M75 33Q80 35 85 33Q80 41 75 33"/>
        </G>
      ) : <Path fill={hair} d={shape.hairBack} />}
      {[false, true].map(mirror => (
        <G key={String(mirror)} transform={mirror ? 'translate(160 0) scale(-1 1)' : undefined}>
          <Path fill={skin} d={shape.skin} />
          <G stroke={line} strokeWidth={1.1} strokeLinejoin="round">
            <Path {...muscle('Épaules')} d={shape.shoulder} />
            <Path {...muscle(front ? 'Biceps' : 'Triceps')} d={shape.upperArm} />
            <Path {...muscle('Avant-bras')} d={shape.forearm} />
            {front ? (
              <>
                <Path {...muscle('Pectoraux')} d={shape.chest} />
                <Path {...muscle('Abdominaux')} d={shape.abs} />
              </>
            ) : (
              <>
                <Path {...muscle('Dos')} d={shape.back} />
                <Path {...muscle('Fessiers')} d={shape.glutes} />
              </>
            )}
            <Path {...muscle(front ? 'Quadriceps' : 'Ischio-jambiers')} d={front ? shape.quads : shape.hamstrings} />
            <Path {...muscle('Mollets')} d={front ? shape.calfFront : shape.calfBack} />
          </G>
        </G>
      ))}
    </>
  );
}
