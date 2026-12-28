import type { Mutation } from '../types';
import { translate, type Codon } from './dna';

export type Effect = 'Silent' | 'Missense' | 'Nonsense' | 'Frameshift' | 'In-frame indel' | 'Stop-loss' | 'Start codon lost' | 'Outside coding region';

export const EFFECT_TEXT: Record<Effect, string> = {
  Silent: 'The DNA changed but the amino acid sequence did not, because the genetic code is redundant. Silent changes can still affect splicing or translation speed in real cells.',
  Missense: 'One amino acid was replaced by another. The effect ranges from negligible to severe, depending on the chemistry and position of the residue.',
  Nonsense: 'A premature stop codon was created, truncating the protein. Truncated proteins are often non-functional.',
  Frameshift: 'The number of inserted or deleted bases is not a multiple of three, so every downstream codon is read differently.',
  'In-frame indel': 'A multiple of three bases was added or removed, so amino acids change locally while the downstream reading frame is preserved.',
  'Stop-loss': 'The stop codon was changed, so translation continues beyond the normal end of the protein.',
  'Start codon lost': 'The original ATG start codon was disrupted. Normal initiation cannot occur; a cell might use a downstream start or make no protein.',
  'Outside coding region': 'The change lies outside the modelled open reading frame, so the translated protein is unchanged. Real regulatory regions can still matter.',
};

export function validateMutation(seq: string, m: Mutation): string {
  const max = m.type === 'insertion' ? seq.length + 1 : seq.length;
  if (!Number.isInteger(m.position) || m.position < 1 || m.position > max) return `Position must be a whole number from 1 to ${max}.`;
  if (m.type === 'substitution') {
    if (!/^[ATGC]$/.test(m.bases)) return 'Choose one replacement base.';
    if (seq[m.position - 1] === m.bases) return `Position ${m.position} is already ${m.bases}. Pick a different base.`;
  }
  if (m.type === 'insertion' && !/^[ATGC]{1,30}$/.test(m.bases)) return 'Enter 1–30 bases (A, T, G, C) to insert.';
  if (m.type === 'deletion') {
    if (!Number.isInteger(m.length) || m.length < 1 || m.position - 1 + m.length > seq.length) return 'Deletion length must fit inside the sequence.';
    if (m.length >= seq.length) return 'Cannot delete the whole sequence.';
  }
  return '';
}

export interface MutationResult {
  mutated: string; alignedRef: string; alignedMut: string; changed: number[];
  refProtein: Codon[]; mutProtein: Codon[]; effect: Effect;
}

export function mutate(seq: string, m: Mutation): MutationResult {
  const i = m.position - 1;
  const added = m.type === 'deletion' ? '' : m.bases;
  const removed = m.type === 'insertion' ? 0 : m.type === 'deletion' ? m.length : 1;
  const mutated = seq.slice(0, i) + added + seq.slice(i + removed);
  const span = Math.max(added.length, removed);
  const alignedRef = seq.slice(0, i) + seq.slice(i, i + removed).padEnd(span, '-') + seq.slice(i + removed);
  const alignedMut = seq.slice(0, i) + added.padEnd(span, '-') + seq.slice(i + removed);
  const changed = Array.from({ length: span }, (_, k) => i + k);

  // Reading frame: first ATG of the reference, otherwise position 1
  const atg = seq.indexOf('ATG');
  const start = Math.max(atg, 0);
  const delta = mutated.length - seq.length;
  const refProtein = translate(seq, start);
  const hasStop = refProtein.at(-1)?.aa === '*';
  const orfEnd = start + refProtein.length * 3;
  const upstream = i + removed <= start;
  const downstream = hasStop && i >= orfEnd;
  const mutStart = upstream ? start + delta : start;
  const startLost = atg >= 0 && !upstream && i < start + 3 && mutated.slice(start, start + 3) !== 'ATG';
  const mutProtein = startLost ? [] : translate(mutated, mutStart);

  const a = refProtein.map((c) => c.aa).join('');
  const b = mutProtein.map((c) => c.aa).join('');
  const stopA = a.indexOf('*'), stopB = b.indexOf('*');
  const premature = stopB >= 0 && stopB < (stopA >= 0 ? stopA : a.length) + Math.min(0, delta / 3);

  let effect: Effect;
  if (upstream || downstream) effect = 'Outside coding region';
  else if (startLost) effect = 'Start codon lost';
  else if (delta % 3 !== 0) effect = 'Frameshift';
  else if (a === b) effect = 'Silent';
  else if (premature) effect = 'Nonsense';
  else if (hasStop && (stopB < 0 || stopB > stopA + delta / 3)) effect = 'Stop-loss';
  else effect = delta === 0 ? 'Missense' : 'In-frame indel';

  return { mutated, alignedRef, alignedMut, changed, refProtein, mutProtein, effect };
}