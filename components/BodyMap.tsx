import Svg, { Circle, G, Path } from 'react-native-svg';
import { useTheme } from '@/constants/useTheme';

interface MuscleRankMap { [muscle: string]: { points: number; display: { tier: { color: string } }; count: number } }

export function BodyMap({ muscleRanks, side, size = 210 }: {
  muscleRanks: MuscleRankMap;
  side: 'front' | 'back';
  size?: number;
}) {
  return (
    <Svg width={size} height={size * 1.9} viewBox="0 0 160 304">
      <Body front={side === 'front'} color={muscle => muscleRanks[muscle]?.display.tier.color ?? '#C8CBE0'} />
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

function Body({ front, color, skin = '#E5E7F5', hair = '#BBBFD8', line = '#F0F2FC' }: {
  front: boolean; color: (muscle: string) => string; skin?: string; hair?: string; line?: string;
}) {
  return (
    <>
      <Path fill={skin} d="M66 23Q60 2 80 4Q100 2 94 23Q101 20 95 31L93 32Q91 41 86 43L87 52H73L74 43Q68 40 67 32L65 31Q59 20 66 23"/>
      <Path fill={hair} d="M65 26Q61 20 65 6L63 3L77 4L75 1Q100 0 95 26L92 27L90 16Q80 13 70 16L68 27Z"/>
      {front ? (
        <G fill="#949AB9">
          <Circle cx={74} cy={26} r={2.2} />
          <Circle cx={86} cy={26} r={2.2} />
          <Path d="M75 33Q80 35 85 33Q80 41 75 33"/>
        </G>
      ) : <Path fill={hair} d="M66 13H94V27Q81 47 66 27Z"/>}
      {[false, true].map(mirror => (
        <G key={String(mirror)} transform={mirror ? 'translate(160 0) scale(-1 1)' : undefined}>
          <Path fill={skin} d="M80 47H73L63 55L47 59Q31 63 32 84L27 108Q20 114 19 131L13 145L6 152L2 162Q3 165 9 157L6 169Q9 176 13 170L19 157L20 162Q24 163 22 148L38 123L48 98L55 120L53 142Q45 173 51 199L53 222Q47 239 55 265L56 284L46 295Q44 301 50 301H70L69 283L75 243L72 218L79 170H80Z"/>
          <G stroke={line} strokeWidth={1.1} strokeLinejoin="round">
            <Path fill={color('Épaules')} d="M55 58Q31 55 32 84L45 80Z"/>
            <Path fill={color(front ? 'Biceps' : 'Triceps')} d="M32 84L45 80Q49 103 29 111Q26 102 32 84Z"/>
            <Path fill={color('Avant-bras')} d="M29 111L41 103Q36 128 21 146L14 143Q19 135 20 123Q22 115 29 111Z"/>
            {front ? (
              <>
                <Path fill={color('Pectoraux')} d="M80 64Q66 55 55 58L45 80Q51 91 80 85Z"/>
                <Path fill={color('Abdominaux')} d="M45 80Q51 91 80 85V151L56 133Q57 115 45 80ZM63 87Q61 111 66 140M62 101H80M63 115H80M64 128H80"/>
              </>
            ) : (
              <>
                <Path fill={color('Dos')} d="M80 48L73 47L55 58L45 80Q57 107 56 134L80 126ZM55 58L80 87M45 80L80 94L57 125"/>
                <Path fill={color('Fessiers')} d="M56 134L80 126V163Q70 172 51 160Z"/>
              </>
            )}
            <Path fill={color(front ? 'Quadriceps' : 'Ischio-jambiers')} d={front
              ? 'M56 133L79 158Q81 181 70 213L54 209Q43 171 56 133ZM56 133Q59 184 70 213'
              : 'M51 160Q70 172 79 163L72 207L64 217L53 207Z'}/>
            <Path fill={color('Mollets')} d={front
              ? 'M69 221Q81 237 68 267L64 249Z'
              : 'M54 221L71 221Q81 245 68 260L62 253L54 258Q48 240 54 221ZM62 253L63 224'}/>
          </G>
        </G>
      ))}
    </>
  );
}
