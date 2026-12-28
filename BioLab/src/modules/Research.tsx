import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import ExperimentDetail from '../components/ExperimentDetail';
import Sequence from '../components/Sequence';
import { axis, Chart, DataTable, Empty, PageHeader, Panel, Stat, tip } from '../components/ui';
import { exportCsv } from '../lib/export';
import { useStore } from '../lib/store';
import { CATEGORY_LABEL, go, type Category } from '../types';

export default function Research() {
  const { experiments, activity, runs, offspringTotal } = useStore();
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState('');
  const selected = experiments.filter((e) => picked.includes(e.id));
  const detail = experiments.find((e) => e.id === open);
  const byCategory = (Object.keys(CATEGORY_LABEL) as Category[]).map((c) => ({ name: CATEGORY_LABEL[c], Saved: experiments.filter((e) => e.category === c).length, Conducted: runs[c] }));
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    return { day: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), Saved: experiments.filter((e) => new Date(e.createdAt).toDateString() === d.toDateString()).length };
  });
  const dna = experiments.flatMap((e) => (e.category === 'dna' ? [{ e, seq: e.params.sequence }] : []));
  const evo = experiments.flatMap((e) => (e.category === 'evolution' ? [{ name: e.name, 'Initial p': Number(e.metrics['Initial p']), 'Final p': Number(e.metrics['Final p']) }] : []));
  const genetics = experiments.filter((e) => e.category === 'genetics');
  const tested = genetics.filter((e) => 'Chi-square' in e.metrics);
  const metricKeys = [...new Set(selected.flatMap((e) => Object.keys(e.metrics)))];
  const bars = (data: object[], x: string, keys: string[]) => (
    <Chart>
      <BarChart data={data}>
        <CartesianGrid stroke="#1d2a45" vertical={false} /><XAxis dataKey={x} {...axis} /><YAxis allowDecimals {...axis} />
        <Tooltip {...tip} cursor={{ fill: '#ffffff08' }} /><Legend />
        {keys.map((k, i) => <Bar key={k} dataKey={k} fill={i ? '#2dd4bf' : '#a78bfa'} />)}
      </BarChart>
    </Chart>
  );

  return (
    <div className="stack">
      <PageHeader title="Research">Analyse your recorded work, compare experiments and export results.</PageHeader>
      <div className="stats">
        <Stat label="Saved experiments" value={experiments.length} />
        <Stat label="Saved DNA sequences" value={dna.length} />
        <Stat label="Offspring generated" value={offspringTotal.toLocaleString()} />
        <Stat label="Saved crosses within 5% χ²" value={tested.length ? `${tested.filter((e) => e.category === 'genetics' && Number(e.metrics['Chi-square']) <= criticalFor(Number(e.metrics['Degrees of freedom']))).length}/${tested.length}` : '—'} />
        <Stat label="Saved evolution runs" value={evo.length} />
      </div>
      {!experiments.length ? <Panel><Empty>No saved experiments to analyse. <button onClick={() => go('genetics')}>Open the Genetics Lab</button></Empty></Panel> : (
        <>
          <div className="grid two">
            <Panel title="Experiments by category">{bars(byCategory, 'name', ['Saved', 'Conducted'])}</Panel>
            <Panel title="Experiments saved, last 14 days">{bars(days, 'day', ['Saved'])}</Panel>
          </div>
          <Panel title="All experiments" actions={<>
            <button onClick={() => exportCsv(selected.length ? selected : experiments)}><Download size={15} /> Export {selected.length ? 'selected' : 'all'} CSV</button>
          </>}>
            <p className="muted small">Tick two or more to compare. Click a name for details and a printable report.</p>
            <div className="scroll">
              <table>
                <thead><tr><th>Compare</th><th>Name</th><th>Category</th><th>Summary</th><th>Updated</th></tr></thead>
                <tbody>
                  {experiments.map((e) => (
                    <tr key={e.id}>
                      <td><input type="checkbox" aria-label={`Compare ${e.name}`} checked={picked.includes(e.id)} onChange={() => setPicked((p) => (p.includes(e.id) ? p.filter((x) => x !== e.id) : [...p, e.id]))} /></td>
                      <td><button className="link" onClick={() => setOpen(e.id)}>{e.name}</button></td>
                      <td>{CATEGORY_LABEL[e.category]}</td><td>{e.summary}</td><td>{new Date(e.updatedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          {detail && <ExperimentDetail key={detail.id} experiment={detail} />}
          {selected.length > 1 && (
            <Panel title="Comparison">
              <div className="scroll">
                <table>
                  <thead><tr><th>Measure</th>{selected.map((e) => <th key={e.id}>{e.name}</th>)}</tr></thead>
                  <tbody>
                    <tr><td>Category</td>{selected.map((e) => <td key={e.id}>{CATEGORY_LABEL[e.category]}</td>)}</tr>
                    {metricKeys.map((k) => <tr key={k}><td>{k}</td>{selected.map((e) => <td key={e.id}>{e.metrics[k] ?? '—'}</td>)}</tr>)}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
          <div className="grid two">
            <Panel title="Evolution simulation history">{evo.length ? bars(evo, 'name', ['Initial p', 'Final p']) : <Empty>No saved simulations.</Empty>}</Panel>
            <Panel title="Saved DNA sequences">
              {!dna.length ? <Empty>No saved sequences.</Empty> : dna.map(({ e, seq }) => (
                <div key={e.id}><button className="link" onClick={() => go('dna', e.id)}>{e.name}</button> <small className="muted">{seq.length} bp</small><Sequence value={seq.slice(0, 60)} /></div>
              ))}
            </Panel>
          </div>
          <Panel title="Genetics experiment statistics">
            {!genetics.length ? <Empty>No saved crosses.</Empty> : <DataTable rows={genetics.map((e) => ({ Experiment: e.name, Offspring: e.metrics['Offspring'], Classes: e.metrics['Phenotype classes'], 'χ²': e.metrics['Chi-square'] ?? '—' }))} />}
          </Panel>
        </>
      )}
      <Panel title="Recent activity">
        {!activity.length ? <Empty>No activity yet.</Empty> : <ul className="activity">{activity.slice(0, 15).map((a) => <li key={a.id}><span>{a.text}</span><time>{new Date(a.at).toLocaleString()}</time></li>)}</ul>}
      </Panel>
    </div>
  );
}

function criticalFor(df: number) {
  // Reuse the statistics routine to look up the 5% critical value for this df
  return chiSquare(Array(df + 1).fill(1), Array(df + 1).fill(1)).critical;
}
import { chiSquare } from '../lib/genetics';