import type { EvoParams } from '../types';
import { seeded } from './random';

type Fitness = [number, number, number]; // AA, Aa, aa
export interface Environment { id: string; name: string; description: string; fitness: (s: number) => Fitness }
export interface EvoTrait { id: string; name: string; dominant: string; recessive: string; environments: Environment[] }

const env = (id: string, name: string, description: string, fitness: Environment['fitness']): Environment => ({ id, name, description, fitness });
const neutral = env('neutral', 'Neutral', 'All genotypes survive equally. Only drift and mutation act.', () => [1, 1, 1]);

export const EVO_TRAITS: EvoTrait[] = [
  { id: 'moth', name: 'Moth wing colour', dominant: 'Dark', recessive: 'Pale', environments: [
    env('soot', 'Soot-darkened bark', 'Pale moths are easier for birds to see.', (s) => [1, 1, 1 - s]),
    env('lichen', 'Lichen-covered bark', 'Dark moths are easier for birds to see.', (s) => [1 - s, 1 - s, 1]),
    neutral] },
  { id: 'mouse', name: 'Mouse coat colour', dominant: 'Dark', recessive: 'Sandy', environments: [
    env('lava', 'Dark lava field', 'Sandy mice are more visible to predators.', (s) => [1, 1, 1 - s]),
    env('dune', 'Pale sand dunes', 'Dark mice are more visible to predators.', (s) => [1 - s, 1 - s, 1]),
    neutral] },
  { id: 'resist', name: 'Protective allele (heterozygote advantage)', dominant: 'Allele A', recessive: 'Protective allele a', environments: [
    env('pathogen', 'Pathogen present', 'Heterozygotes are protected; aa carries a health cost.', (s) => [1 - s / 2, 1, 1 - s]),
    env('absent', 'Pathogen absent', 'No protection is needed, but aa still carries a cost.', (s) => [1, 1, 1 - s]),
    neutral] },
];

export const findEvoTrait = (id: string) => EVO_TRAITS.find((t) => t.id === id) ?? EVO_TRAITS[0];
export const findEnv = (traitId: string, envId: string) => {
  const t = findEvoTrait(traitId);
  return t.environments.find((e) => e.id === envId) ?? t.environments[0];
};

export interface Generation {
  generation: number; n: number; p: number; q: number; AA: number; Aa: number; aa: number;
  dominant: number; heterozygosity: number; fitness: number;
}
const snapshot = (generation: number, n: number, AA: number, Aa: number, aa: number, fitness: number): Generation => {
  const p = Math.min(1, Math.max(0, AA + Aa / 2));
  return { generation, n, p, q: 1 - p, AA, Aa, aa, dominant: AA + Aa, heterozygosity: 2 * p * (1 - p), fitness };
};

export function initialGeneration({ p0, n0 }: EvoParams): Generation {
  return snapshot(0, n0, p0 * p0, 2 * p0 * (1 - p0), (1 - p0) ** 2, 1);
}

/** mutation → random mating (Hardy–Weinberg) → viability selection → logistic size change → drift sampling */
export function step(prev: Generation, params: EvoParams): Generation {
  const g = prev.generation + 1;
  const rng = seeded(params.seed + g * 7919);
  const u = params.mutation;
  const p = prev.p * (1 - u) + (1 - prev.p) * u;
  const zygotes = [p * p, 2 * p * (1 - p), (1 - p) ** 2];
  const w = findEnv(params.traitId, params.envId).fitness(params.strength);
  const wbar = zygotes.reduce((s, f, i) => s + f * w[i], 0);
  const adults = wbar > 0 ? zygotes.map((f, i) => (f * w[i]) / wbar) : zygotes;
  const k = Math.max(2, params.capacity * wbar);
  const n = Math.max(2, Math.round(prev.n + 0.3 * prev.n * (1 - prev.n / k)));
  if (!params.drift) return snapshot(g, n, adults[0], adults[1], adults[2], wbar);
  const counts = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const r = rng();
    counts[r < adults[0] ? 0 : r < adults[0] + adults[1] ? 1 : 2]++;
  }
  return snapshot(g, n, counts[0] / n, counts[1] / n, counts[2] / n, wbar);
}

export function simulate(params: EvoParams, generations = params.generations): Generation[] {
  const history = [initialGeneration(params)];
  for (let i = 0; i < generations; i++) history.push(step(history[i], params));
  return history;
}