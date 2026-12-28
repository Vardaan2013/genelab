import { useState } from 'react';
import { motion } from 'framer-motion';
import CellDiagram from '../components/CellDiagram';
import { PageHeader, Panel } from '../components/ui';
import { ORGANELLES, type CellKind } from '../data/cells';

export default function CellExplorer() {
  const [kind, setKind] = useState<CellKind>('animal');
  const [selected, setSelected] = useState('nucleus');
  const [labels, setLabels] = useState(true);
  const list = ORGANELLES.filter((o) => o.cells.includes(kind));
  const info = list.find((o) => o.id === selected) ?? list[0];
  return (
    <div className="stack">
      <PageHeader title="Cell Explorer">Select a structure in the diagram. Schematic only: not to scale, and real cells contain many more of each organelle.</PageHeader>
      <div className="grid wide">
        <Panel title={kind === 'animal' ? 'Animal cell' : 'Plant cell'} actions={<>
          {(['animal', 'plant'] as const).map((k) => <button key={k} className={kind === k ? 'chip on' : 'chip'} onClick={() => setKind(k)}>{k === 'animal' ? 'Animal' : 'Plant'}</button>)}
          <label className="check"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> Labels</label>
        </>}>
          <CellDiagram kind={kind} selected={info.id} onSelect={setSelected} labels={labels} />
        </Panel>
        <Panel>
          <motion.div key={info.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} aria-live="polite">
            <h2>{info.name}</h2>
            <h3>Function</h3><p>{info.role}</p>
            <h3>How it works</h3><p>{info.detail}</p>
            <h3>Location</h3><p>{info.location}</p>
            <p className="muted small">Found in: {info.cells.join(' and ')} cells</p>
          </motion.div>
        </Panel>
      </div>
    </div>
  );
}