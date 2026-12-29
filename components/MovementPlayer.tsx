'use dom';

import { useEffect, useRef, useState } from 'react';
import type { DOMProps } from 'expo/dom';
import { ExercisePlayer } from './player';

const MAIN = '#F0321F';
const SECOND = '#F5C400';

export default function MovementPlayer(props: {
  slug: string; files: Record<string, string>; accent: string; background: string; color: string; dom?: DOMProps;
}) {
  // Sur téléphone, les props sont recopiées à chaque envoi : garder les premières évite de recharger le mouvement.
  const [{ slug, files, accent, background, color }] = useState(props);
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ExercisePlayer | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muscles, setMuscles] = useState<{ main: string[]; second: string[] } | null>(null);

  useEffect(() => {
    let current: ExercisePlayer | null = null;
    // Sans WebGL, le constructeur lève une erreur.
    try {
      current = player.current = new ExercisePlayer(canvas.current!, { files, accent: MAIN, second: SECOND });
      current.load(slug, 'male').then(() => setMuscles(current!.muscles)).catch(error => { console.warn(error); setFailed(true); });
    } catch (error) { console.warn(error); setFailed(true); }
    return () => current?.dispose();
  }, [slug, files]);

  function toggle() {
    if (playing) player.current?.pause(); else player.current?.play();
    setPlaying(!playing);
  }

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background, display: 'flex', flexDirection: 'column' }}>
      <canvas ref={canvas} style={{ width: '100%', flex: 1, minHeight: 0, display: failed ? 'none' : 'block' }} />
      {failed
        ? <p style={{ color, fontFamily: 'sans-serif', textAlign: 'center', padding: 24 }}>Ce mouvement ne peut pas être affiché sur cet appareil.</p>
        : (
          <button type="button" aria-label={playing ? 'Mettre en pause' : 'Reprendre'} onClick={toggle}
            style={{ position: 'absolute', left: 0, top: 0, width: 48, height: 48, padding: 12, border: 0, background: 'none', cursor: 'pointer' }}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill={accent} aria-hidden="true">
              <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
            </svg>
          </button>
        )}
      {muscles && !failed && (
        <div style={{ padding: '4px 12px 10px', color, fontFamily: 'sans-serif', fontSize: 12, lineHeight: '18px' }}>
          {[{ title: 'Principal', names: muscles.main, dot: MAIN }, { title: 'Secondaire', names: muscles.second, dot: SECOND }].map(({ title, names, dot }) => names.length > 0 && (
            <div key={title}>
              <span aria-hidden="true" style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 5, marginRight: 7, background: dot }} />
              <b>{title} : </b>{names.join(', ')}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
