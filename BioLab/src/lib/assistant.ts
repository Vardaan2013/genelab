import { CATEGORY_LABEL, type Experiment, type Page } from '../types';
import { EFFECT_TEXT, mutate } from './mutation';

export interface Topic { title: string; pages: Page[]; keys: string[]; body: string }
const t = (title: string, pages: Page[], keys: string, body: string): Topic => ({ title, pages, keys: keys.split(' '), body });

export const TOPICS: Topic[] = [
  t('Genes and alleles', ['genetics', 'punnett'], 'gene allele genotype phenotype', 'A gene is a stretch of DNA with a function; alleles are its variants. Your genotype is the alleles you carry and the phenotype is the observable result, shaped by genes and environment.'),
  t('Dominant and recessive', ['genetics', 'punnett'], 'dominant recessive homozygous heterozygous zygosity', 'A dominant allele shows its effect with one copy (AA or Aa). A recessive phenotype needs two copies (aa). Dominance says nothing about how common or beneficial an allele is.'),
  t('Punnett squares', ['punnett', 'challenge'], 'punnett square ratio cross probability dihybrid', 'Each parent’s possible gametes form the rows and columns. Every cell is equally likely, so counting cells gives probabilities. Probabilities describe each offspring independently; small families often deviate.'),
  t('Chi-square test', ['genetics'], 'chi chi-square significance observed expected', 'Chi-square sums (observed − expected)² / expected. A value below the 5% critical value means the deviation is consistent with chance. It does not prove the model is correct.'),
  t('DNA structure', ['dna'], 'dna helix nucleotide base pair complement structure', 'DNA is two antiparallel strands. A pairs with T through two hydrogen bonds and G with C through three. One strand therefore determines the other.'),
  t('GC content', ['dna'], 'gc content composition', 'GC content is the percentage of G and C bases. GC-rich DNA usually melts at a higher temperature, mainly because of stronger base stacking.'),
  t('Transcription and translation', ['dna', 'mutation'], 'transcription translation rna mrna codon amino protein stop', 'Transcription copies DNA into RNA, with U in place of T. Ribosomes read mRNA in codons of three bases. AUG usually starts translation; UAA, UAG and UGA stop it.'),
  t('Mutation types', ['mutation', 'challenge'], 'mutation silent missense nonsense frameshift insertion deletion substitution', Object.entries(EFFECT_TEXT).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join('\n\n')),
  t('Natural selection', ['evolution'], 'selection evolution fitness adaptation environment', 'When heritable variants differ in survival or reproduction, their frequencies change. Fitness is relative to the environment; individuals do not evolve, populations do.'),
  t('Genetic drift', ['evolution'], 'drift random population size fixation', 'Drift is random change in allele frequency from sampling. It is strongest in small populations and can fix or eliminate alleles regardless of their effect.'),
  t('Diversity and Hardy–Weinberg', ['evolution'], 'diversity heterozygosity hardy weinberg equilibrium frequency', 'Without selection, mutation, migration or drift, and with random mating, genotype frequencies are p², 2pq and q². Expected heterozygosity 2pq peaks when p = 0.5.'),
  t('Cells and organelles', ['cell'], 'cell organelle nucleus mitochondria chloroplast membrane ribosome golgi vacuole wall', 'Eukaryotic cells divide work among organelles. Plant cells also have a cellulose wall, chloroplasts and usually a large central vacuole. Explore the Cell Explorer for each one.'),
];

export function findTopic(question: string): Topic | null {
  const words = question.toLowerCase().match(/[a-z-]+/g) ?? [];
  const score = (topic: Topic) => words.filter((w) => topic.keys.some((k) => w === k || w === `${k}s`)).length;
  const best = [...TOPICS].sort((a, b) => score(b) - score(a))[0];
  return score(best) ? best : null;
}

export function explainExperiment(e: Experiment): string {
  const metrics = Object.entries(e.metrics).map(([k, v]) => `• ${k}: ${v}`).join('\n');
  const note = {
    genetics: 'Observed counts come from random sampling, so they scatter around the expected probabilities. More offspring usually means a closer match.',
    punnett: 'These are exact Mendelian expectations for unlinked genes.',
    dna: 'The statistics come directly from your sequence, read as the coding strand.',
    mutation: e.category === 'mutation' ? EFFECT_TEXT[mutate(e.params.sequence, e.params.mutation).effect] : '',
    evolution: 'A change in p reflects the selection and drift settings. Rerun with other seeds before attributing a change to selection.',
  }[e.category];
  return `${e.name} (${CATEGORY_LABEL[e.category]})\n${e.summary}\n\n${metrics}\n\n${note}`;
}