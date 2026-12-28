import { useState } from 'react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import GenotypePicker, { initialCross } from '../components/GenotypePicker';
import SaveBar from '../components/SaveBar';
import { Chart, COLORS, DataTable, PageHeader, Panel, tip } from '../components/ui';
import { findTraits } from '../data/organisms';
import { cross, explainCross, fullGenotype, fullPhenotype, fuse, gametes, group, pct, ratio } from '../lib/genetics';
import type { CrossParams, ModuleProps, Payload } from '../types';

export default function Punnett({ experiment }: ModuleProps) {
  const [params, setParams] = useState<CrossParams>(() => initialCross(experiment?.category === 'punnett' ? experiment.params : undefined));
  const [focus, setFocus] = useState<string | null>(null);
  const traits = findTraits(params.organismId, params.traitIds);
  const loci = traits.length;
  const rows = gametes(traits, params.p1), cols = gametes(traits, params.p2);
  const outcomes = cross(traits, params.p1, params.p2);
  const genotypes = group(outcomes, 'label'), phenotypes = group(outcomes, 'phenotype');
  const color = (ph: string) => COLORS[phenotypes.findIndex((g) => g.label === ph) % COLORS.length];

  const setMode = (n: number) => {
    const organismId = n === 2 && params.organismId === 'snapdragon' ? 'pea' : params.organismId;
    const ids = findTraits(organismId, params.organismId === organismId ? params.traitIds : []).map((t) => t.id);
    const defaults = organismId === 'pea' ? ['flower', 'shape'] : organismId === 'fly' ? ['wing', 'body'] : organismId === 'mouse' ? ['coat', 'hair'] : ['petal'];
    const traitIds = [...new Set([...ids, ...defaults])].slice(0, n);
    setParams({ organismId, traitIds, p1: Array(n).fill(1), p2: Array(n).fill(1) });
    setFocus(null);
  };

  const payload: Payload = {
    category: 'punnett', params,
    summary: `${fullGenotype(traits, params.p1)} × ${fullGenotype(traits, params.p2)}: phenotype ratio ${ratio(phenotypes, loci)}.`,
    metrics: { 'Genotype ratio': ratio(genotypes, loci), 'Phenotype ratio': ratio(phenotypes, loci), Cells: rows.length * cols.length },
    table: genotypes.map((g) => ({ Genotype: g.label, Phenotype: outcomes.find((o) => o.label === g.label)!.phenotype, Probability: pct(g.prob) })),
  };

  return (
    <div className="stack">
      <PageHeader title="Punnett Square">The square and ratios update as you change either parent.</PageHeader>
      <Panel title="Parents" actions={[1, 2].map((n) => (
        <button key={n} className={loci === n ? 'chip on' : 'chip'} onClick={() => setMode(n)}>{n === 1 ? 'Monohybrid 2×2' : 'Dihybrid 4×4'}</button>
      ))}>
        <GenotypePicker value={params} min={loci} max={loci} onChange={(v) => { setParams(v); setFocus(null); }} />
      </Panel>
      <div className="grid two">
        <Panel title="Square">
          <div className="scroll">
            <table className="punnett">
              <thead><tr><th>P1 ↓ P2 →</th>{cols.map((g, i) => <th key={i}>{g.label}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <th>{r.label}</th>
                    {cols.map((c, j) => {
                      const child = fuse(r, c), ph = fullPhenotype(traits, child);
                      return (
                        <td key={j} title={ph} style={{ background: `${color(ph)}26`, borderColor: color(ph), opacity: focus && focus !== ph ? 0.2 : 1 }}>
                          <b>{fullGenotype(traits, child)}</b><small>{ph}</small>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row">
            {phenotypes.map((g) => (
              <button key={g.label} className={focus === g.label ? 'chip on' : 'chip'} onClick={() => setFocus(focus === g.label ? null : g.label)}>
                <i className="swatch" style={{ background: color(g.label) }} /> {g.label} {pct(g.prob)}
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Probabilities">
          <Chart>
            <PieChart>
              <Pie data={phenotypes.map((g) => ({ name: g.label, value: +(g.prob * 100).toFixed(2) }))} dataKey="value" innerRadius={55} outerRadius={90} stroke="#0d1526">
                {phenotypes.map((g) => <Cell key={g.label} fill={color(g.label)} />)}
              </Pie>
              <Tooltip {...tip} itemStyle={{ color: '#dbe5f5' }} formatter={(v) => `${v}%`} />
            </PieChart>
          </Chart>
          <p><b>Phenotype ratio</b> {ratio(phenotypes, loci)}<br /><b>Genotype ratio</b> {ratio(genotypes, loci)}</p>
          <DataTable rows={payload.table} />
        </Panel>
      </div>
      <Panel title="Inheritance pattern">{explainCross(traits, params.p1, params.p2).map((l) => <p key={l}>{l}</p>)}</Panel>
      <SaveBar payload={payload} experiment={experiment} suggested={`${traits.map((t) => t.name).join(' + ')} square`} />
    </div>
  );
}