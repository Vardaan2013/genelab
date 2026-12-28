import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { NAV } from '../components/Sidebar';
import Helix from '../components/Helix';
import { axis, Chart, Empty, Panel, Stat, tip } from '../components/ui';
import { useStore } from '../lib/store';
import { CATEGORY_LABEL, go, type Category } from '../types';

export default function Dashboard() {
  const { experiments, activity, runs, offspringTotal, challenge, settings } = useStore();
  const totalRuns = Object.values(runs).reduce((a, b) => a + b, 0);
  const tallies = Object.values(challenge.byType);
  const attempts = tallies.reduce((s, t) => s + t.attempts, 0);
  const correct = tallies.reduce((s, t) => s + t.correct, 0);
  const recent = [...experiments].sort((a, b) => b.updatedAt - a.updatedAt);
  const chart = (Object.keys(CATEGORY_LABEL) as Category[]).map((c) => ({
    name: CATEGORY_LABEL[c], Conducted: runs[c], Saved: experiments.filter((e) => e.category === c).length,
  }));

  return (
    <div className="stack">
      <Panel className="hero">
        <div>
          <h1>Welcome{settings.userName ? `, ${settings.userName}` : ' to BioLab'}</h1>
          <p>Run genetics experiments, read DNA, introduce mutations and watch populations evolve.</p>
          <div className="row">
            <button className="primary" onClick={() => go('genetics')}>Start a genetic cross</button>
            {recent[0] && <button onClick={() => go(recent[0].category, recent[0].id)}>Resume “{recent[0].name}”</button>}
          </div>
        </div>
        <Helix sequence="ATGGCCATTGTAATGGGCCGC" />
      </Panel>
      <div className="stats">
        <Stat label="Experiments conducted" value={totalRuns} />
        <Stat label="Saved experiments" value={experiments.length} />
        <Stat label="Offspring generated" value={offspringTotal.toLocaleString()} />
        <Stat label="Challenge accuracy" value={attempts ? `${Math.round((correct / attempts) * 100)}%` : '—'} hint={`${challenge.score} points`} />
      </div>
      <div className="modules">
        {NAV.filter((n) => n.page !== 'dashboard').map(({ page, label, icon: Icon, blurb }) => (
          <button key={page} className="module" onClick={() => go(page)}><Icon size={20} /><b>{label}</b><span>{blurb}</span></button>
        ))}
      </div>
      <div className="grid two">
        <Panel title="Recent results">
          {!recent.length ? <Empty>No saved results yet. Run a cross and save it to see it here.</Empty> : recent.slice(0, 5).map((e) => (
            <button key={e.id} className="list-item" onClick={() => go(e.category, e.id)}>
              <b>{e.name}</b><span>{e.summary}</span><small>{CATEGORY_LABEL[e.category]} · resume →</small>
            </button>
          ))}
        </Panel>
        <Panel title="Laboratory activity">
          {!activity.length ? <Empty>Your activity will appear here.</Empty> : (
            <ul className="activity">{activity.slice(0, 9).map((a) => <li key={a.id}><span>{a.text}</span><time>{new Date(a.at).toLocaleString()}</time></li>)}</ul>
          )}
        </Panel>
      </div>
      <Panel title="Work by module">
        {!totalRuns && !experiments.length ? <Empty>Charts appear after your first experiment.</Empty> : (
          <Chart>
            <BarChart data={chart}>
              <CartesianGrid stroke="#1d2a45" vertical={false} /><XAxis dataKey="name" {...axis} /><YAxis allowDecimals={false} {...axis} />
              <Tooltip {...tip} cursor={{ fill: '#ffffff08' }} /><Legend />
              <Bar dataKey="Conducted" fill="#2dd4bf" /><Bar dataKey="Saved" fill="#a78bfa" />
            </BarChart>
          </Chart>
        )}
      </Panel>
    </div>
  );
}