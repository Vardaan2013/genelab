export interface Trait {
  id: string; name: string; symbols: [string, string]; mode: 'complete' | 'incomplete';
  phenotypes: [string, string, string]; // indexed by copies of first allele: 0, 1, 2
  colors: [string, string, string];
}
export interface Organism { id: string; name: string; latin: string; note: string; traits: Trait[] }

const dom = (id: string, name: string, symbols: [string, string], dominant: string, recessive: string, dc: string, rc: string): Trait =>
  ({ id, name, symbols, mode: 'complete', phenotypes: [recessive, dominant, dominant], colors: [rc, dc, dc] });

export const ORGANISMS: Organism[] = [
  { id: 'pea', name: 'Garden pea', latin: 'Pisum sativum', note: 'Based on Mendel’s classic traits. Genes are modelled as unlinked.',
    traits: [
      dom('flower', 'Flower colour', ['P', 'p'], 'Purple', 'White', '#a78bfa', '#e8edf5'),
      dom('shape', 'Seed shape', ['R', 'r'], 'Round', 'Wrinkled', '#2dd4bf', '#64748b'),
      dom('seed', 'Seed colour', ['Y', 'y'], 'Yellow', 'Green', '#facc15', '#4ade80'),
      dom('height', 'Plant height', ['T', 't'], 'Tall', 'Dwarf', '#22d3ee', '#fb923c'),
      dom('pod', 'Pod colour', ['G', 'g'], 'Green pod', 'Yellow pod', '#22c55e', '#eab308'),
    ] },
  { id: 'snapdragon', name: 'Snapdragon', latin: 'Antirrhinum majus', note: 'Flower colour shows incomplete dominance: heterozygotes are intermediate.',
    traits: [
      { id: 'petal', name: 'Flower colour', symbols: ['Cᴿ', 'Cᵂ'], mode: 'incomplete', phenotypes: ['White', 'Pink', 'Red'], colors: ['#e8edf5', '#f9a8d4', '#ef4444'] },
    ] },
  { id: 'fly', name: 'Fruit fly', latin: 'Drosophila melanogaster', note: 'Autosomal genes on different chromosomes.',
    traits: [
      dom('wing', 'Wing shape', ['Vg', 'vg'], 'Normal wings', 'Vestigial wings', '#22d3ee', '#94a3b8'),
      dom('body', 'Body colour', ['E', 'e'], 'Tan body', 'Ebony body', '#d6a564', '#475569'),
    ] },
  { id: 'mouse', name: 'House mouse', latin: 'Mus musculus', note: 'Simplified: real coat traits involve many interacting genes.',
    traits: [
      dom('coat', 'Coat colour', ['B', 'b'], 'Black', 'Brown', '#334155', '#a16207'),
      dom('hair', 'Hair length', ['L', 'l'], 'Short hair', 'Long hair', '#2dd4bf', '#c084fc'),
    ] },
];

export const findOrganism = (id: string) => ORGANISMS.find((o) => o.id === id) ?? ORGANISMS[0];
export const findTraits = (organismId: string, ids: string[]) => {
  const all = findOrganism(organismId).traits;
  return ids.map((id) => all.find((t) => t.id === id)).filter((t): t is Trait => Boolean(t));
};