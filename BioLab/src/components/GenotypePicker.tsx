import { ORGANISMS, findOrganism, type Trait } from '../data/organisms';
import { genotypeLabel, zygosity } from '../lib/genetics';
import type { Copies, CrossParams } from '../types';
import { Field } from './ui';

export function initialCross(saved: CrossParams | undefined, loci = 1): CrossParams {
  return saved ?? { organismId: 'pea', traitIds: ORGANISMS[0].traits.slice(0, loci).map((t) => t.id), p1: Array(loci).fill(1), p2: Array(loci).fill(1) };
}

export default function GenotypePicker({ value, onChange, min, max }: { value: CrossParams; onChange: (v: CrossParams) => void; min: number; max: number }) {
  const organism = findOrganism(value.organismId);
  const changeOrganism = (id: string) => {
    const traits = findOrganism(id).traits.slice(0, min);
    onChange({ organismId: id, traitIds: traits.map((t) => t.id), p1: traits.map(() => 1), p2: traits.map(() => 1) });
  };
  const toggle = (t: Trait) => {
    const i = value.traitIds.indexOf(t.id);
    if (i >= 0) {
      if (value.traitIds.length <= min) return;
      const drop = <T,>(a: T[]) => a.filter((_, k) => k !== i);
      onChange({ ...value, traitIds: drop(value.traitIds), p1: drop(value.p1), p2: drop(value.p2) });
    } else if (value.traitIds.length < max) {
      onChange({ ...value, traitIds: [...value.traitIds, t.id], p1: [...value.p1, 1], p2: [...value.p2, 1] });
    } else {
      // at the limit: replace the oldest selection
      const shift = <T,>(a: T[], x: T) => [...a.slice(1), x];
      onChange({ ...value, traitIds: shift(value.traitIds, t.id), p1: shift(value.p1, 1 as Copies), p2: shift(value.p2, 1 as Copies) });
    }
  };
  return (
    <div className="stack">
      <Field label="Organism">
        <select value={value.organismId} onChange={(e) => changeOrganism(e.target.value)}>
          {ORGANISMS.filter((o) => o.traits.length >= min).map((o) => <option key={o.id} value={o.id}>{o.name} ({o.latin})</option>)}
        </select>
      </Field>
      <p className="muted small">{organism.note}</p>
      <div className="row" role="group" aria-label="Traits">
        {organism.traits.map((t) => (
          <button key={t.id} className={value.traitIds.includes(t.id) ? 'chip on' : 'chip'} aria-pressed={value.traitIds.includes(t.id)} onClick={() => toggle(t)}>{t.name}</button>
        ))}
      </div>
      <div className="grid two">
        {(['p1', 'p2'] as const).map((key, n) => (
          <fieldset key={key}>
            <legend>Parent {n + 1}</legend>
            {value.traitIds.map((id, i) => {
              const t = organism.traits.find((x) => x.id === id)!;
              return (
                <Field key={id} label={t.name}>
                  <select value={value[key][i]} onChange={(e) => onChange({ ...value, [key]: value[key].map((c, k) => (k === i ? Number(e.target.value) as Copies : c)) })}>
                    {([2, 1, 0] as Copies[]).map((c) => (
                      <option key={c} value={c}>{genotypeLabel(t, c)} · {t.mode === 'incomplete' ? t.phenotypes[c] : zygosity(c)}</option>
                    ))}
                  </select>
                </Field>
              );
            })}
          </fieldset>
        ))}
      </div>
    </div>
  );
}