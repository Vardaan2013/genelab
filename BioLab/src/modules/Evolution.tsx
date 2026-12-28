import { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import SaveBar from '../components/SaveBar';
import { axis, Chart, COLORS, DataTable, Empty, Field, PageHeader, Panel, Stat, tip } from '../components/ui';
import { EVO_TRAITS, findEnv, findEvoTrait, initialGeneration, simulate, step, type Generation } from '../lib/evolution';
import { pct } from '../lib/genetics';
import { newSeed } from '../lib/random';
import { actions, useStore } from '../lib/store';
import type { EvoParams, ModuleProps, Payload } from '../types';

const DEFAULTS: EvoParams = { traitId: 'moth', envId: 'soot', p0: 0.2, n0: 200, capacity: 500, strength: 0.2, mutation: 0, drift: true, generations: 100, seed: 1 };
interface Scenario { label: string; history: Generation[] }

export default function Evolution({ experiment }: ModuleProps) {
  const saved = experiment?.category === 'evolution' ? experiment.params : undefined;
  const { experiments } = useStore();
  const [params, setParams] = useState<EvoParams>(() => saved ?? { ...DEFAULTS, seed: newSeed() });
  const [history, setHistory] = useState<Generation[]>(() => (saved ? simulate(saved) : [initialGeneration(params)]));
  const [running, setRunning] = useState(false);
  const [limit, setLimit] = useState(Math.max(saved?.generations ?? 0, 100));
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const trait = findEvoTrait(params.traitId);
  const environment = findEnv(params.traitId, params.envId);
  const current = history[history.length - 1];
  const done = current.generation >= limit;
  const fitness = environment.fitness(params.strength);

  const change = (patch: Partial<EvoParams>) => {
    const next = { ...params, ...patch };
    setParams(next); setRunning(false); setHistory([initialGeneration(next)]);
  };
  const advance = () => setHistory((h) => (h[h.length - 1].generation >= limit ? h : [...h, step(h[h.length - 1], params)]));
  const begin = () => {
    if (history.length === 1) actions.recordRun('evolution', `Simulated ${trait.name} in ${environment.name}`);
  };

  useEffect(() => {
    if (!running) return;
    if (done) { setRunning(false); return; }
    const timer = setTimeout(advance, 80);
    return () => clearTimeout(timer);
  });

  const slider = (label: string, key: 'p0' | 'strength' | 'n0' | 'capacity' | 'mutation', min: number, max: number, stepSize: number, show: string) => (
    <Field label={`${label}: ${show}`}><input type="range" min={min} max={max} step={stepSize} value={params[key]} onChange={(e) => change({ [key]: Number(e.target.value) })} /></Field>
  );

  const label = `${trait.name} · ${environment.name} · N₀ ${params.n0} · p₀ ${params.p0} · s ${params.strength}${params.drift ? '' : ' · no drift'}`;
  const addScenario = (s: Scenario) => setScenarios((list) => [...list, s].slice(-6));
  const merged = Array.from({ length: Math.max(0, ...scenarios.map((s) => s.history.length)) }, (_, g) =>
    Object.fromEntries([['generation', g], ...scenarios.map((s, i) => [`S${i + 1}`, s.history[g] ? +s.history[g].p.toFixed(4) : null])]));
  const data = history.map((h) => ({ ...h, p: +h.p.toFixed(4), q: +h.q.toFixed(4), heterozygosity: +h.heterozygosity.toFixed(4), AA: +h.AA.toFixed(4), Aa: +h.Aa.toFixed(4), aa: +h.aa.toFixed(4), dominant: +h.dominant.toFixed(4), recessive: +h.aa.toFixed(4) }));
  const every = Math.max(1, Math.ceil(current.generation / 20));

  const payload: Payload | null = history.length > 1 ? {
    category: 'evolution', params: { ...params, generations: current.generation },
    summary: `${label}: p changed from ${params.p0.toFixed(2)} to ${current.p.toFixed(3)} in ${current.generation} generations.`,
    metrics: { Generations: current.generation, 'Initial p': params.p0, 'Final p': +current.p.toFixed(4), 'Final population': current.n, 'Final heterozygosity': +current.heterozygosity.toFixed(4) },
    table: history.filter((h, i) => i % every === 0 || i === history.length - 1).map((h) => ({ Generation: h.generation, Population: h.n, p: +h.p.toFixed(4), q: +h.q.toFixed(4), Heterozygosity: +h.heterozygosity.toFixed(4) })),
  } : null;

  const lines = (keys: [string, string][], domain: [number, number] | ['auto', 'auto'] = [0, 1]) => (
    <Chart>
      <LineChart data={data}>
        <CartesianGrid stroke="#1d2a45" /><XAxis dataKey="generation" {...axis} /><YAxis domain={domain} {...axis} /><Tooltip {...tip} /><Legend />
        {keys.map(([k, name], i) => <Line key={k} dataKey={k} name={name} stroke={COLORS[i]} dot={false} strokeWidth={2} isAnimationActive={false} />)}
      </LineChart>
    </Chart>
  );

  return (
    <div className="stack">
      <PageHeader title="Evolution Simulator">One gene, two alleles (A and a), discrete generations. Changing a setting restarts the run.</PageHeader>
      <Panel title="Population and environment">
        <div className="grid three">
          <Field label="Inherited trait">
            <select value={params.traitId} onChange={(e) => change({ traitId: e.target.value, envId: findEvoTrait(e.target.value).environments[0].id })}>
              {EVO_TRAITS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </Field>
          <Field label="Environment">
            <select value={params.envId} onChange={(e) => change({ envId: e.target.value })}>{trait.environments.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
          </Field>
          <Field label="Generations to run"><select value={limit} onChange={(e) => setLimit(+e.target.value)}>{[...new Set([50, 100, 200, 500, limit])].sort((a, b) => a - b).map((n) => <option key={n}>{n}</option>)}</select></Field>
          {slider('Initial frequency of A (p)', 'p0', 0.01, 0.99, 0.01, params.p0.toFixed(2))}
          {slider('Initial population', 'n0', 10, 2000, 10, String(params.n0))}
          {slider('Carrying capacity', 'capacity', 10, 2000, 10, String(params.capacity))}
          {slider('Selection strength (s)', 'strength', 0, 0.9, 0.05, params.strength.toFixed(2))}
          {slider('Mutation rate (each direction)', 'mutation', 0, 0.01, 0.0005, params.mutation.toFixed(4))}
          <label className="check"><input type="checkbox" checked={params.drift} onChange={(e) => change({ drift: e.target.checked })} /> Random genetic drift</label>
        </div>
        <p className="muted small">{environment.description} Relative fitness AA {fitness[0].toFixed(2)}, Aa {fitness[1].toFixed(2)}, aa {fitness[2].toFixed(2)}. A = {trait.dominant}, a = {trait.recessive}. Initial {trait.recessive} genotype (aa): {pct((1 - params.p0) ** 2)}.</p>
        <details>
          <summary>The mathematical model</summary>
          <p className="small">1. Mutation: p′ = p(1−u) + (1−p)u<br />2. Random mating: AA = p², Aa = 2pq, aa = q²<br />3. Selection: frequency × fitness ÷ mean fitness w̄<br />4. Size: N′ = N + 0.3N(1 − N / (K·w̄)), minimum 2<br />5. Drift: N′ individuals are sampled at random from the selected genotype frequencies.</p>
        </details>
        <div className="row">
          <button className="primary" disabled={done} onClick={() => { if (!running) begin(); setRunning(!running); }}>
            {running ? <><Pause size={15} /> Pause</> : <><Play size={15} /> {history.length > 1 ? 'Resume' : 'Start'}</>}
          </button>
          <button disabled={done || running} onClick={() => { begin(); advance(); }}><SkipForward size={15} /> Step</button>
          <button onClick={() => change({})}><RotateCcw size={15} /> Reset</button>
          <button onClick={() => change({ seed: newSeed() })}>New random seed</button>
          <button disabled={history.length < 2} onClick={() => addScenario({ label, history })}>Add to comparison</button>
        </div>
      </Panel>
      <div className="stats">
        <Stat label="Generation" value={`${current.generation} / ${limit}`} />
        <Stat label="Population" value={current.n} />
        <Stat label="Allele A (p)" value={current.p.toFixed(3)} hint={current.p === 1 ? 'A is fixed' : current.p === 0 ? 'A is lost' : `q = ${current.q.toFixed(3)}`} />
        <Stat label="Heterozygosity 2pq" value={current.heterozygosity.toFixed(3)} />
        <Stat label="Mean fitness" value={current.fitness.toFixed(3)} />
      </div>
      {history.length < 2 ? <Panel><Empty>Press Start or Step to simulate generations.</Empty></Panel> : (
        <div className="grid two">
          <Panel title="Allele frequencies">{lines([['p', 'A (p)'], ['q', 'a (q)']])}</Panel>
          <Panel title="Trait (phenotype) frequency">{lines([['dominant', 'AA + Aa'], ['recessive', 'aa']])}</Panel>
          <Panel title="Population size">{lines([['n', 'Individuals']], ['auto', 'auto'])}</Panel>
          <Panel title="Genetic diversity">{lines([['heterozygosity', 'Expected heterozygosity']], [0, 0.5])}</Panel>
          <Panel title="Genotype composition">
            <Chart>
              <AreaChart data={data}>
                <XAxis dataKey="generation" {...axis} /><YAxis domain={[0, 1]} allowDataOverflow {...axis} /><Tooltip {...tip} /><Legend />
                {['AA', 'Aa', 'aa'].map((k, i) => <Area key={k} dataKey={k} stackId="g" stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.45} isAnimationActive={false} />)}
              </AreaChart>
            </Chart>
          </Panel>
        </div>
      )}
      <Panel title="Scenario comparison" actions={<>
        <select aria-label="Add a saved simulation" value="" onChange={(e) => {
          const x = experiments.find((v) => v.id === e.target.value);
          if (x?.category === 'evolution') addScenario({ label: x.name, history: simulate(x.params) });
        }}>
          <option value="">Add saved simulation…</option>
          {experiments.filter((e) => e.category === 'evolution').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        {scenarios.length > 0 && <button onClick={() => setScenarios([])}>Clear</button>}
      </>}>
        {!scenarios.length ? <Empty>Run a simulation, add it, then change a setting and add another.</Empty> : (
          <>
            <Chart height={280}>
              <LineChart data={merged}>
                <CartesianGrid stroke="#1d2a45" /><XAxis dataKey="generation" {...axis} /><YAxis domain={[0, 1]} {...axis} /><Tooltip {...tip} /><Legend />
                {scenarios.map((_, i) => <Line key={i} dataKey={`S${i + 1}`} stroke={COLORS[i]} dot={false} strokeWidth={2} isAnimationActive={false} />)}
              </LineChart>
            </Chart>
            <DataTable rows={scenarios.map((s, i) => ({ ID: `S${i + 1}`, Scenario: s.label, Generations: s.history.length - 1, 'Final p': s.history.at(-1)!.p.toFixed(3), 'Final N': s.history.at(-1)!.n, 'Final 2pq': s.history.at(-1)!.heterozygosity.toFixed(3) }))} />
          </>
        )}
      </Panel>
      <SaveBar payload={running ? null : payload} experiment={experiment} suggested={`${trait.name}: ${environment.name}`} />
    </div>
  );
}