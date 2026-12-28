export type CellKind = 'animal' | 'plant';
export interface Organelle { id: string; name: string; cells: CellKind[]; role: string; detail: string; location: string }
const both: CellKind[] = ['animal', 'plant'];

export const ORGANELLES: Organelle[] = [
  { id: 'nucleus', name: 'Nucleus', cells: both, role: 'Stores most of the cell’s DNA and controls gene expression.',
    detail: 'A double membrane with nuclear pores encloses chromatin. The nucleolus inside assembles ribosomal subunits.', location: 'Often central in animal cells; pushed to one side by the vacuole in plant cells.' },
  { id: 'membrane', name: 'Cell membrane', cells: both, role: 'Controls what enters and leaves the cell.',
    detail: 'A phospholipid bilayer with embedded proteins. It is selectively permeable and carries receptors for signalling.', location: 'The outer boundary in animal cells; just inside the wall in plant cells.' },
  { id: 'cytoplasm', name: 'Cytoplasm', cells: both, role: 'Holds the organelles and hosts many metabolic reactions.',
    detail: 'The gel-like cytosol, plus the organelles suspended in it (excluding the nucleus). Glycolysis takes place in the cytosol.', location: 'Between the cell membrane and the nucleus.' },
  { id: 'mitochondria', name: 'Mitochondria', cells: both, role: 'Produce most of the cell’s ATP through aerobic respiration.',
    detail: 'The folded inner membrane (cristae) holds the electron transport chain. Mitochondria have their own DNA.', location: 'Distributed through the cytoplasm, concentrated where energy demand is high.' },
  { id: 'ribosomes', name: 'Ribosomes', cells: both, role: 'Build proteins by translating mRNA.',
    detail: 'Made of rRNA and protein in two subunits. They are not membrane-bound.', location: 'Free in the cytosol and attached to rough endoplasmic reticulum.' },
  { id: 'er', name: 'Endoplasmic reticulum', cells: both, role: 'Folds and transports proteins (rough ER) and makes lipids (smooth ER).',
    detail: 'An interconnected membrane network. Rough ER is studded with ribosomes; smooth ER is not.', location: 'Extends from the outer nuclear membrane into the cytoplasm.' },
  { id: 'golgi', name: 'Golgi apparatus', cells: both, role: 'Modifies, sorts and packages proteins and lipids.',
    detail: 'Stacked flattened sacs receive vesicles from the ER and dispatch them to their destinations.', location: 'Near the nucleus in animal cells; many small stacks are scattered in plant cells.' },
  { id: 'vacuole', name: 'Vacuole', cells: both, role: 'Stores water, ions and waste.',
    detail: 'Plant cells usually have one large central vacuole that maintains turgor pressure. Animal cells may have small, temporary vacuoles.', location: 'Central in mature plant cells; small and scattered in animal cells.' },
  { id: 'wall', name: 'Cell wall', cells: ['plant'], role: 'Gives structural support and resists bursting.',
    detail: 'Built mainly of cellulose. It is porous, and plasmodesmata through it connect neighbouring cells.', location: 'Outside the cell membrane.' },
  { id: 'chloroplast', name: 'Chloroplast', cells: ['plant'], role: 'Carries out photosynthesis.',
    detail: 'Thylakoid membranes capture light; the stroma fixes carbon dioxide into sugars. Chloroplasts have their own DNA.', location: 'In the cytoplasm of green tissues, often near the cell periphery.' },
];