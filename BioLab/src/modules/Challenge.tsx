import { useState } from 'react';
import { motion } from 'framer-motion';
import { Line, LineChart, XAxis, YAxis } from 'recharts';
import CellDiagram from '../components/CellDiagram';
import { axis, Chart, COLORS, DataTable, Empty, Field, PageHeader, Panel, Stat } from '../components/ui';
import { CHALLENGE_TYPES, makeQuestion, POINTS, type ChallengeType, type Difficulty, type Question } from '../lib/challenges';
import { actions, useStore } from '../lib/store';

export default function Challenge() {
  const { challenge } = useStore();
  const [type, setType] = useState<ChallengeType | 'Mixed'>('Mixed');
  const [level, setLevel] = useState<Difficulty>('Easy');
  const [question, setQuestion] = useState<{ q: Question; level: Difficulty; id: number } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const next = () => { setQuestion({ q: makeQuestion(type, level), level, id: Date.now() }); setChosen(null); };
  const answer = (option: string) => {
    if (!question || chosen !== null) return;
    setChosen(option);
    actions.answer(question.q.type, option === question.q.answer, POINTS[question.level]);
  };
  const q = question?.q;
  const graph = q?.graph?.[0].map((_, g) => Object.fromEntries([['generation', g], ...q.graph!.map((run, i) => [`r${i}`, run[g].p])]));

  return (
    <div className="stack">
      <PageHeader title="Challenge Mode">Randomised questions with explanations. Easy 10, Medium 20, Hard 30 points.</PageHeader>
      <div className="stats">
        <Stat label="Score" value={challenge.score} /><Stat label="Current streak" value={challenge.streak} /><Stat label="Best streak" value={challenge.best} />
      </div>
      <Panel>
        <div className="row end">
          <Field label="Topic"><select value={type} onChange={(e) => setType(e.target.value as ChallengeType | 'Mixed')}><option>Mixed</option>{CHALLENGE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Difficulty"><select value={level} onChange={(e) => setLevel(e.target.value as Difficulty)}>{Object.keys(POINTS).map((d) => <option key={d}>{d}</option>)}</select></Field>
          <button className="primary" onClick={next}>{question ? (chosen === null ? 'Skip question' : 'Next question') : 'Start'}</button>
        </div>
      </Panel>
      {!q || !question ? <Panel><Empty>Choose a topic and difficulty, then press Start.</Empty></Panel> : (
        <motion.div key={question.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Panel title={`${q.type} · ${question.level}`}>
            <p className="prompt">{q.prompt}</p>
            {q.detail && <pre>{q.detail}</pre>}
            {q.cell && <div className="quiz-cell"><CellDiagram kind={q.cell.kind} selected={q.cell.organelle} /></div>}
            {graph && (
              <Chart>
                <LineChart data={graph}>
                  <XAxis dataKey="generation" {...axis} /><YAxis domain={[0, 1]} {...axis} />
                  {q.graph!.map((_, i) => <Line key={i} dataKey={`r${i}`} stroke={COLORS[i]} dot={false} isAnimationActive={false} />)}
                </LineChart>
              </Chart>
            )}
            <div className="options">
              {q.options.map((o) => (
                <button key={o} disabled={chosen !== null} onClick={() => answer(o)}
                  className={chosen === null ? '' : o === q.answer ? 'right' : o === chosen ? 'wrong' : ''}>{o}</button>
              ))}
            </div>
            {chosen !== null && (
              <div className="answer" role="status">
                <b>{chosen === q.answer ? `Correct, +${POINTS[question.level]}` : `Not quite. Answer: ${q.answer}`}</b>
                <p className="pre">{q.explanation}</p>
              </div>
            )}
          </Panel>
        </motion.div>
      )}
      <Panel title="Progress">
        {!Object.keys(challenge.byType).length ? <Empty>Answer a question to start tracking progress.</Empty> : (
          <DataTable rows={Object.entries(challenge.byType).map(([t, v]) => ({ Topic: t, Attempts: v.attempts, Correct: v.correct, Accuracy: `${Math.round((v.correct / v.attempts) * 100)}%` }))} />
        )}
      </Panel>
    </div>
  );
}