import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/** Fait défiler un nombre jusqu’à `target`. Sans `from`, il ne bouge que lorsque la valeur change. */
export function useCountUp(target: number, from = target, duration = 850) {
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(reduceMotion ? target : from);
  const current = useRef(count);

  useEffect(() => {
    const begin = current.current;
    if (begin === target) return;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = reduceMotion ? 1 : Math.min(1, (Date.now() - start) / duration);
      current.current = Math.round(begin + (target - begin) * (1 - Math.pow(1 - t, 3)));
      setCount(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduceMotion]);

  return count;
}
