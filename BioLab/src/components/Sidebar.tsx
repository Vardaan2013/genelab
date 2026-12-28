import { BarChart3, Dna, FlaskConical, FolderOpen, Grid2x2, LayoutDashboard, Microscope, Settings, Shuffle, TrendingUp, Trophy, X } from 'lucide-react';
import { go, type Page } from '../types';

export const NAV: { page: Page; label: string; icon: typeof Dna; blurb: string }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, blurb: 'Laboratory overview' },
  { page: 'genetics', label: 'Genetics Lab', icon: FlaskConical, blurb: 'Cross organisms and sample offspring' },
  { page: 'punnett', label: 'Punnett Square', icon: Grid2x2, blurb: 'Exact monohybrid and dihybrid ratios' },
  { page: 'dna', label: 'DNA Explorer', icon: Dna, blurb: 'Complement, transcribe and translate' },
  { page: 'mutation', label: 'Mutation Lab', icon: Shuffle, blurb: 'Edit sequences and compare proteins' },
  { page: 'evolution', label: 'Evolution Simulator', icon: TrendingUp, blurb: 'Selection and drift over generations' },
  { page: 'cell', label: 'Cell Explorer', icon: Microscope, blurb: 'Interactive animal and plant cells' },
  { page: 'research', label: 'Research', icon: BarChart3, blurb: 'Analyse, compare and export' },
  { page: 'challenge', label: 'Challenge Mode', icon: Trophy, blurb: 'Test your understanding' },
  { page: 'saved', label: 'Saved Experiments', icon: FolderOpen, blurb: 'Manage your notebook' },
  { page: 'settings', label: 'Settings', icon: Settings, blurb: 'Preferences and data' },
];

export function Logo() {
  return (
    <div className="logo">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <path d="M16 1l13 7.5v15L16 31 3 23.5v-15z" fill="none" stroke="#2dd4bf" strokeWidth="1.6" />
        <path d="M11 8c0 8 10 8 10 16M21 8c0 8-10 8-10 16" fill="none" stroke="#a78bfa" strokeWidth="2" />
        <path d="M12.5 11h7M12.5 21h7" stroke="#22d3ee" strokeWidth="1.5" />
      </svg>
      <span>Bio<b>Lab</b></span>
    </div>
  );
}

export default function Sidebar({ page, open, onClose }: { page: Page; open: boolean; onClose: () => void }) {
  return (
    <>
      {open && <div className="scrim" onClick={onClose} />}
      <nav className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="side-head"><Logo /><button className="icon menu-btn" aria-label="Close navigation" onClick={onClose}><X size={18} /></button></div>
        {NAV.map(({ page: p, label, icon: Icon }) => (
          <button key={p} className={`nav ${p === page ? 'active' : ''}`} aria-current={p === page ? 'page' : undefined}
            onClick={() => { go(p); onClose(); }}>
            <Icon size={17} /> {label}
          </button>
        ))}
        <p className="disclaimer">Educational simulation. Models are deliberately simplified.</p>
      </nav>
    </>
  );
}