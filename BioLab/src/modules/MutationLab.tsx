import { useState } from 'react';
import SaveBar from '../components/SaveBar';
import Sequence from '../components/Sequence';
import { Empty, Field, PageHeader, Panel } from '../components/ui';
import { BASES, parseDna, proteinString, randomGene, AA_NAME, type Codon } from '../lib/dna';
import { EFFECT_TEXT, mutate, validateMutation } from '../lib/mutation';
import { pick, randInt } from '../lib/random';
import { actions } from '../lib/store';
import type { ModuleProps, Mutation, MutationParams, MutationType, Payload } from '../types';

function Protein({ label, codons, other }: { label: string; codons: Codon[]; other: Codon[] }) {
  return (
    <div>
      <span className="muted small">{label}</span>
      <div className="codons">
        {!codons.length && <span className="muted">No protein from this start codon.</span>}
        {codons.map((c, i) => <div key={i} className={`codon ${c.aa === '*' ? 'stop' : ''} ${c.aa !== other[i]?.aa ? 'changed' : ''}`}><code>{c.codon}</code><b>{AA_NAME[c.aa]}</b></div>)}
      </div>
    </div>
  );
}

export default function MutationLab({ experiment }: ModuleProps) {
  const saved = experiment?.category === 'mutation' ? experiment.params : undefined;
  const [raw, setRaw] = useState(saved?.sequence ?? 'ATGGCTGAAAAATGGCTGTAA');
  const [type, setType] = useState<MutationType>(saved?.mutation.type ?? 'substitution');
  const [position, setPosition] = useState(String(saved?.mutation.position ?? 7));
  const [bases, setBases] = useState(saved?.mutation.bases ?? 'T');
  const [length, setLength] = useState(String(saved?.mutation.length ?? 1));
  const [applied, setApplied] = useState<MutationParams | null>(saved ?? null);
  const [error, setError] = useState('');
  const parsed = parseDna(raw);
  const result = applied ? mutate(applied.sequence, applied.mutation) : null;
  const reset = () => { setApplied(null); setError(''); };

  const apply = (m: Mutation) => {
    const problem = parsed.error || (parsed.sequence.length < 3 ? 'Use at least 3 bases.' : parsed.sequence.length > 600 ? 'The Mutation Lab accepts up to 600 bases.' : validateMutation(parsed.sequence, m));
    setError(problem);
    if (problem) { setApplied(null); return; }
    setApplied({ sequence: parsed.sequence, mutation: m });
    actions.recordRun('mutation', `${mutate(parsed.sequence, m).effect} result from a ${m.type} at position ${m.position}`);
  };
  const randomise = () => {
    const s = parsed.sequence;
    if (parsed.error || s.length < 3) { setError(parsed.error || 'Use at least 3 bases.'); return; }
    const t = pick(['substitution', 'insertion', 'deletion'] as const);
    const at = 1 + randInt(s.length);
    const m: Mutation = { type: t, position: at, length: 1, bases: pick(BASES.filter((b) => t !== 'substitution' || b !== s[at - 1])) };
    setType(t); setPosition(String(at)); setBases(m.bases); setLength('1');
    apply(m);
  };

  const payload: Payload | null = applied && result ? {
    category: 'mutation', params: applied,
    summary: `${result.effect}: ${applied.mutation.type} at position ${applied.mutation.position}.`,
    metrics: { Effect: result.effect, 'Original length': applied.sequence.length, 'Mutant length': result.mutated.length },
    table: [
      { Version: 'Original', DNA: applied.sequence, Protein: proteinString(result.refProtein) },
      { Version: 'Mutant', DNA: result.mutated, Protein: proteinString(result.mutProtein) },
    ],
  } : null;

  return (
    <div className="stack">
      <PageHeader title="Mutation Lab">A conceptual sandbox for seeing how sequence changes alter translation. It is not a genetic engineering design tool.</PageHeader>
      <Panel title="Reference sequence (coding strand)" actions={<button onClick={() => { setRaw(randomGene(7)); reset(); }}>Generate gene</button>}>
        <textarea className="mono" rows={3} value={raw} spellCheck={false} aria-label="Reference DNA" onChange={(e) => { setRaw(e.target.value); reset(); }} />
        {parsed.error ? <p className="error">{parsed.error}</p> : <Sequence value={parsed.sequence.slice(0, 600)} group={3} label={`${parsed.sequence.length} bases. Hover a block for its position. Reading begins at the first ATG, or position 1 if there is none.`} />}
      </Panel>
      <Panel title="Design a mutation">
        <div className="row end">
          <Field label="Type">
            <select value={type} onChange={(e) => { setType(e.target.value as MutationType); setBases('T'); reset(); }}>
              <option value="substitution">Substitution</option><option value="insertion">Insertion</option><option value="deletion">Deletion</option>
            </select>
          </Field>
          <Field label={type === 'insertion' ? 'Insert before position' : 'Position'}><input type="number" min={1} value={position} onChange={(e) => { setPosition(e.target.value); reset(); }} /></Field>
          {type === 'substitution' && <Field label="New base"><select value={bases[0]} onChange={(e) => { setBases(e.target.value); reset(); }}>{BASES.map((b) => <option key={b}>{b}</option>)}</select></Field>}
          {type === 'insertion' && <Field label="Bases to insert"><input value={bases} maxLength={30} onChange={(e) => { setBases(e.target.value.toUpperCase()); reset(); }} /></Field>}
          {type === 'deletion' && <Field label="Bases to delete"><input type="number" min={1} value={length} onChange={(e) => { setLength(e.target.value); reset(); }} /></Field>}
          <button className="primary" onClick={() => apply({ type, position: Number(position), bases: type === 'substitution' ? bases[0] : bases, length: Number(length) })}>Apply mutation</button>
          <button onClick={randomise}>Random mutation</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </Panel>
      {!result ? <Panel><Empty>Apply a mutation to compare the sequences.</Empty></Panel> : (
        <Panel title={`Result: ${result.effect}`} className="result">
          <p>{EFFECT_TEXT[result.effect]}</p>
          <Sequence label="Original" value={result.alignedRef} marked={result.changed} />
          <Sequence label="Mutant" value={result.alignedMut} marked={result.changed} />
          <p className="muted small">Highlighted columns changed. A dash marks a gap in the alignment.</p>
          <Protein label="Original protein" codons={result.refProtein} other={result.mutProtein} />
          <Protein label="Mutant protein (outlined codons differ)" codons={result.mutProtein} other={result.refProtein} />
        </Panel>
      )}
      <div className="grid four">
        {(['Silent', 'Missense', 'Nonsense', 'Frameshift'] as const).map((k) => (
          <Panel key={k} title={k} className={result?.effect === k ? 'highlight' : ''}><p className="small">{EFFECT_TEXT[k]}</p></Panel>
        ))}
      </div>
      <SaveBar payload={payload} experiment={experiment} suggested={`${result?.effect ?? 'Mutation'} study`} />
    </div>
  );
}