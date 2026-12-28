import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, Printer, Trash2 } from 'lucide-react';
import { actions } from '../lib/store';
import { exportCsv } from '../lib/export';
import { CATEGORY_LABEL, go, type Experiment } from '../types';
import { DataTable, Field, Panel } from './ui';

function Body({ e }: { e: Experiment }) {
  return (
    <>
      <p>{e.summary}</p>
      <dl className="metrics">{Object.entries(e.metrics).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <DataTable rows={e.table} />
    </>
  );
}

export default function ExperimentDetail({ experiment: e }: { experiment: Experiment }) {
  const [report, setReport] = useState(false);
  const [name, setName] = useState(e.name);
  const rename = () => (name.trim() ? actions.edit(e.id, { name: name.trim() }) : setName(e.name));
  return (
    <Panel title="Experiment details">
      <Field label="Name (press Enter or click away to rename)">
        <input value={name} maxLength={80} onChange={(x) => setName(x.target.value)} onBlur={rename} onKeyDown={(x) => x.key === 'Enter' && rename()} />
      </Field>
      <p className="muted small">{CATEGORY_LABEL[e.category]} · created {new Date(e.createdAt).toLocaleString()} · updated {new Date(e.updatedAt).toLocaleString()}</p>
      <Field label="Notes (saved automatically)">
        <textarea rows={3} value={e.notes} maxLength={2000} onChange={(x) => actions.edit(e.id, { notes: x.target.value })} />
      </Field>
      <Body e={e} />
      <div className="row">
        <button className="primary" onClick={() => go(e.category, e.id)}><ExternalLink size={15} /> Reopen</button>
        <button onClick={() => exportCsv([e], e.name)}><Download size={15} /> CSV</button>
        <button onClick={() => setReport(true)}><Printer size={15} /> Report</button>
        <button className="danger" onClick={() => window.confirm(`Delete “${e.name}”? This cannot be undone.`) && actions.remove(e.id)}><Trash2 size={15} /> Delete</button>
      </div>
      {report && createPortal(
        <div className="report-overlay">
          <article className="report">
            <div className="row no-print"><button onClick={() => window.print()}>Print / save as PDF</button><button onClick={() => setReport(false)}>Close</button></div>
            <p>BioLab · Experiment report · {new Date().toLocaleDateString()}</p>
            <h1>{e.name}</h1>
            <p>{CATEGORY_LABEL[e.category]} · {new Date(e.createdAt).toLocaleString()}</p>
            <Body e={e} />
            <h3>Notes</h3><p className="pre">{e.notes || 'No notes recorded.'}</p>
            <p><small>Results come from a simplified educational model.</small></p>
          </article>
        </div>, document.body)}
    </Panel>
  );
}