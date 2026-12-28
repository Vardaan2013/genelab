import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { complement } from '../lib/dna';
import { useStore } from '../lib/store';

const FILL: Record<string, string> = { A: '#4ade80', T: '#f472b6', G: '#fbbf24', C: '#22d3ee' };

/** ~10.5 base pairs per turn; the uneven strand offset suggests the major and minor grooves. */
export default function Helix({ sequence, labels = true }: { sequence: string; labels?: boolean }) {
  const [phase, setPhase] = useState(0);
  const system = useReducedMotion();
  const still = useStore().settings.reducedMotion || system;
  useEffect(() => {
    if (still) return;
    let frame = 0, last = 0;
    const tick = (t: number) => {
      if (t - last > 40) { setPhase(t / 1400); last = t; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still]);

  const other = complement(sequence);
  const width = Math.max(sequence.length, 12) * 24;
  const points = [...sequence].map((base, i) => {
    const a = (i * 2 * Math.PI) / 10.5 + phase;
    return { base, pair: other[i], x: 12 + i * 24, y1: 90 + 55 * Math.sin(a), y2: 90 + 55 * Math.sin(a + 2.4), z1: Math.cos(a), z2: Math.cos(a + 2.4) };
  });
  return (
    <svg viewBox={`0 0 ${width} 180`} className="helix" role="img" aria-label={`DNA double helix of ${sequence}`}>
      <polyline points={points.map((p) => `${p.x},${p.y1}`).join(' ')} fill="none" stroke="#2dd4bf" strokeWidth="2.5" opacity=".75" />
      <polyline points={points.map((p) => `${p.x},${p.y2}`).join(' ')} fill="none" stroke="#a78bfa" strokeWidth="2.5" opacity=".75" />
      {points.map((p, i) => {
        const mid = (p.y1 + p.y2) / 2;
        return (
          <g key={i}>
            <line x1={p.x} y1={p.y1} x2={p.x} y2={mid} stroke={FILL[p.base]} strokeWidth="3" />
            <line x1={p.x} y1={mid} x2={p.x} y2={p.y2} stroke={FILL[p.pair]} strokeWidth="3" />
            {([[p.y1, p.z1, p.base], [p.y2, p.z2, p.pair]] as const).map(([y, z, b], k) => (
              <g key={k} opacity={0.6 + 0.4 * ((z + 1) / 2)}>
                <circle cx={p.x} cy={y} r={labels ? 8 + z : 4 + z} fill={FILL[b]} />
                {labels && <text x={p.x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#08101f">{b}</text>}
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}