import { useState } from 'react';
import { Bar, BarChart, Cell, Tooltip, XAxis, YAxis } from 'recharts';
import Helix from '../components/Helix';
import SaveBar from '../components/SaveBar';
import Sequence from '../components/Sequence';
import { axis, Chart, Empty, Field, PageHeader, Panel, Stat, tip } from '../components/ui';
import { AA_NAME, complement, composition, frameStart, gcContent, parseDna, proteinString, randomDna, randomGene, reverseComplement, transcribe, translate } from '../lib/dna';
import type { ModuleProps, Payload } from '../types';

const BASE_COLORS = ['#4ade80', '#f472b6', '#fbbf24', '#22d3ee'];
const SHOWN = 600;

export default function DnaExplorer({ experiment }: ModuleProps) {
  const saved = experiment?.category === 'dna' ? experiment.params : undefined;
  const [raw, setRaw] = useState(saved?.sequence ?? 'ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG');
  const [frame, setFrame] = useState(saved?.frame ?? 0);
  const [offset, setOffset] = useState(0);
  const { sequence, error } = parseDna(raw);
  const valid = !error;
  const start = valid ? frameStart(sequence, frame) : -1;
  const codons = start >= 0 ? translate(sequence, start) : [];
  const window_ = Math.min(offset, Math.max(0, sequence.length - 24));
  const gc = gcContent(sequence);

  const payload: Payload | null = valid ? {
    category: 'dna', params: { sequence, frame },
    summary: `${sequence.length} bp sequence with ${gc.toFixed(1)}% GC.`,
    metrics: { 'Length (bp)': sequence.length, 'GC %': +gc.toFixed(2), 'Amino acids': codons.filter((c) => c.aa !== '*').length },
    table: [
      { Item: 'Coding strand 5′→3′', Value: sequence },
      { Item: 'Complement 3′→5′', Value: complement(sequence) },
      { Item: 'mRNA 5′→3′', Value: transcribe(sequence) },
      { Item: 'Protein', Value: proteinString(codons) },
    ],
  } : null;

  return (
    <div className="stack">
      <PageHeader title="DNA Explorer">Enter a coding strand (5′→3′). Spaces, line numbers and FASTA headers are ignored.</PageHeader>
      <Panel title="Sequence" actions={<>
        <button onClick={() => { setRaw(randomGene(12)); setOffset(0); }}>Random gene</button>
        <button onClick={() => { setRaw(randomDna(60)); setOffset(0); }}>Random DNA</button>
        <button onClick={() => setRaw('')}>Clear</button>
      </>}>
        <textarea className="mono" rows={4} value={raw} spellCheck={false} aria-label="DNA sequence" aria-invalid={!valid} onChange={(e) => setRaw(e.target.value)} />
        {error && <p className="error" role="alert">{error}</p>}
      </Panel>
      {!valid ? <Panel><Empty>Analysis appears once the sequence is valid.</Empty></Panel> : (
        <>
          <div className="stats">
            <Stat label="Length" value={`${sequence.length} bp`} />
            <Stat label="GC content" value={`${gc.toFixed(1)}%`} />
            <Stat label="AT content" value={`${(100 - gc).toFixed(1)}%`} />
            <Stat label="Amino acids" value={codons.filter((c) => c.aa !== '*').length} />
          </div>
          <Panel title={`Double helix · positions ${window_ + 1}–${Math.min(window_ + 24, sequence.length)}`}>
            <Helix sequence={sequence.slice(window_, window_ + 24)} />
            {sequence.length > 24 && <input type="range" aria-label="Scroll along helix" min={0} max={sequence.length - 24} value={window_} onChange={(e) => setOffset(+e.target.value)} />}
          </Panel>
          <div className="grid two">
            <Panel title="Base pairing and transcription">
              <Sequence label="Coding strand 5′→3′" value={sequence.slice(0, SHOWN)} />
              <Sequence label="Complementary (template) strand 3′→5′" value={complement(sequence.slice(0, SHOWN))} />
              <Sequence label="mRNA 5′→3′ (T becomes U)" value={transcribe(sequence.slice(0, SHOWN))} />
              <Sequence label="Reverse complement 5′→3′" value={reverseComplement(sequence).slice(0, SHOWN)} />
              {sequence.length > SHOWN && <p className="muted small">First {SHOWN} bases shown; the CSV export of a saved result contains all of them.</p>}
            </Panel>
            <Panel title="Base composition">
              <Chart>
                <BarChart data={composition(sequence)}>
                  <XAxis dataKey="base" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} cursor={{ fill: '#ffffff08' }} />
                  <Bar dataKey="count">{BASE_COLORS.map((c) => <Cell key={c} fill={c} />)}</Bar>
                </BarChart>
              </Chart>
            </Panel>
          </div>
          <Panel title="Translation">
            <Field label="Reading frame">
              <select value={frame} onChange={(e) => setFrame(+e.target.value)}>
                <option value={0}>From first start codon (ATG)</option><option value={1}>Frame 1</option><option value={2}>Frame 2</option><option value={3}>Frame 3</option>
              </select>
            </Field>
            {!codons.length ? <Empty>{start < 0 ? 'No ATG start codon found. Choose a numbered frame.' : 'Not enough bases for a codon.'}</Empty> : (
              <>
                <div className="codons">
                  {codons.slice(0, 200).map((c, i) => <div key={i} className={c.aa === '*' ? 'codon stop' : 'codon'}><code>{transcribe(c.codon)}</code><b>{AA_NAME[c.aa]}</b></div>)}
                </div>
                <p className="muted small">Translation starts at position {start + 1} and {codons.at(-1)?.aa === '*' ? 'ends at a stop codon.' : 'reaches the end of the sequence without a stop codon.'}</p>
              </>
            )}
          </Panel>
        </>
      )}
      <SaveBar payload={payload} experiment={experiment} suggested={`Sequence ${sequence.slice(0, 8)}`} />
    </div>
  );
}