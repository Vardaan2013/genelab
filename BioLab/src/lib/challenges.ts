import { ORGANISMS } from '../data/organisms';
import { ORGANELLES, type CellKind } from '../data/cells';
import { complement, proteinString, randomGene, reverseComplement, randomDna, translateCodon, BASES } from './dna';
import { fullGenotype, gametes, fuse, genotypeLabel } from './genetics';
import { mutate } from './mutation';
import { simulate, type Generation } from './evolution';
import { newSeed, pick, randInt, shuffle } from './random';
import type { Copies, Mutation } from '../types';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export const POINTS: Record<Difficulty, number> = { Easy: 10, Medium: 20, Hard: 30 };
export const CHALLENGE_TYPES = ['Genotype', 'Punnett square', 'Complementary DNA', 'Mutation type', 'Evolution graph', 'Organelle'] as const;
export type ChallengeType = (typeof CHALLENGE_TYPES)[number];

export interface Question {
  type: ChallengeType; prompt: string; detail?: string; options: string[]; answer: string; explanation: string;
  graph?: Generation[][]; cell?: { kind: CellKind; organelle: string };
}
const options = (answer: string, pool: string[], size = 4) =>
  shuffle([answer, ...shuffle([...new Set(pool)].filter((o) => o !== answer)).slice(0, size - 1)]);

function genotypeQ(d: Difficulty): Question {
  const t = pick(ORGANISMS[0].traits);
  const all = ([0, 1, 2] as Copies[]).map((c) => genotypeLabel(t, c));
  const type = 'Genotype';
  if (d === 'Easy') {
    const c = pick([0, 1, 2] as const);
    const word = ['homozygous recessive', 'heterozygous', 'homozygous dominant'][c];
    return { type, prompt: `Which genotype is ${word} for ${t.name.toLowerCase()}?`, options: shuffle(all), answer: all[c],
      explanation: `${all[c]} is ${word}. The capital letter marks the dominant allele.` };
  }
  if (d === 'Medium') return { type, options: shuffle(all), answer: all[1],
    prompt: `A ${t.phenotypes[2]} parent crossed with a ${t.phenotypes[0]} parent gives about half ${t.phenotypes[2]} and half ${t.phenotypes[0]} offspring. What is the ${t.phenotypes[2]} parent’s genotype?`,
    explanation: `Recessive offspring must receive a recessive allele from both parents, so the dominant parent is ${all[1]}.` };
  return { type, options: ['1/3', '2/3', '1/2', '3/4'], answer: '2/3',
    prompt: `Two ${all[1]} parents are crossed. An offspring shows ${t.phenotypes[2]}. What is the probability it is heterozygous?`,
    explanation: `Among dominant-phenotype offspring the ratio is 1 ${all[2]} : 2 ${all[1]}, so the conditional probability is 2/3.` };
}

function punnettQ(d: Difficulty): Question {
  const n = d === 'Hard' ? 2 : 1;
  const traits = shuffle(ORGANISMS[0].traits).slice(0, n);
  const parent = () => traits.map(() => (d === 'Easy' ? pick([0, 1, 2] as const) : 1));
  const p1 = parent(), p2 = parent();
  const a = pick(gametes(traits, p1)), b = pick(gametes(traits, p2));
  const answer = fullGenotype(traits, fuse(a, b));
  let pool: Copies[][] = [[]];
  traits.forEach(() => { pool = pool.flatMap((g) => ([0, 1, 2] as Copies[]).map((c) => [...g, c])); });
  return { type: 'Punnett square', answer, options: options(answer, pool.map((g) => fullGenotype(traits, g)), n === 1 ? 3 : 4),
    prompt: 'Complete the Punnett square cell: which genotype results from these two gametes?',
    detail: `Parents: ${fullGenotype(traits, p1)} × ${fullGenotype(traits, p2)}\nGametes combining: [${a.label}] + [${b.label}]`,
    explanation: `A cell combines one allele per gene from each gamete, giving ${answer}.` };
}

function dnaQ(d: Difficulty): Question {
  const seq = randomDna(d === 'Easy' ? 5 : d === 'Medium' ? 9 : 12);
  const hard = d === 'Hard';
  const answer = hard ? reverseComplement(seq) : complement(seq);
  const wrong = [hard ? complement(seq) : reverseComplement(seq), seq];
  while (wrong.length < 8) {
    const i = randInt(seq.length);
    wrong.push(answer.slice(0, i) + pick(BASES.filter((x) => x !== answer[i])) + answer.slice(i + 1));
  }
  return { type: 'Complementary DNA', answer, options: options(answer, wrong),
    prompt: hard ? 'Write the reverse complement, read 5′→3′.' : 'Which is the complementary strand, written 3′→5′?',
    detail: `5′-${seq}-3′`, explanation: `Pair A↔T and G↔C${hard ? ', then reverse the result to read 5′→3′' : ''}.` };
}

