import { useState } from 'react';
import { ScrollView, View, Text, Pressable, Modal, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Font, Type } from '@/constants/theme';
import { BackButton } from '@/components/ui/kit';
import { computeStreak, formatKg, formatVolume, personalRecords, shortDate } from '@/constants/gamification';
import { useTheme } from '@/constants/useTheme';
import { useHaptics } from '@/constants/useHaptics';
import { useStore } from '@/constants/store';
import { MUSCLE_COLORS, type Workout } from '@/constants/mockData';
import Svg, { Polygon, Line, Circle, Text as SvgText, Path, Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { WorkoutCalendar } from '@/components/WorkoutCalendar';

const { width: SW } = Dimensions.get('window');

function estimate1RM(weight: number, reps: number) {
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

function ProgressionChart({ workouts, exerciseName, period }: { workouts: Workout[]; exerciseName: string; period: '1m'|'3m'|'6m'|'all' }) {
  const FORGE = useTheme();
  const W = SW - 66; const H = 210; // marges de la page, de la carte et bordure
  const PAD = { t: 24, b: 44, l: 36, r: 18 };

  const cutoff = new Date();
  if (period === '1m') cutoff.setMonth(cutoff.getMonth()-1);
  else if (period === '3m') cutoff.setMonth(cutoff.getMonth()-3);
  else if (period === '6m') cutoff.setMonth(cutoff.getMonth()-6);
  else cutoff.setFullYear(2000);

  const pts: { date: Date; val: number }[] = [];
  for (const w of [...workouts].reverse()) {
    const d = new Date(w.date+'T12:00:00');
    if (d < cutoff) continue;
    for (const e of w.exercises) {
      if (e.name !== exerciseName) continue;
      const best = e.sets.reduce((b,s) => { const v=estimate1RM(s.weight,s.reps); return v>b?v:b; }, 0);
      if (best > 0) pts.push({ date: d, val: best });
    }
  }

  if (pts.length === 0) return (
    <View style={{ height: 80, alignItems:'center', justifyContent:'center', gap:6 }}>
      <Ionicons name="bar-chart-outline" size={24} color={FORGE.text3} />
      <Text style={{ color: FORGE.text3, fontFamily: Font.medium, fontSize:12 }}>Pas encore de données pour cette période</Text>
    </View>
  );

  const latest = pts[pts.length-1];
  const bestIdx = pts.reduce((bi,p,i)=>p.val>pts[bi].val?i:bi, 0);
  const delta = latest.val - pts[0].val;

  // Y-axis nice ticks
  const rawMin = Math.min(...pts.map(p=>p.val));
  const rawMax = Math.max(...pts.map(p=>p.val));
  const range = rawMax - rawMin || 10;
  const roughStep = range / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(roughStep, 0.1))));
  const step = Math.max(1, ([1,2,2.5,5,10].map(n=>n*mag).find(n=>roughStep<=n) ?? mag*10));
  const yMin = Math.floor(rawMin/step)*step;
  const yMax = Math.ceil(rawMax/step)*step + step;
  const yTicks: number[] = [];
  for (let v=yMin; v<=yMax+0.01; v+=step) yTicks.push(Math.round(v));

  const plotW = W-PAD.l-PAD.r; const plotH = H-PAD.t-PAD.b;
  const minT = pts[0].date.getTime(); const maxT = pts[pts.length-1].date.getTime();
  const cx = (t:number) => PAD.l+(maxT===minT?plotW/2:((t-minT)/(maxT-minT))*plotW);
  const cy = (v:number) => PAD.t+(1-(v-yMin)/(yMax-yMin))*plotH;

  const lineD = pts.map((p,i)=>`${i===0?'M':'L'}${cx(p.date.getTime()).toFixed(1)},${cy(p.val).toFixed(1)}`).join(' ');
  const fillD = lineD+` L${cx(pts[pts.length-1].date.getTime()).toFixed(1)},${(PAD.t+plotH).toFixed(1)} L${cx(pts[0].date.getTime()).toFixed(1)},${(PAD.t+plotH).toFixed(1)} Z`;

  const N = pts.length;
  const xIdxs = N<=5 ? pts.map((_,i)=>i) : [0,Math.round(N*.25),Math.round(N*.5),Math.round(N*.75),N-1];
  const latestCx = cx(latest.date.getTime());
  const bestCx = cx(pts[bestIdx].date.getTime());

  const clampX = (x:number) => Math.max(PAD.l+14, Math.min(W-PAD.r-14, x));
  const clampY = (y:number) => Math.max(PAD.t+10, y-10);

  return (
    <View>
      {/* Stats header */}
      <View style={{ flexDirection:'row', gap:8, marginBottom:14 }}>
        <View style={{ flex:1, backgroundColor:`${FORGE.accent}18`, borderRadius:10, padding:10, alignItems:'center' }}>
          <Text style={{ fontFamily: Font.medium, fontSize:11, color:FORGE.text3, marginBottom:3 }}>1RM actuel</Text>
          <Text style={{ fontSize:20, fontFamily: Font.black, color:FORGE.accent, letterSpacing:-0.5 }}>{latest.val} <Text style={{fontFamily: Font.medium, fontSize:12}}>kg</Text></Text>
        </View>
        <View style={{ flex:1, backgroundColor:delta>=0?`${FORGE.success}15`:'rgba(255,92,108,0.12)', borderRadius:10, padding:10, alignItems:'center' }}>
          <Text style={{ fontFamily: Font.medium, fontSize:11, color:FORGE.text3, marginBottom:3 }}>Progression</Text>
          <Text style={{ fontSize:20, fontFamily: Font.black, color:delta>=0?FORGE.success:FORGE.danger, letterSpacing:-0.5 }}>
            {delta>=0?'+':''}{delta} <Text style={{fontFamily: Font.medium, fontSize:12}}>kg</Text>
          </Text>
        </View>
        <View style={{ flex:1, backgroundColor:`${FORGE.amber}15`, borderRadius:10, padding:10, alignItems:'center' }}>
          <Text style={{ fontFamily: Font.medium, fontSize:11, color:FORGE.text3, marginBottom:3 }}>Record</Text>
          <Text style={{ fontSize:20, fontFamily: Font.black, color:FORGE.amber, letterSpacing:-0.5 }}>{pts[bestIdx].val} <Text style={{fontFamily: Font.medium, fontSize:12}}>kg</Text></Text>
        </View>
      </View>

      <Svg width={W} height={H}>
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={FORGE.accent} stopOpacity="0.38"/>
            <Stop offset="1" stopColor={FORGE.accent} stopOpacity="0"/>
          </LinearGradient>
        </Defs>

        {/* Y grid + labels */}
        {yTicks.map(v=><Line key={`gy${v}`} x1={PAD.l} y1={cy(v)} x2={W-PAD.r} y2={cy(v)} stroke="rgba(255,255,255,0.07)" strokeWidth={1}/>)}
        {yTicks.map(v=><SvgText key={`ly${v}`} x={PAD.l-6} y={cy(v)+4} fontSize={11} fontFamily={Font.medium} fill="rgba(255,255,255,0.4)" textAnchor="end">{v}</SvgText>)}

        {/* Area + line */}
        <Path d={fillD} fill="url(#g)"/>
        <Path d={lineD} fill="none" stroke={FORGE.accent} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>

        {/* All dots */}
        {pts.map((p,i)=><Circle key={i} cx={cx(p.date.getTime())} cy={cy(p.val)} r={3} fill={FORGE.accent} stroke={FORGE.bg2} strokeWidth={1.5}/>)}

        {/* Best annotation (amber) — only if not latest */}
        {bestIdx!==pts.length-1&&<Circle cx={bestCx} cy={cy(pts[bestIdx].val)} r={5.5} fill={FORGE.amber} stroke={FORGE.bg2} strokeWidth={2}/>}
        {bestIdx!==pts.length-1&&<SvgText x={clampX(bestCx)} y={clampY(cy(pts[bestIdx].val))} fontSize={11} fontFamily={Font.bold} fill={FORGE.amber} textAnchor="middle">{pts[bestIdx].val}</SvgText>}

        {/* Latest annotation (purple) */}
        <Circle cx={latestCx} cy={cy(latest.val)} r={5.5} fill={FORGE.accent} stroke="#FFF" strokeWidth={2}/>
        <SvgText x={clampX(latestCx)} y={clampY(cy(latest.val))} fontSize={11} fontFamily={Font.bold} fill={FORGE.accentTint} textAnchor="middle">{latest.val}</SvgText>

        {/* X axis dates */}
        {xIdxs.map(i=>{
          const p=pts[i];
          return <SvgText key={`x${i}`} x={cx(p.date.getTime())} y={H-6} fontSize={11} fontFamily={Font.medium} fill="rgba(255,255,255,0.45)" textAnchor="middle">{`${p.date.getDate()}/${p.date.getMonth()+1}`}</SvgText>;
        })}
      </Svg>

      {/* Legend */}
      <View style={{ flexDirection:'row', gap:16, marginTop:6, paddingHorizontal:4 }}>
        <View style={{ flexDirection:'row', alignItems:'center', gap:5 }}>
          <View style={{ width:10, height:10, borderRadius:5, backgroundColor:FORGE.accent, borderWidth:2, borderColor:'#FFF' }}/>
          <Text style={{ fontFamily: Font.medium, fontSize:11, color:FORGE.text3 }}>Actuel</Text>
        </View>
        {bestIdx!==pts.length-1&&<View style={{ flexDirection:'row', alignItems:'center', gap:5 }}>
          <View style={{ width:10, height:10, borderRadius:5, backgroundColor:FORGE.amber }}/>
          <Text style={{ fontFamily: Font.medium, fontSize:11, color:FORGE.text3 }}>Record</Text>
        </View>}
        <Text style={{ fontFamily: Font.medium, fontSize:11, color:FORGE.text3, marginLeft:'auto' }}>{pts.length} séance{pts.length>1?'s':''}</Text>
      </View>
    </View>
  );
}

