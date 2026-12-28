import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import GenotypePicker, { initialCross } from '../components/GenotypePicker';
import SaveBar from '../components/SaveBar';
import { axis, Chart, DataTable, Empty, Field, PageHeader, Panel, tip } from '../components/ui';
import { findTraits } from '../data/organisms';
import { chiSquare, cross, fullGenotype, fullPhenotype, group, pct, sampleOffspring } from '../lib/genetics';
import { newSeed, seeded } from '../lib/random';
import { actions } from '../lib/store';
import type { CrossParams, GeneticsParams, ModuleProps, Payload } from '../types';

export default function GeneticsLab({ experiment }: ModuleProps) {
  const saved = experiment?.category === 'genetics' ? experiment.params : undefined;
  const [parents, setParents] = useState<CrossParams>(() => initialCross(saved));
  const [count, setCount] = useState(String(saved?.count ?? 40));
  const [run, setRun] = useState<GeneticsParams | null>(saved ?? null);
  const n = Number(count);
  const countError = Number.isInteger(n) && n >= 1 && n <= 5000 ? '' : 'Enter a whole number from 1 to 5000.';
  const traits = findTraits(parents.organismId, parents.traitIds);
  const expected = group(cross(traits, parents.p1, parents.p2), 'phenotype');

  const result = useMemo(() => {
    if (!run) return null;
    const ts = findTraits(run.organismId, run.traitIds);
    const offspring = sampleOffspring(run.p1, run.p2, run.count, seeded(run.seed));
    const rows = group(cross(ts, run.p1, run.p2), 'phenotype').map((g) => {
      const observed = offspring.filter((o) => fullPhenotype(ts, o) === g.label).length;
      return { phenotype: g.label, observed, expected: g.prob * run.count, prob: g.prob };
    });
    return { ts, offspring, rows, chi: rows.length > 1 ? chiSquare(rows.map((r) => r.observed), rows.map((r) => r.expected)) : null };
  }, [run]);

  const breed = () => {
    if (countError) return;
    setRun({ ...parents, count: n, seed: newSeed() });
    actions.recordRun('genetics', `Crossed ${fullGenotype(traits, parents.p1)} × ${fullGenotype(traits, parents.p2)} (${n} offspring)`, n);
  };

  const payload: Payload | null = run && result ? {
    category: 'genetics', params: run,
    summary: `${fullGenotype(result.ts, run.p1)} × ${fullGenotype(result.ts, run.p2)}, ${run.count} offspring.`,
    metrics: { Offspring: run.count, 'Phenotype classes': result.rows.length, ...(result.chi && { 'Chi-square': +result.chi.value.toFixed(3), 'Degrees of freedom': result.chi.df }) },
    table: result.rows.map((r) => ({ Phenotype: r.phenotype, Observed: r.observed, Expected: +r.expected.toFixed(2), Probability: pct(r.prob) })),
  } : null;

  return (
    <div className="stack">
      <PageHeader title="Genetics Lab">Cross two parents using Mendelian rules. These traits are simplified teaching models; most real traits involve many genes and the environment.</PageHeader>
      <Panel title="Set up the cross">
        <GenotypePicker value={parents} min={1} max={3} onChange={(v) => { setParents(v); setRun(null); }} />
        <p className="muted small">Select up to three traits. Expected: {expected.map((g) => `${g.label} ${pct(g.prob)}`).join(' | ')}</p>
        <div className="row end">
          <Field label="Number of offspring"><input type="number" min={1} max={5000} value={count} onChange={(e) => setCount(e.target.value)} /></Field>
          <button className="primary" disabled={!!countError} onClick={breed}>Cross parents</button>
        </div>
        {countError && <p className="error" role="alert">{countError}</p>}
      </Panel>
      {!result || !run ? <Panel><Empty>Choose parent genotypes, then cross them to generate offspring.</Empty></Panel> : (
        <>
          <Panel title="Observed and expected phenotypes">
            <Chart height={280}>
              <BarChart data={result.rows.map((r) => ({ name: r.phenotype, Observed: r.observed, Expected: +r.expected.toFixed(1) }))}>
                <CartesianGrid stroke="#1d2a45" vertical={false} /><XAxis dataKey="name" {...axis} /><YAxis {...axis} />
                <Tooltip {...tip} cursor={{ fill: '#ffffff08' }} /><Legend />
                <Bar dataKey="Observed" fill="#2dd4bf" /><Bar dataKey="Expected" fill="#a78bfa" />
              </BarChart>
            </Chart>
            <DataTable rows={payload!.table} />
            {result.chi && (
              <p>χ² = {result.chi.value.toFixed(3)}, df = {result.chi.df}, 5% critical value {result.chi.critical}.{' '}
                <b>{result.chi.value <= result.chi.critical ? 'Consistent with the expected ratios.' : 'Differs more than chance usually would (about 5% of correct-model runs do).'}</b>
                {result.chi.lowExpected && ' Some expected counts are below 5, so this test is unreliable; use more offspring.'}
              </p>
            )}
          </Panel>
          <Panel title={`Offspring (${Math.min(60, run.count)} of ${run.count} shown)`}>
            <div className="offspring">
              {result.offspring.slice(0, 60).map((o, i) => (
                <motion.div key={`${run.seed}-${i}`} className="kid" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i * 0.015, 0.5) }}>
                  <div className="row">{result.ts.map((t, k) => <i key={t.id} className="swatch" style={{ background: t.colors[o[k]] }} />)}<small>#{i + 1}</small></div>
                  <b>{fullGenotype(result.ts, o)}</b><span>{fullPhenotype(result.ts, o)}</span>
                </motion.div>
              ))}
            </div>
          </Panel>
        </>
      )}
      <SaveBar payload={payload} experiment={experiment} suggested={`${traits.map((t) => t.name).join(' + ')} cross`} />
    </div>
  );
}