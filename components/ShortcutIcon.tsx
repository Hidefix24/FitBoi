import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

const LIGHT = { fill: '#FFF', opacity: 0.42 }, DARK = { fill: '#101426', opacity: 0.36 };
const STAR = 'M24 12.5l3.3 7 7.7 .9-5.7 5.2 1.6 7.6L24 29.4l-6.9 3.8 1.6-7.6-5.7-5.2 7.7-.9Z';

/** Dessins à facettes, même lumière que les plaques de rang : claire en haut à gauche, sombre en bas à droite. */
const DRAWINGS = {
  rangs: c => <>
    <Path d="M24 2 43 9V24Q42 38 24 46 6 38 5 24V9Z" fill={c} />
    <Path d="M24 2 5 9V24H24Z" {...LIGHT} />
    <Path d="M43 24Q42 38 24 46V24Z" {...DARK} />
    <Path d={STAR} fill="#FFF" />
  </>,
  records: c => <>
    <Path d="M13 9H5.5V13Q6 21 15 22M35 9H42.5V13Q42 21 33 22" stroke={c} strokeWidth={4} strokeLinejoin="round" fill="none" />
    <Path d="M20 28H28V38H20Z" fill={c} /><Path d="M20 28H28V38H20Z" {...DARK} />
    <Path d="M12 3H36V16Q35 29 24 31 13 29 12 16Z" fill={c} />
    <Path d="M12 3H19V29Q13 26 12 16Z" {...LIGHT} />
    <Path d="M30 3H36V16Q35 25 30 29Z" {...DARK} />
    <Path d="M14 37H34L38 45H10Z" fill={c} /><Path d="M14 37H24L22 45H10Z" {...LIGHT} />
  </>,
  agenda: c => <>
    <Rect x={4} y={8} width={40} height={37} rx={8} fill={c} />
    <Path d="M12 8H36Q44 8 44 16V19H4V16Q4 8 12 8Z" {...DARK} />
    <Path d="M4 19H24L8 43Q4 41 4 37Z" {...LIGHT} />
    <Rect x={12} y={3} width={5} height={11} rx={2.5} fill="#FFF" /><Rect x={31} y={3} width={5} height={11} rx={2.5} fill="#FFF" />
    <Path d="M15 31.5 21.5 38 34 25.5" stroke="#FFF" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>,
  historique: c => <>
    <Circle cx={24} cy={24} r={21} fill={c} />
    <Path d="M24 3A21 21 0 0 0 3 24H24Z" {...LIGHT} />
    <Path d="M45 24A21 21 0 0 1 24 45V24Z" {...DARK} />
    <Circle cx={24} cy={24} r={14} fill="#1A1625" />
    <Path d="M24 15.5V24L30 28" stroke="#FFF" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>,
  photo: c => <>
    <Path d="M15 11 18 5H30L33 11H38Q45 11 45 18V35Q45 42 38 42H10Q3 42 3 35V18Q3 11 10 11Z" fill={c} />
    <Path d="M15 11 18 5H24V11L8 41.7Q3 41 3 35V18Q3 11 10 11Z" {...LIGHT} />
    <Path d="M45 28V35Q45 42 38 42H24Z" {...DARK} />
    <Circle cx={24} cy={26} r={11} fill="#FFF" /><Circle cx={24} cy={26} r={7.5} fill="#1A1625" /><Circle cx={21.5} cy={23.5} r={2.2} fill="#FFF" />
  </>,
  routines: c => <>
    <Rect x={7} y={6} width={34} height={40} rx={7} fill={c} />
    <Path d="M14 6H24L7 30V13Q7 6 14 6Z" {...LIGHT} />
    <Path d="M41 26V39Q41 46 34 46H22Z" {...DARK} />
    <Rect x={12} y={12} width={24} height={29} rx={3} fill="#FFF" />
    <Rect x={16} y={2} width={16} height={9} rx={4} fill="#1A1625" stroke={c} strokeWidth={2.5} />
    <Path d="M17 20H18M23 20H31M17 27H18M23 27H31M17 34H18M23 34H28" stroke="#5A4A2A" strokeWidth={3.4} strokeLinecap="round" />
  </>,
  exercices: c => (
    <G transform="rotate(-38 24 24)">
      <Rect x={0} y={21} width={48} height={6} rx={3} fill="#FFF" />
      {[[9, 9, 30], [3.5, 14, 20], [32, 9, 30], [37.5, 14, 20]].map(([x, y, h]) => <G key={x}>
        <Rect x={x} y={y} width={7} height={h} rx={2.5} fill={c} />
        <Rect x={x} y={y} width={7} height={h / 2} rx={2.5} {...LIGHT} />
      </G>)}
    </G>
  ),
} satisfies Record<string, (color: string) => ReactNode>;

export function ShortcutIcon({ name, color, size = 42 }: { name: keyof typeof DRAWINGS; color: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48">{DRAWINGS[name](color)}</Svg>;
}