const FUNNY_QUOTES = [
  "\"Juste un dernier set.\" — Moi, il y a 45 minutes.",
  "Je ne suis pas accro à la salle. Je pourrais arrêter. Demain peut-être.",
  "Mon médecin m'a dit de bouger plus. J'ai ajouté un set.",
  "Mon chiropracteur me connaît par mon prénom. On est proches.",
  "Le lundi c'est chest day. Le mardi aussi. Mercredi on improvisera.",
  "Je soulève pour impressionner qui ? Personne. C'est ça le problème.",
  "Les courbatures c'est le son des muscles qui poussent.",
  "Légèrement accro à la créatine depuis quelques années.",
  "J'ai pas raté de séance. C'est la séance qui m'a raté.",
  "Mon coach dit 'une de plus'. On est à la 17ème.",
  "Dormir 8h, c'est pour les faibles. (Je dors 8h.)",
  "La salle est mon psy. Sauf que ça fait moins mal au portefeuille.",
  "Quelqu'un dans ce vestiaire prend la même photo depuis 3 ans.",
  "La prochaine séance sera la bonne. Comme la précédente.",
  "Cardio : le mot que j'aime prononcer en pensant à autre chose.",
  "Mon body fat : mystère total. Mon PR au développé : mémorisé à la décimale.",
  "\"Je fais une séance courte aujourd'hui.\" — 2h15 plus tard.",
  "Objectif de l'année : visibles avant l'été. Quel été ? On verra.",
  "Mon split PPL a été réécrit tellement de fois qu'il a son propre historique git.",
  "Aller à la salle un dimanche, c'est un acte de foi.",
];

