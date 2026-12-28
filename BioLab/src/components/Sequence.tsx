/** Monospaced bases in blocks of 3 (codons) or 10, with highlighted positions. */
export default function Sequence({ value, marked = [], group = 10, label }: { value: string; marked?: number[]; group?: number; label?: string }) {
  const set = new Set(marked);
  const blocks = Array.from({ length: Math.ceil(value.length / group) }, (_, i) => i * group);
  return (
    <div className="seq-wrap">
      {label && <span className="muted small">{label}</span>}
      <div className="seq">
        {blocks.map((start) => (
          <span key={start} className="block" title={`Starts at position ${start + 1}`}>
            {[...value.slice(start, start + group)].map((b, i) => (
              <span key={i} className={`b b-${b} ${set.has(start + i) ? 'mark' : ''}`}>{b}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}