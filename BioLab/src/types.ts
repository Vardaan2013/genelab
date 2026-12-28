export type Copies = 0 | 1 | 2; // number of copies of the first (dominant) allele
export type Category = 'genetics' | 'punnett' | 'dna' | 'mutation' | 'evolution';

export const CATEGORY_LABEL: Record<Category, string> = {
  genetics: 'Genetics cross', punnett: 'Punnett square', dna: 'DNA sequence',
  mutation: 'Mutation', evolution: 'Evolution',
};

export interface CrossParams { organismId: string; traitIds: string[]; p1: Copies[]; p2: Copies[] }
export interface GeneticsParams extends CrossParams { count: number; seed: number }
export interface DnaParams { sequence: string; frame: number }
export type MutationType = 'substitution' | 'insertion' | 'deletion';
export interface Mutation { type: MutationType; position: number; bases: string; length: number }
export interface MutationParams { sequence: string; mutation: Mutation }
export interface EvoParams {
  traitId: string; envId: string; p0: number; n0: number; capacity: number;
  strength: number; mutation: number; drift: boolean; generations: number; seed: number;
}

export type Row = Record<string, string | number>;
interface Results { summary: string; metrics: Row; table: Row[] }
export type Payload = Results & (
  | { category: 'genetics'; params: GeneticsParams }
  | { category: 'punnett'; params: CrossParams }
  | { category: 'dna'; params: DnaParams }
  | { category: 'mutation'; params: MutationParams }
  | { category: 'evolution'; params: EvoParams }
);
export type Experiment = Payload & { id: string; name: string; notes: string; createdAt: number; updatedAt: number };

export interface Activity { id: string; text: string; category: Category | 'challenge'; at: number }
export interface Tally { attempts: number; correct: number }
export interface ChallengeProgress { score: number; streak: number; best: number; byType: Record<string, Tally> }
export interface Settings { userName: string; reducedMotion: boolean }
export interface LabState {
  experiments: Experiment[]; activity: Activity[]; runs: Record<Category, number>;
  offspringTotal: number; challenge: ChallengeProgress; settings: Settings;
}

export type Page =
  | 'dashboard' | 'genetics' | 'punnett' | 'dna' | 'mutation' | 'evolution'
  | 'cell' | 'research' | 'challenge' | 'saved' | 'settings';
export interface ModuleProps { experiment?: Experiment }
export const go = (page: Page, id?: string) => { window.location.hash = `/${page}${id ? `/${id}` : ''}`; };