const PROG_MUSCLE_ORDER = [
  'Pectoraux', 'Épaules', 'Triceps',
  'Dos', 'Biceps',
  'Abdominaux',
  'Quadriceps', 'Fessiers', 'Ischio-jambiers', 'Mollets',
];

function fmt(date: string) {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

function getAvgPerWeek(workouts: Workout[]): string {
  if (!workouts.length) return '0';
  const first = new Date(workouts[workouts.length - 1].date + 'T12:00:00');
  const weeks = Math.max(1, (Date.now() - first.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return (workouts.length / weeks).toFixed(1).replace('.', ',');
}

function RadarChart({ data, forgeBg2, forgeAccent }: {
  data: [string, number][];
  forgeBg2: string;
  forgeAccent: string;
}) {
  const N = data.length;
  if (N < 3) return null;

  const SIZE = 320, HEIGHT = 230;
  const CX = SIZE / 2, CY = HEIGHT / 2;
  const R = 84;
  const maxVal = data[0]?.[1] ?? 1;

  const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i / N);
  const pt = (r: number, i: number) => ({ x: CX + r * Math.cos(angle(i)), y: CY + r * Math.sin(angle(i)) });

  const gridPts = (scale: number) =>
    Array.from({ length: N }, (_, i) => { const p = pt(R * scale, i); return `${p.x},${p.y}`; }).join(' ');

  const dataPts = data.map(([muscle, count], i) => {
    const r = maxVal > 0 ? (count / maxVal) * R : 0;
    return { ...pt(r, i), color: MUSCLE_COLORS[muscle] ?? forgeAccent };
  });
  const dataPolygon = dataPts.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <Svg width={SIZE} height={HEIGHT}>
      {([0.33, 0.66, 1] as const).map(s => (
        <Polygon key={s} points={gridPts(s)} fill="none" stroke="rgba(172,139,239,0.2)" strokeWidth={1} strokeDasharray={s < 1 ? '4,4' : undefined} />
      ))}
      {Array.from({ length: N }, (_, i) => {
        const p = pt(R, i);
        return <Line key={i} x1={CX} y1={CY} x2={p.x} y2={p.y} stroke="rgba(172,139,239,0.15)" strokeWidth={1} />;
      })}
      <Polygon points={dataPolygon} fill="rgba(172,139,239,0.2)" stroke={forgeAccent} strokeWidth={2} />
      {dataPts.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={5} fill={p.color} stroke={forgeBg2} strokeWidth={1.5} />
      ))}
      {data.map(([muscle], i) => {
        const a = angle(i);
        const lp = pt(R + 12, i);
        const anchor = Math.abs(Math.cos(a)) < 0.15 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
        return (
          <SvgText key={i} x={lp.x} y={lp.y + 4} fontSize={11} fontFamily={Font.bold} fill="rgba(255,255,255,0.6)" textAnchor={anchor}>
            {muscle === 'Ischio-jambiers' ? 'Ischios' : muscle}
          </SvgText>
        );
      })}
    </Svg>
  );
}

