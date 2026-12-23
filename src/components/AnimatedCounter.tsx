import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

interface AnimatedCounterProps {
  value: number;
  durationMs?: number;
  className?: string;
}

export function AnimatedCounter({ value, durationMs = 450, className = '' }: AnimatedCounterProps) {
  const animationsEnabled = useAppStore((s) => s.settings.animationsEnabled);
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;
    if (!animationsEnabled || startVal === value) {
      setDisplay(value);
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, animationsEnabled]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}