function mutationQ(d: Difficulty): Question {
  const target = pick(['Silent', 'Missense', 'Nonsense', 'Frameshift'] as const);
  const length = d === 'Easy' ? 3 : d === 'Medium' ? 5 : 8;
  for (;;) {
    const seq = randomGene(length);
    const position = 4 + randInt(length * 3);
    const m: Mutation = target === 'Frameshift'
      ? { type: pick(['insertion', 'deletion'] as const), position, bases: pick(BASES), length: 1 }
      : { type: 'substitution', position, bases: pick(BASES.filter((b) => b !== seq[position - 1])), length: 1 };
    const r = mutate(seq, m);
    if (r.effect !== target) continue;
    const spaced = (s: string) => s.match(/.{1,3}/g)?.join(' ') ?? s;
    const proteins = `\n${proteinString(r.refProtein)}\n→ ${proteinString(r.mutProtein)}`;
    return { type: 'Mutation type', prompt: 'What kind of mutation is this?', answer: target,
      options: ['Silent', 'Missense', 'Nonsense', 'Frameshift'],
      detail: `Original: ${spaced(seq)}\nMutant:   ${spaced(r.mutated)}${d === 'Easy' ? proteins : ''}`,
      explanation: `${target}. ${proteins.trim()}${target === 'Silent' ? `\nBoth codons encode the same amino acid (e.g. ${translateCodon(seq.slice(position - 1 - ((position - 1) % 3), position + 2 - ((position - 1) % 3)))}).` : ''}` };
  }
}

function evolutionQ(d: Difficulty): Question {
  const cases = [
    { answer: 'Selection favouring the dominant phenotype', traitId: 'moth', envId: 'soot', p0: 0.3 },
    { answer: 'Selection favouring the recessive phenotype', traitId: 'moth', envId: 'lichen', p0: 0.6 },
    { answer: 'Heterozygote advantage', traitId: 'resist', envId: 'pathogen', p0: 0.1 },
    { answer: 'Genetic drift without selection', traitId: 'moth', envId: 'neutral', p0: 0.5 },
  ];
  const c = pick(cases);
  const drift = c.envId === 'neutral';
  const n = drift ? 30 : d === 'Easy' ? 2000 : d === 'Medium' ? 500 : 200;
  const graph = Array.from({ length: 5 }, () => simulate({ ...c, n0: n, capacity: n, mutation: 0, drift: true, generations: 50,
    strength: d === 'Hard' ? 0.3 : 0.5, seed: newSeed() }));
  return { type: 'Evolution graph', graph, answer: c.answer, options: cases.map((x) => x.answer),
    prompt: 'Five replicate populations show these frequencies of allele A. What process best explains them?',
    explanation: `${c.answer}. Directional selection moves all replicates the same way, heterozygote advantage holds them at an intermediate balance, and drift makes them diverge.` };
}

function organelleQ(d: Difficulty): Question {
  const kind: CellKind = d === 'Easy' ? 'animal' : pick(['animal', 'plant'] as const);
  const list = ORGANELLES.filter((o) => o.cells.includes(kind));
  const o = pick(list);
  const base = { type: 'Organelle' as const, answer: o.name, options: options(o.name, list.map((x) => x.name)),
    explanation: `${o.name}: ${o.role}` };
  return d === 'Hard'
    ? { ...base, prompt: `Which structure has this function in a ${kind} cell?`, detail: o.role, explanation: o.detail }
    : { ...base, prompt: `Name the highlighted structure in this ${kind} cell.`, cell: { kind, organelle: o.id } };
}

const MAKERS: Record<ChallengeType, (d: Difficulty) => Question> = {
  Genotype: genotypeQ, 'Punnett square': punnettQ, 'Complementary DNA': dnaQ,
  'Mutation type': mutationQ, 'Evolution graph': evolutionQ, Organelle: organelleQ,
};
export const makeQuestion = (type: ChallengeType | 'Mixed', d: Difficulty) =>
  MAKERS[type === 'Mixed' ? pick(CHALLENGE_TYPES) : type](d);