function PieChart({ data }: { data: [string, number][] }) {
  const FORGE = useTheme();
  const total = data.reduce((s, [, v]) => s + v, 0);
  if (total === 0 || data.length < 2) return null;
  const SIZE = 240; const CX = SIZE / 2; const CY = SIZE / 2; const R = 88; const RI = 48;
  let a = -Math.PI / 2;
  const segs = data.map(([muscle, count]) => {
    const pct = count / total; const sa = a; const ea = a + pct * 2 * Math.PI; a = ea;
    const lf = pct > 0.5 ? 1 : 0;
    const mk = (r: number, ang: number) => ({ x: CX + r * Math.cos(ang), y: CY + r * Math.sin(ang) });
    const o = mk(R, sa); const e = mk(R, ea); const oi = mk(RI, sa); const ei = mk(RI, ea);
    const d = `M${o.x} ${o.y} A${R} ${R} 0 ${lf} 1 ${e.x} ${e.y} L${ei.x} ${ei.y} A${RI} ${RI} 0 ${lf} 0 ${oi.x} ${oi.y} Z`;
    return { muscle, d, color: MUSCLE_COLORS[muscle] ?? FORGE.accent };
  });
  return (
    <Svg width={SIZE} height={SIZE}>
      {segs.map(s => <Path key={s.muscle} d={s.d} fill={s.color} stroke={FORGE.bg2} strokeWidth={2} />)}
    </Svg>
  );
}

function BarChart({ data }: { data: [string, number][] }) {
  const FORGE = useTheme();
  const W = SW - 64; const H = 180;
  const PAD = { t: 12, b: 32, l: 6, r: 6 };
  const maxV = data[0]?.[1] ?? 1; const n = data.length;
  const barW = Math.min(30, (W - PAD.l - PAD.r) / n - 4);
  const spacing = (W - PAD.l - PAD.r - barW * n) / (n + 1);
  return (
    <Svg width={W} height={H}>
      {data.flatMap(([muscle, count], i) => {
        const color = MUSCLE_COLORS[muscle] ?? FORGE.accent;
        const barH = Math.max(4, maxV > 0 ? ((count / maxV) * (H - PAD.t - PAD.b)) : 4);
        const x = PAD.l + spacing * (i + 1) + barW * i;
        const y = H - PAD.b - barH;
        const lbl = muscle.slice(0, 3).toUpperCase();
        return [
          <Rect key={`b${i}`} x={x} y={y} width={barW} height={barH} rx={5} fill={color} fillOpacity={0.85} />,
          <SvgText key={`l${i}`} x={x + barW / 2} y={H - PAD.b + 14} fontSize={11} fontFamily={Font.medium} fill="rgba(255,255,255,0.5)" textAnchor="middle">{lbl}</SvgText>,
        ];
      })}
    </Svg>
  );
}

