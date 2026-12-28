import { pick } from './random';

export const BASES = ['A', 'T', 'G', 'C'] as const;
export const MAX_LENGTH = 5000;
const PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };

/** Strips FASTA headers, spaces and numbering; reports any other non-ATGC characters. */
export function parseDna(raw: string) {
  const sequence = raw.split('\n').filter((l) => !l.startsWith('>')).join('').replace(/[\s\d]/g, '').toUpperCase();
  const invalid = [...new Set(sequence.replace(/[ATGC]/g, ''))];
  let error = '';
  if (!sequence) error = 'Enter a DNA sequence.';
  else if (invalid.length) error = `Invalid character(s): ${invalid.join(', ')}. Only A, T, G and C are allowed${invalid.includes('U') ? ' (U belongs to RNA)' : ''}.`;
  else if (sequence.length > MAX_LENGTH) error = `Sequence exceeds ${MAX_LENGTH} bases.`;
  return { sequence, error };
}

export const complement = (s: string) => [...s].map((b) => PAIR[b] ?? '-').join('');
export const reverseComplement = (s: string) => [...complement(s)].reverse().join('');
export const transcribe = (s: string) => s.replace(/T/g, 'U'); // input is the coding strand
export const gcContent = (s: string) => (s.length ? ((s.match(/[GC]/g)?.length ?? 0) / s.length) * 100 : 0);
export const composition = (s: string) => BASES.map((base) => ({ base, count: s.split(base).length - 1 }));
export const randomDna = (n: number) => Array.from({ length: n }, () => pick(BASES)).join('');

// Standard genetic code (NCBI table 1), codons ordered T, C, A, G
const ORDER = 'TCAG';
const AMINO = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
export const translateCodon = (c: string) => AMINO[16 * ORDER.indexOf(c[0]) + 4 * ORDER.indexOf(c[1]) + ORDER.indexOf(c[2])];

export const AA_NAME: Record<string, string> = {
  A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly', H: 'His', I: 'Ile',
  L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser', T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val', '*': 'STOP',
};

export interface Codon { codon: string; aa: string }
/** Reads codons from `start` and halts at (and includes) the first stop. */
export function translate(seq: string, start = 0): Codon[] {
  const out: Codon[] = [];
  for (let i = start; i + 3 <= seq.length; i += 3) {
    const codon = seq.slice(i, i + 3);
    out.push({ codon, aa: translateCodon(codon) });
    if (out[out.length - 1].aa === '*') break;
  }
  return out;
}
export const proteinString = (c: Codon[]) => c.map((x) => AA_NAME[x.aa]).join('-') || '(none)';

/** frame 1–3 = fixed reading frame; 0 = begin at the first ATG. Returns -1 if there is no ATG. */
export const frameStart = (seq: string, frame: number) => (frame === 0 ? seq.indexOf('ATG') : frame - 1);

export function randomGene(codons = 8): string {
  let body = '';
  while (body.length < codons * 3) {
    const c = randomDna(3);
    if (translateCodon(c) !== '*') body += c;
  }
  return `ATG${body}${pick(['TAA', 'TAG', 'TGA'])}`;
}