import { useState, type ChangeEvent } from 'react';
import { Field, PageHeader, Panel } from '../components/ui';
import { download } from '../lib/export';
import { actions, parseState, useStore } from '../lib/store';

export default function Settings() {
  const state = useStore();
  const [message, setMessage] = useState('');
  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target, file = input.files?.[0];
    if (!file) return;
    try {
      const next = parseState(await file.text());
      if (window.confirm(`Replace current data with ${next.experiments.length} experiment(s) from this file?`)) {
        actions.replace(next); setMessage('Backup restored.');
      }
    } catch (err) {
      setMessage(`Import failed: ${err instanceof Error ? err.message : 'unreadable file'}`);
    }
    input.value = '';
  };
  return (
    <div className="stack">
      <PageHeader title="Settings">Preferences and data stored in this browser.</PageHeader>
      <Panel title="Preferences">
        <Field label="Your name (shown on the dashboard)"><input maxLength={40} value={state.settings.userName} onChange={(e) => actions.settings({ userName: e.target.value })} /></Field>
        <label className="check"><input type="checkbox" checked={state.settings.reducedMotion} onChange={(e) => actions.settings({ reducedMotion: e.target.checked })} /> Reduce motion</label>
      </Panel>
      <Panel title="Data">
        <div className="row">
          <button onClick={() => download('biolab-backup.json', JSON.stringify(state, null, 2), 'application/json')}>Download backup</button>
          <label className="file">Restore backup <input type="file" accept="application/json,.json" onChange={restore} /></label>
          <button className="danger" onClick={() => { if (window.confirm('Erase all experiments, progress and settings?')) { actions.reset(); setMessage('All data erased.'); } }}>Erase all data</button>
        </div>
        <p role="status" className="muted">{message}</p>
      </Panel>
    </div>
  );
}