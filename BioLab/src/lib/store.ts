import { useSyncExternalStore } from 'react';
import type { Activity, Category, Experiment, LabState, Payload, Settings } from '../types';

const KEY = 'biolab:v1';
export const emptyState = (): LabState => ({
  experiments: [], activity: [], offspringTotal: 0,
  runs: { genetics: 0, punnett: 0, dna: 0, mutation: 0, evolution: 0 },
  challenge: { score: 0, streak: 0, best: 0, byType: {} },
  settings: { userName: '', reducedMotion: false },
});

export function parseState(json: string): LabState {
  const d = JSON.parse(json) as Partial<LabState>;
  if (!d || !Array.isArray(d.experiments)) throw new Error('Not a BioLab data file.');
  const valid = d.experiments.every((e) => e && typeof e.id === 'string' && typeof e.name === 'string'
    && e.category in emptyState().runs && e.params && e.metrics && Array.isArray(e.table));
  if (!valid) throw new Error('The file contains malformed experiments.');
  const base = emptyState();
  return { ...base, ...d, experiments: d.experiments, activity: Array.isArray(d.activity) ? d.activity : [],
    runs: { ...base.runs, ...d.runs }, challenge: { ...base.challenge, ...d.challenge }, settings: { ...base.settings, ...d.settings } };
}

export let storageError = '';
function load(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseState(raw) : emptyState();
  } catch {
    storageError = 'Saved data could not be read. A fresh workspace has been opened.';
    try { localStorage.setItem(`${KEY}:backup`, localStorage.getItem(KEY) ?? ''); } catch { /* storage unavailable */ }
    return emptyState();
  }
}

let state = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
function set(next: LabState) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageError = ''; }
  catch { storageError = 'Could not save: browser storage is full or blocked.'; }
  emit();
}
window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); emit(); } });
export const useStore = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state);

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const log = (text: string, category: Activity['category']): Activity[] =>
  [{ id: uid(), text, category, at: Date.now() }, ...state.activity].slice(0, 60);

export const actions = {
  recordRun(category: Category, text: string, offspring = 0) {
    set({ ...state, runs: { ...state.runs, [category]: state.runs[category] + 1 },
      offspringTotal: state.offspringTotal + offspring, activity: log(text, category) });
  },
  create(payload: Payload, name: string, notes: string): string {
    const now = Date.now(), id = uid();
    const exp: Experiment = { ...payload, id, name, notes, createdAt: now, updatedAt: now };
    // Live calculators count as "conducted" when first saved
    const runs = payload.category === 'punnett' || payload.category === 'dna'
      ? { ...state.runs, [payload.category]: state.runs[payload.category] + 1 } : state.runs;
    set({ ...state, runs, experiments: [exp, ...state.experiments], activity: log(`Saved “${name}”`, payload.category) });
    return id;
  },
  overwrite(id: string, payload: Payload, name: string, notes: string) {
    set({ ...state, activity: log(`Updated “${name}”`, payload.category),
      experiments: state.experiments.map((e) => e.id === id
        ? { ...payload, id, name, notes, createdAt: e.createdAt, updatedAt: Date.now() } : e) });
  },
  edit(id: string, patch: { name?: string; notes?: string }) {
    set({ ...state, experiments: state.experiments.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: Date.now() } : e)) });
  },
  remove(id: string) {
    const exp = state.experiments.find((e) => e.id === id);
    if (!exp) return;
    set({ ...state, experiments: state.experiments.filter((e) => e.id !== id), activity: log(`Deleted “${exp.name}”`, exp.category) });
  },
  answer(type: string, correct: boolean, points: number) {
    const c = state.challenge, t = c.byType[type] ?? { attempts: 0, correct: 0 };
    const streak = correct ? c.streak + 1 : 0;
    set({ ...state, activity: log(`${correct ? 'Solved' : 'Attempted'} a challenge: ${type}`, 'challenge'),
      challenge: { score: c.score + (correct ? points : 0), streak, best: Math.max(c.best, streak),
        byType: { ...c.byType, [type]: { attempts: t.attempts + 1, correct: t.correct + (correct ? 1 : 0) } } } });
  },
  settings(patch: Partial<Settings>) { set({ ...state, settings: { ...state.settings, ...patch } }); },
  replace(next: LabState) { set(next); },
  reset() { set(emptyState()); },
};