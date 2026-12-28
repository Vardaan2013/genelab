import { useState } from 'react';
import { Save } from 'lucide-react';
import { actions, storageError, useStore } from '../lib/store';
import type { Experiment, Payload } from '../types';
import { Field, Panel } from './ui';

export default function SaveBar({ payload, experiment, suggested }: { payload: Payload | null; experiment?: Experiment; suggested: string }) {
  const { experiments } = useStore();
  const [id, setId] = useState(experiment?.id);
  const [name, setName] = useState(experiment?.name ?? '');
  const [notes, setNotes] = useState(experiment?.notes ?? '');
  const [status, setStatus] = useState('');
  const linked = experiments.some((e) => e.id === id);

  const save = (asNew: boolean) => {
    if (!payload) return;
    const finalName = name.trim() || suggested;
    if (!asNew && id && linked) actions.overwrite(id, payload, finalName, notes);
    else setId(actions.create(payload, finalName, notes));
    setName(finalName);
    setStatus(storageError || `Saved “${finalName}”.`);
  };

  return (
    <Panel title="Lab notebook">
      {!payload && <p className="muted">Produce a valid result to save it.</p>}
      <div className="grid two">
        <Field label="Experiment name"><input value={name} maxLength={80} placeholder={suggested} onChange={(e) => { setName(e.target.value); setStatus(''); }} /></Field>
        <Field label="Notes"><textarea rows={2} value={notes} maxLength={2000} onChange={(e) => { setNotes(e.target.value); setStatus(''); }} /></Field>
      </div>
      <div className="row">
        <button className="primary" disabled={!payload} onClick={() => save(false)}><Save size={15} /> {linked ? 'Update experiment' : 'Save experiment'}</button>
        {linked && <button disabled={!payload} onClick={() => save(true)}>Save as new</button>}
        <span role="status" className="muted">{status}</span>
      </div>
    </Panel>
  );
}	