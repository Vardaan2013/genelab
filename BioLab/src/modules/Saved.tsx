import { useState } from 'react';
import ExperimentDetail from '../components/ExperimentDetail';
import { Empty, PageHeader, Panel } from '../components/ui';
import { useStore } from '../lib/store';
import { CATEGORY_LABEL, go, type Category } from '../types';

export default function Saved() {
  const { experiments } = useStore();
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState('');
  const list = experiments.filter((e) => (category === 'all' || e.category === category)
    && `${e.name} ${e.notes}`.toLowerCase().includes(query.toLowerCase()));
  const current = list.find((e) => e.id === open) ?? list[0];
  return (
    <div className="stack">
      <PageHeader title="Saved Experiments">Your notebook is stored in this browser.</PageHeader>
      {!experiments.length ? <Panel><Empty>Nothing saved yet. <button onClick={() => go('genetics')}>Run your first experiment</button></Empty></Panel> : (
        <>
          <div className="row">
            <input className="search" placeholder="Search names and notes" aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
            {(['all', ...Object.keys(CATEGORY_LABEL)] as (Category | 'all')[]).map((c) => (
              <button key={c} className={category === c ? 'chip on' : 'chip'} onClick={() => setCategory(c)}>
                {c === 'all' ? 'All' : CATEGORY_LABEL[c]} ({c === 'all' ? experiments.length : experiments.filter((e) => e.category === c).length})
              </button>
            ))}
          </div>
          <div className="grid split">
            <Panel>
              {!list.length && <Empty>No experiments match this filter.</Empty>}
              {list.map((e) => (
                <button key={e.id} className={`list-item ${current?.id === e.id ? 'active' : ''}`} onClick={() => setOpen(e.id)}>
                  <b>{e.name}</b><span>{CATEGORY_LABEL[e.category]}</span><small>{new Date(e.updatedAt).toLocaleString()}</small>
                </button>
              ))}
            </Panel>
            {current && <ExperimentDetail key={current.id} experiment={current} />}
          </div>
        </>
      )}
    </div>
  );
}