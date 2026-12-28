import type { KeyboardEvent, ReactNode } from 'react';
import { ORGANELLES, type CellKind } from '../data/cells';

interface Props { kind: CellKind; selected?: string; onSelect?: (id: string) => void; labels?: boolean }
// [anchorX, anchorY, textX, textY]
const LABELS: Record<CellKind, Record<string, [number, number, number, number]>> = {
  animal: {
    nucleus: [290, 200, 20, 40], membrane: [515, 130, 580, 50], cytoplasm: [400, 340, 580, 420], mitochondria: [430, 150, 580, 110],
    ribosomes: [205, 310, 20, 420], er: [208, 235, 20, 230], golgi: [405, 275, 580, 290], vacuole: [180, 140, 20, 120],
  },
  plant: {
    wall: [530, 70, 580, 30], membrane: [515, 180, 580, 150], cytoplasm: [470, 395, 580, 430], nucleus: [165, 140, 20, 60],
    vacuole: [350, 220, 580, 230], chloroplast: [130, 330, 20, 350], mitochondria: [460, 110, 580, 90],
    ribosomes: [245, 380, 20, 430], er: [215, 165, 20, 210], golgi: [440, 350, 580, 350],
  },
};

export default function CellDiagram({ kind, selected, onSelect, labels = false }: Props) {
  const part = (id: string, children: ReactNode) => (
    <g className={`organelle ${selected === id ? 'selected' : ''}`}
      {...(onSelect && {
        role: 'button', tabIndex: 0, 'aria-label': ORGANELLES.find((o) => o.id === id)?.name, onClick: () => onSelect(id),
        onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(id); } },
      })}>
      {children}
    </g>
  );
  const animal = kind === 'animal';
  const outline = animal
    ? 'M90 220C85 90 190 45 320 55S530 100 520 230 430 395 290 385 95 340 90 220Z'
    : 'M90 45H510Q525 45 525 60V390Q525 405 510 405H90Q75 405 75 390V60Q75 45 90 45Z';
  const mito = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse rx="34" ry="17" fill="#7c3f58" stroke="#f472b6" strokeWidth="2" />
      <path d="M-25 0l7-9 7 18 8-18 8 18 7-18 7 10" fill="none" stroke="#f9a8d4" strokeWidth="1.5" />
    </g>
  );
  const dots: [number, number][] = animal
    ? [[205, 310], [220, 325], [190, 290], [232, 302], [360, 110], [378, 122], [345, 125], [465, 250], [150, 210]]
    : [[245, 380], [262, 372], [230, 368], [110, 210], [120, 225], [400, 75], [415, 82], [500, 290]];
  return (
    <svg viewBox="0 0 600 450" className="cell">
      {!animal && part('wall', <rect x="60" y="30" width="480" height="390" rx="20" fill="#1c3b2a" stroke="#4ade80" strokeWidth="5" />)}
      {part('cytoplasm', <path d={outline} fill="#10283f" />)}
      {part('membrane', <path d={outline} fill="none" stroke="#22d3ee" strokeWidth="7" pointerEvents="stroke" />)}
      {part('vacuole', animal
        ? <g fill="#1e4d6b" stroke="#7dd3fc"><circle cx="180" cy="140" r="22" /><circle cx="330" cy="345" r="16" /><circle cx="475" cy="200" r="13" /></g>
        : <path d="M250 130C340 95 455 130 455 215S420 325 330 320 215 290 225 230 205 148 250 130Z" fill="#1e4d6b" stroke="#7dd3fc" strokeWidth="2" />)}
      <g transform={animal ? 'translate(290 205)' : 'translate(160 130) scale(.68)'}>
        {part('er', <g fill="none" stroke="#60a5fa" strokeWidth="6" strokeLinecap="round">
          <path d="M-72-25Q-95 0-78 35T-30 80" /><path d="M-90-35Q-118 5-97 48T-40 100" /><path d="M20 76Q60 70 76 35" />
        </g>)}
        {part('nucleus', <><circle r="62" fill="#3b2d6e" stroke="#a78bfa" strokeWidth="4" strokeDasharray="30 4" /><circle cx="12" cy="-8" r="19" fill="#8b6fd8" /></>)}
      </g>
      {part('golgi', <g transform={animal ? 'translate(405 280)' : 'translate(440 355)'} fill="none" stroke="#fbbf24" strokeWidth="7" strokeLinecap="round">
        <path d="M-38-18Q0-4 38-18" /><path d="M-32-3Q0 10 32-3" /><path d="M-26 12Q0 23 26 12" /><circle cx="48" cy="6" r="3" /><circle cx="-47" cy="4" r="3" />
      </g>)}
      {part('mitochondria', animal ? <>{mito(430, 150, 30)}{mito(175, 355 - 15, -20)}{mito(420, 340, -35)}</> : <>{mito(460, 110, 35)}{mito(330, 370, -5)}</>)}
      {!animal && part('chloroplast', <>
        {[[130, 330, -30], [320, 80, 8], [490, 245, 80], [180, 375, 10]].map(([x, y, r]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
            <ellipse rx="32" ry="18" fill="#166534" stroke="#86efac" strokeWidth="2" />
            {[-14, 0, 14].map((dx) => <path key={dx} d={`M${dx - 5}-7h10M${dx - 5} 0h10M${dx - 5} 7h10`} stroke="#bbf7d0" strokeWidth="3" />)}
          </g>
        ))}
      </>)}
      {part('ribosomes', <>{dots.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#f1f5f9" />)}</>)}
      {labels && ORGANELLES.filter((o) => o.cells.includes(kind)).map((o) => {
        const [x, y, tx, ty] = LABELS[kind][o.id];
        return (
          <g key={o.id} className="cell-label" onClick={() => onSelect?.(o.id)}>
            <line x1={x} y1={y} x2={tx} y2={ty} />
            <circle cx={x} cy={y} r="2.5" />
            <text x={tx} y={ty - 5} textAnchor={tx > 300 ? 'end' : 'start'} className={selected === o.id ? 'on' : ''}>{o.name}</text>
          </g>
        );
      })}
    </svg>
  );
}