import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { explainExperiment, findTopic, TOPICS } from '../lib/assistant';
import { useStore } from '../lib/store';
import type { Page } from '../types';

export default function Assistant({ open, page, onClose }: { open: boolean; page: Page; onClose: () => void }) {
  const { experiments } = useStore();
  const [log, setLog] = useState<{ q: string; a: string }[]>([]);
  const [text, setText] = useState('');
  const say = (q: string, a: string) => setLog((l) => [{ q, a }, ...l].slice(0, 20));
  const relevant = TOPICS.filter((t) => t.pages.includes(page));
  const suggestions = relevant.length ? relevant : TOPICS.slice(0, 5);
  const latest = [...experiments].sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const ask = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const topic = findTopic(text);
    say(text, topic ? `${topic.title}\n${topic.body}` : 'I don’t have a built-in entry for that. Try a term such as allele, codon, frameshift, drift or mitochondria.');
    setText('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween' }} aria-label="Lab assistant">
          <div className="panel-head"><h2>Lab assistant</h2><button className="icon" aria-label="Close assistant" onClick={onClose}><X size={18} /></button></div>
          <p className="muted small">A built-in reference guide with prepared explanations. It is not an AI model.</p>
          <div className="row">
            {suggestions.map((t) => <button key={t.title} className="chip" onClick={() => say(t.title, t.body)}>{t.title}</button>)}
            <button className="chip" disabled={!latest} onClick={() => latest && say('Explain my latest result', explainExperiment(latest))}>
              {latest ? 'Explain my latest result' : 'Save a result to have it explained'}
            </button>
          </div>
          <form onSubmit={ask} className="row nowrap">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about a concept" aria-label="Question" />
            <button className="primary">Ask</button>
          </form>
          <div className="stack">
            {log.map((m, i) => <div key={log.length - i} className="answer"><b>{m.q}</b><p className="pre">{m.a}</p></div>)}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}