export default function ProfilScreen() {
  const FORGE = useTheme();
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const { workouts } = useStore();
  const [showCalendar, setShowCalendar] = useState(false);
  const [tab, setTab] = useState<'synthese'|'stats'|'progression'>('synthese');
  const [progExercise, setProgExercise] = useState<string>('');
  const [progPeriod, setProgPeriod] = useState<'1m'|'3m'|'6m'|'all'>('3m');
  const [showExPicker, setShowExPicker] = useState(false);
  const [openPickerMuscles, setOpenPickerMuscles] = useState<Set<string>>(new Set());
  const [statsChartType, setStatsChartType] = useState<'radar'|'pie'|'bar'>('radar');

  const [quote] = useState(() => FUNNY_QUOTES[Math.floor(Math.random() * FUNNY_QUOTES.length)]);

  const totalSessions = workouts.length;
  const totalVolume   = workouts.reduce((acc, w) =>
    acc + w.exercises.reduce((a, e) => a + e.sets.reduce((s, st) => s + st.weight * st.reps, 0), 0), 0);
  const totalDuration = workouts.reduce((acc, w) => acc + w.duration, 0);
  const avgDuration   = totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0;
  const avgVolume     = totalSessions > 0 ? Math.round(totalVolume / totalSessions) : 0;
  const streak        = computeStreak(workouts).current;
  const avgPerWeek    = getAvgPerWeek(workouts);
  const totalPRs      = personalRecords(workouts).length;

  const muscleCounts: Record<string, number> = {};
  for (const w of workouts) {
    for (const e of w.exercises) {
      muscleCounts[e.muscle] = (muscleCounts[e.muscle] ?? 0) + e.sets.length;
    }
  }
  const totalSeries   = Object.values(muscleCounts).reduce((s, c) => s + c, 0);
  const sortedMuscles = Object.entries(muscleCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const radarMuscles = sortedMuscles.slice(0, 6);

  const prs: { exercise: string; weight: number; reps: number; date: string }[] = [];
  for (const w of [...workouts].reverse()) {
    for (const e of w.exercises) {
      for (const s of e.sets) {
        if (s.isNewPR) prs.push({ exercise: e.name, weight: s.weight, reps: s.reps, date: w.date });
      }
    }
  }
  const lastPRs = prs.slice(-5).reverse();

  const exerciseCounts: Record<string, number> = {};
  for (const w of workouts) for (const e of w.exercises)
    exerciseCounts[e.name] = (exerciseCounts[e.name] ?? 0) + e.sets.length;
  const mostTrainedExercise = Object.entries(exerciseCounts).sort((a, b) => b[1] - a[1])[0];
  const avgSetsPerSession = totalSessions > 0 ? Math.round(totalSeries / totalSessions) : 0;
  const weekMap: Record<string, number> = {};
  for (const w of workouts) {
    const d = new Date(w.date + 'T12:00:00');
    const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = mon.toISOString().split('T')[0];
    weekMap[k] = (weekMap[k] ?? 0) + 1;
  }
  const bestWeekCount = Object.values(weekMap).reduce((a, b) => Math.max(a, b), 0);

  const CARD = {
    backgroundColor: FORGE.bg2, borderRadius: 14,
    borderWidth: 1, borderColor: FORGE.border,
    padding: 14, marginBottom: 12,
  } as const;

  const statCards = [
    { label: 'Séances',    value: String(totalSessions),  icon: 'calendar-outline' as const,    color: FORGE.accent },
    { label: 'Volume',     value: formatVolume(totalVolume), icon: 'barbell-outline' as const, color: FORGE.cyan },
    { label: 'Records',    value: String(totalPRs),       icon: 'trophy-outline' as const,      color: FORGE.amber },
    { label: 'Séances / sem.',  value: avgPerWeek,             icon: 'trending-up-outline' as const, color: FORGE.success },
    { label: 'Série',      value: `${streak} j`,          icon: 'flame-outline' as const,       color: FORGE.orange },
    { label: 'Durée moy.', value: avgDuration ? `${avgDuration} min` : '—', icon: 'time-outline' as const, color: FORGE.text2 },
  ];

  // Progression tab data
  const allExNames = [...new Set(workouts.flatMap(w=>w.exercises.map(e=>e.name)))];
  const curExName = progExercise || allExNames[0] || '';
  const best1RMByEx = allExNames.map(name => {
    let best = 0; let muscle = '';
    for (const w of workouts) for (const e of w.exercises) if (e.name===name) {
      if (!muscle) muscle = e.muscle;
      for (const s of e.sets) { const v=estimate1RM(s.weight,s.reps); if(v>best) best=v; }
    }
    return { name, val: best, muscle };
  }).filter(x=>x.val>0).sort((a,b)=>b.val-a.val);

  const pickerGrouped = best1RMByEx.reduce<Record<string, typeof best1RMByEx>>((acc, ex) => {
    const m = ex.muscle || 'Autre';
    if (!acc[m]) acc[m] = [];
    acc[m].push(ex);
    return acc;
  }, {});
  const pickerMuscleKeys = [
    ...PROG_MUSCLE_ORDER.filter(m => pickerGrouped[m]),
    ...Object.keys(pickerGrouped).filter(m => !PROG_MUSCLE_ORDER.includes(m)).sort(),
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: FORGE.bg }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: insets.top + 16 }}>
        <BackButton onPress={() => { haptic.selection(); router.navigate('/progres'); }} />
        <View style={{ flex: 1 }}>
          <Text style={Type.title}>Analyse</Text>
          {totalSessions > 0 && (
            <Text style={Type.body}>{totalSessions} séance{totalSessions > 1 ? 's' : ''} depuis le {fmt(workouts[workouts.length - 1].date)}</Text>
          )}
        </View>
      </View>

      {/* ── Tab Bar ── */}
      <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 14, marginBottom: 4, backgroundColor: FORGE.bg2, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: FORGE.border }}>
        {(['synthese','stats','progression'] as const).map(t => {
          const labels: Record<string,string> = { synthese: 'Synthèse', stats: 'Statistiques', progression: 'Progression' };
          return (
            <Pressable key={t} onPress={() => { haptic.selection(); setTab(t); }} accessibilityRole="tab" accessibilityState={{ selected: tab === t }}
              style={{ flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: 10, alignItems: 'center', backgroundColor: tab===t ? FORGE.accentFill : 'transparent' }}>
              <Text style={{ fontSize: 12, fontFamily: Font.bold, color: tab===t ? FORGE.onAccentFill : FORGE.text3 }}>{labels[t]}</Text>
            </Pressable>
          );
        })}
      </View>

      {workouts.length === 0 ? (
        <View style={{ alignItems: 'center', paddingTop: 60, gap: 12, paddingHorizontal: 40 }}>
          <Ionicons name="barbell-outline" size={52} color={FORGE.accent} />
          <Text style={{ fontSize: 18, fontFamily: Font.bold, color: FORGE.text1, textAlign: 'center' }}>Commence ta première séance</Text>
          <Text style={{ fontFamily: Font.medium, fontSize: 14, color: FORGE.text2, textAlign: 'center', lineHeight: 20 }}>Tes statistiques s’afficheront ici une fois ta première séance terminée.</Text>
        </View>
      ) : tab === 'progression' ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <Text style={{ ...Type.headline }}>Progression</Text>
            <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>{best1RMByEx.length} exercice{best1RMByEx.length !== 1 ? 's' : ''}</Text>
          </View>
          {/* Exercise picker */}
          <Pressable onPress={() => setShowExPicker(true)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', backgroundColor: FORGE.bg2, borderRadius: 14, borderWidth: 1.5, borderColor: curExName ? FORGE.accent : FORGE.border, padding: 14, gap: 10, marginBottom: 16, opacity: pressed ? 0.85 : 1 })}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginBottom: 3 }}>Exercice sélectionné</Text>
              <Text style={{ fontSize: 15, fontFamily: Font.bold, color: curExName ? FORGE.text1 : FORGE.text3 }} numberOfLines={1}>
                {curExName || 'Choisir un exercice…'}
              </Text>
            </View>
            {curExName ? (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginBottom: 2 }}>1RM est.</Text>
                <Text style={{ fontSize: 16, fontFamily: Font.extrabold, color: FORGE.accent }}>
                  {best1RMByEx.find(e => e.name === curExName)?.val ?? '—'} kg
                </Text>
              </View>
            ) : null}
            <Ionicons name="chevron-down" size={18} color={curExName ? FORGE.accent : FORGE.text3} />
          </Pressable>
          {/* Period selector */}
          {curExName ? (
            <View style={{ backgroundColor: FORGE.bg2, borderRadius: 16, borderWidth: 1, borderColor: FORGE.border, padding: 16 }}>
              <View style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(['1m','3m','6m','all'] as const).map(p => (
                    <Pressable key={p} onPress={() => setProgPeriod(p)} accessibilityRole="button" accessibilityState={{ selected: progPeriod === p }} hitSlop={{ top: 8, bottom: 8 }}
                      style={{ flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: progPeriod===p ? FORGE.accentFill : FORGE.bg3 }}>
                      <Text style={{ fontSize: 11, fontFamily: Font.bold, color: progPeriod===p ? FORGE.onAccentFill : FORGE.text3 }}>{p==='all'?'Tout':p}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <ProgressionChart workouts={workouts} exerciseName={curExName} period={progPeriod} />
            </View>
          ) : (
            <View style={{ backgroundColor: FORGE.bg2, borderRadius: 16, borderWidth: 1, borderColor: FORGE.border, padding: 24, alignItems: 'center' }}>
              <Text style={Type.body}>Entraîne-toi pour voir ta progression</Text>
            </View>
          )}
        </View>
      ) : tab === 'stats' ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          {/* Chart type tabs */}
          <Text style={{ ...Type.headline, marginBottom: 12 }}>Équilibre musculaire</Text>
          <View style={{ flexDirection: 'row', backgroundColor: FORGE.bg2, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: FORGE.border, marginBottom: 14 }}>
            {(['radar','pie','bar'] as const).map((type, i) => {
              const labels = ['Hexagone','Camembert','Bâtons'];
              return (
                <Pressable key={type} onPress={() => { haptic.selection(); setStatsChartType(type); }} accessibilityRole="button" accessibilityState={{ selected: statsChartType === type }}
                  style={{ flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: 8, alignItems: 'center', backgroundColor: statsChartType===type ? FORGE.accentFill : 'transparent' }}>
                  <Text style={{ fontSize: 12, fontFamily: Font.bold, color: statsChartType===type ? FORGE.onAccentFill : FORGE.text3 }}>{labels[i]}</Text>
                </Pressable>
              );
            })}
          </View>
          {radarMuscles.length >= 3 ? (
            <View style={{ ...CARD, alignItems: 'center', paddingVertical: 10 }}>
              {statsChartType === 'radar' && <RadarChart data={radarMuscles} forgeBg2={FORGE.bg2} forgeAccent={FORGE.accent} />}
              {statsChartType === 'pie' && <PieChart data={radarMuscles} />}
              {statsChartType === 'bar' && <BarChart data={sortedMuscles} />}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 4, marginTop: 6, alignSelf: 'flex-start' }}>
                {(statsChartType === 'bar' ? sortedMuscles : radarMuscles).map(([muscle, count]) => {
                  const color = MUSCLE_COLORS[muscle] ?? FORGE.accent;
                  const pct = totalSeries > 0 ? Math.round((count / totalSeries) * 100) : 0;
                  return (
                    <View key={muscle} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
                      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3 }}>{muscle} <Text style={{ color: FORGE.text2, fontFamily: Font.bold }}>{pct}%</Text></Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={{ ...CARD, alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, textAlign: 'center' }}>Entraîne au moins 3 groupes musculaires pour voir la répartition.</Text>
            </View>
          )}
          {/* Volume par muscle */}
          <Text style={{ ...Type.headline, marginBottom: 10, marginTop: 8 }}>Répartition du volume</Text>
          <View style={{ ...CARD, gap: 10 }}>
            {sortedMuscles.map(([muscle, count]) => {
              const color = MUSCLE_COLORS[muscle] ?? FORGE.accent;
              const pct = totalSeries > 0 ? Math.round((count / totalSeries) * 100) : 0;
              return (
                <View key={muscle}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                      <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text2 }}>{muscle}</Text>
                    </View>
                    <Text style={{ fontSize: 12, fontFamily: Font.bold, color: FORGE.text1 }}>{pct}%</Text>
                  </View>
                  <View style={{ height: 5, backgroundColor: FORGE.bg3, borderRadius: 3 }}>
                    <View style={{ height: 5, width: `${pct}%`, backgroundColor: color, borderRadius: 3 }} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          {/* Quote du jour */}
          <View style={{
            ...CARD,
            flexDirection: 'row', alignItems: 'flex-start', gap: 10,
            backgroundColor: FORGE.accentDim, borderColor: 'rgba(172,139,239,0.2)',
          }}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={FORGE.accent} />
            <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 13, color: FORGE.text2, fontStyle: 'italic', lineHeight: 19 }}>
              {quote}
            </Text>
          </View>

          {/* Stats grid 2×3 */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {statCards.map(c => {
              const tap = c.label === 'Séances'   ? () => { haptic.selection(); router.push('/(tabs)/seance'); }
                : c.label === 'Records' ? () => { haptic.selection(); router.push('/prs'); }
                : c.label === 'Série' ? () => { haptic.selection(); setShowCalendar(true); }
                : undefined;
              const base = { flexBasis: '30%' as const, flexGrow: 1, backgroundColor: FORGE.bg2, borderRadius: 12, borderWidth: 1, padding: 12, alignItems: 'center' as const, gap: 5 as const, minHeight: 82 };
              return tap ? (
                <Pressable key={c.label} onPress={tap} style={({ pressed }) => ({ ...base, borderColor: FORGE.border2, opacity: pressed ? 0.7 : 1 })}>
                  <Ionicons name={c.icon} size={18} color={c.color} />
                  <Text style={{ fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1 }}>{c.value}</Text>
                  <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, textAlign: 'center', }}>{c.label}</Text>
                  <Ionicons name="chevron-forward" size={9} color={FORGE.text3} style={{ position: 'absolute', top: 8, right: 8 }} />
                </Pressable>
              ) : (
                <View key={c.label} style={{ ...base, borderColor: FORGE.border }}>
                  <Ionicons name={c.icon} size={18} color={c.color} />
                  <Text style={{ fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1 }}>{c.value}</Text>
                  <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, textAlign: 'center', }}>{c.label}</Text>
                </View>
              );
            })}
          </View>

          {/* Extra stats: Temps total · Séries · Meilleure semaine */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {([
              { icon: 'time-outline' as const, label: 'Temps total', value: totalDuration >= 60 ? `${Math.floor(totalDuration / 60)} h ${String(totalDuration % 60).padStart(2, '0')}` : `${totalDuration} min`, color: FORGE.accent },
              { icon: 'layers-outline' as const, label: 'Séries', value: String(totalSeries), color: FORGE.cyan },
              { icon: 'trophy-outline' as const, label: 'Max / sem.', value: String(bestWeekCount), color: FORGE.amber },
            ]).map(s => (
              <View key={s.label} style={{ flex: 1, backgroundColor: FORGE.bg2, borderRadius: 12, borderWidth: 1, borderColor: FORGE.border, padding: 12, alignItems: 'center', gap: 5, minHeight: 82 }}>
                <Ionicons name={s.icon} size={18} color={s.color} />
                <Text style={{ fontSize: 18, fontFamily: Font.extrabold, color: FORGE.text1 }}>{s.value}</Text>
                <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, textAlign: 'center', }}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Exercice favori + Muscle principal */}
          <View style={{ ...CARD, marginBottom: 12, gap: 0 }}>
            {([
              { icon: 'barbell-outline' as const, label: 'Exercice favori', value: mostTrainedExercise?.[0] ?? '—', color: FORGE.accent },
              { icon: 'body-outline' as const, label: 'Muscle principal', value: sortedMuscles[0]?.[0] ?? '—', color: FORGE.success },
              { icon: 'layers-outline' as const, label: 'Séries par séance', value: String(avgSetsPerSession), color: FORGE.cyan },
            ]).map((item, i, arr) => (
              <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: FORGE.border }}>
                <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: `${item.color}18`, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={item.icon} size={15} color={item.color} />
                </View>
                <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 13, color: FORGE.text2 }}>{item.label}</Text>
                <Text style={{ fontSize: 13, fontFamily: Font.bold, color: FORGE.text1 }}>{item.value}</Text>
              </View>
            ))}
          </View>

          {/* Volume moyen par séance */}
          <View style={{
            ...CARD, flexDirection: 'row', alignItems: 'center', gap: 12,
            backgroundColor: `${FORGE.cyan}12`, borderColor: `${FORGE.cyan}30`,
          }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: `${FORGE.cyan}20`, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="analytics-outline" size={20} color={FORGE.cyan} />
            </View>
            <View>
              <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginBottom: 2 }}>Volume moyen / séance</Text>
              <Text style={{ fontSize: 22, fontFamily: Font.black, color: FORGE.cyan, letterSpacing: -0.5 }}>
                {formatVolume(avgVolume)}
              </Text>
            </View>
          </View>


          {/* PRs */}
          {lastPRs.length > 0 && (
            <>
              <Text style={{ ...Type.headline, marginBottom: 10, marginTop: 4 }}>
                Derniers records battus
              </Text>
              <View style={{ ...CARD, gap: 8 }}>
                {lastPRs.map((pr, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name="trophy-outline" size={14} color={FORGE.amber} />
                      <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text1 }}>{pr.exercise}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 13, fontFamily: Font.bold, color: FORGE.amber }}>{formatKg(pr.weight)} × {pr.reps}</Text>
                      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3 }}>{shortDate(pr.date)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

        </View>
      )}

      {/* ── Exercise Picker Modal ── */}
      <Modal visible={showExPicker} animationType="slide" transparent onRequestClose={() => setShowExPicker(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' }} onPress={() => setShowExPicker(false)}>
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: FORGE.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: insets.bottom + 16, maxHeight: '72%' }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginTop: 12, marginBottom: 14 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 }}>
              <Text style={{ flex: 1, fontSize: 17, fontFamily: Font.extrabold, color: FORGE.text1 }}>Choisir un exercice</Text>
              <Pressable onPress={() => setShowExPicker(false)} hitSlop={12} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={16} color={FORGE.text2} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}>
              {pickerMuscleKeys.map(muscle => {
                const color = MUSCLE_COLORS[muscle] ?? FORGE.accent;
                const exs = pickerGrouped[muscle];
                const isOpen = openPickerMuscles.has(muscle);
                return (
                  <View key={muscle} style={{ marginBottom: 4 }}>
                    <Pressable
                      onPress={() => setOpenPickerMuscles(prev => { const next = new Set(prev); next.has(muscle) ? next.delete(muscle) : next.add(muscle); return next; })}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, backgroundColor: pressed ? `${color}20` : `${color}12`, marginBottom: isOpen ? 3 : 0 })}
                    >
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                      <Text style={{ flex: 1, fontSize: 12, fontFamily: Font.extrabold, color, }}>{muscle}</Text>
                      <Text style={{ fontSize: 11, color: `${color}AA`, fontFamily: Font.semibold }}>{exs.length}</Text>
                      <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} color={color} />
                    </Pressable>
                    {isOpen && (
                      <View style={{ borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: FORGE.border }}>
                        {exs.map((ex, i) => (
                          <Pressable key={ex.name} onPress={() => { haptic.selection(); setProgExercise(ex.name); setShowExPicker(false); }}
                            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 14, borderBottomWidth: i < exs.length - 1 ? 1 : 0, borderBottomColor: FORGE.border, backgroundColor: ex.name === curExName ? `${color}18` : pressed ? FORGE.bg3 : FORGE.bg2, opacity: pressed ? 0.8 : 1 })}>
                            <View style={{ width: 3, height: 30, borderRadius: 2, backgroundColor: ex.name === curExName ? color : FORGE.border2, marginRight: 12 }} />
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 14, fontFamily: ex.name === curExName ? Font.bold : Font.medium, color: ex.name === curExName ? color : FORGE.text1 }}>{ex.name}</Text>
                              <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 1 }}>1RM est. — {ex.val} kg</Text>
                            </View>
                            {ex.name === curExName && <Ionicons name="checkmark-circle" size={18} color={color} />}
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
              {best1RMByEx.length === 0 && (
                <Text style={{ color: FORGE.text3, textAlign: 'center', paddingVertical: 24 }}>Aucun exercice disponible</Text>
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* ── Calendar ── */}
      <WorkoutCalendar visible={showCalendar} onClose={() => setShowCalendar(false)} workouts={workouts} />

    </ScrollView>
  );
}


