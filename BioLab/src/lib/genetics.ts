import type { Copies } from '../types';
import type { Trait } from '../data/organisms';
import type { Rng } from './random';

export interface Outcome { genotype: Copies[]; label: string; phenotype: string; prob: number }
export interface Group { label: string; prob: number }

export const genotypeLabel = (t: Trait, c: Copies) =>
  c === 2 ? t.symbols[0] + t.symbols[0] : c === 1 ? t.symbols[0] + t.symbols[1] : t.symbols[1] + t.symbols[1];
export const fullGenotype = (ts: Trait[], g: Copies[]) => ts.map((t, i) => genotypeLabel(t, g[i])).join(' ');
export const fullPhenotype = (ts: Trait[], g: Copies[]) => ts.map((t, i) => t.phenotypes[g[i]]).join(' · ');
export const zygosity = (c: Copies) => (c === 2 ? 'homozygous dominant' : c === 1 ? 'heterozygous' : 'homozygous recessive');

/** Exact offspring distribution. Assumes independent assortment (unlinked genes). */
export function cross(traits: Trait[], p1: Copies[], p2: Copies[]): Outcome[] {
  let acc: { genotype: Copies[]; prob: number }[] = [{ genotype: [], prob: 1 }];
  traits.forEach((_, i) => {
    const a = p1[i] / 2, b = p2[i] / 2; // chance each parent passes on the first allele
    const locus: [Copies, number][] = [[2, a * b], [1, a * (1 - b) + b * (1 - a)], [0, (1 - a) * (1 - b)]];
    acc = acc.flatMap((o) => locus.filter(([, p]) => p > 0).map(([c, p]) => ({ genotype: [...o.genotype, c], prob: o.prob * p })));
  });
  return acc.map((o) => ({ ...o, label: fullGenotype(traits, o.genotype), phenotype: fullPhenotype(traits, o.genotype) }));
}

export function group(outcomes: Outcome[], key: 'label' | 'phenotype'): Group[] {
  const map = new Map<string, number>();
  outcomes.forEach((o) => map.set(o[key], (map.get(o[key]) ?? 0) + o.prob));
  return [...map].map(([label, prob]) => ({ label, prob })).sort((a, b) => b.prob - a.prob);
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export function ratio(groups: Group[], loci: number): string {
  const ints = groups.map((g) => Math.round(g.prob * 4 ** loci));
  const d = ints.reduce(gcd, 0) || 1;
  return ints.map((n) => n / d).join(' : ');
}
export const pct = (p: number) => `${+(p * 100).toFixed(2)}%`;

export interface Gamete { alleles: number[]; label: string }
/** All 2^n gametes, repeats included, so every Punnett cell is equally likely. */
export function gametes(traits: Trait[], g: Copies[]): Gamete[] {
  let acc: number[][] = [[]];
  g.forEach((c) => {
    const pair = c === 2 ? [1, 1] : c === 1 ? [1, 0] : [0, 0];
    acc = acc.flatMap((prefix) => pair.map((a) => [...prefix, a]));
  });
  return acc.map((alleles) => ({ alleles, label: alleles.map((a, i) => traits[i].symbols[a ? 0 : 1]).join(' ') }));
}
export const fuse = (a: Gamete, b: Gamete) => a.alleles.map((x, i) => (x + b.alleles[i]) as Copies);

export function sampleOffspring(p1: Copies[], p2: Copies[], count: number, rng: Rng): Copies[][] {
  return Array.from({ length: count }, () =>
    p1.map((c, i) => ((rng() < c / 2 ? 1 : 0) + (rng() < p2[i] / 2 ? 1 : 0)) as Copies));
}

const CRITICAL_05 = [3.841, 5.991, 7.815, 9.488, 11.07, 12.592, 14.067, 15.507, 16.919, 18.307, 19.675, 21.026, 22.362,
  23.685, 24.996, 26.296, 27.587, 28.869, 30.144, 31.41, 32.671, 33.924, 35.172, 36.415, 37.652, 38.885];
export function chiSquare(observed: number[], expected: number[]) {
  const value = observed.reduce((s, o, i) => s + (o - expected[i]) ** 2 / expected[i], 0);
  const df = observed.length - 1;
  return { value, df, critical: CRITICAL_05[df - 1], lowExpected: expected.some((e) => e < 5) };
}

export function explainCross(traits: Trait[], p1: Copies[], p2: Copies[]): string[] {
  const lines = traits.map((t, i) => {
    const [lo, hi] = [p1[i], p2[i]].sort((a, b) => a - b);
    const inc = t.mode === 'incomplete';
    const head = `${t.name} (${genotypeLabel(t, p1[i])} × ${genotypeLabel(t, p2[i])}): `;
    if (lo === hi && lo !== 1) return head + `both parents are homozygous for the same allele, so every offspring is ${t.phenotypes[lo]}.`;
    if (lo === 0 && hi === 2) return head + `every offspring is heterozygous and shows ${t.phenotypes[1]}${inc ? ', an intermediate phenotype' : ', masking the recessive allele'}.`;
    if (lo === 1 && hi === 1) return head + `a heterozygous cross gives a 1:2:1 genotype ratio and a ${inc ? '1:2:1' : '3:1'} phenotype ratio.`;
    if (lo === 0) return head + `a heterozygote crossed with a recessive homozygote (a test cross) gives a 1:1 ratio.`;
    return head + `half the offspring are homozygous and half heterozygous; ${inc ? 'phenotypes split 1:1' : 'all show the dominant phenotype'}.`;
  });
  if (traits.length === 2) {
    lines.push(p1.concat(p2).every((c) => c === 1) && traits.every((t) => t.mode === 'complete')
      ? 'With two independently assorting heterozygous genes, phenotypes follow the classic 9:3:3:1 ratio.'
      : 'The two genes assort independently, so each combined probability is the product of the single-gene probabilities.');
  }
  return lines;
}