import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { Menu, MessageCircleQuestion } from 'lucide-react';
import Sidebar, { NAV } from './components/Sidebar';
import Assistant from './components/Assistant';
import { storageError, useStore } from './lib/store';
import { go, type ModuleProps, type Page } from './types';

const PAGES: Record<Page, ComponentType<ModuleProps>> = {
  dashboard: lazy(() => import('./modules/Dashboard')),
  genetics: lazy(() => import('./modules/GeneticsLab')),
  punnett: lazy(() => import('./modules/Punnett')),
  dna: lazy(() => import('./modules/DnaExplorer')),
  mutation: lazy(() => import('./modules/MutationLab')),
  evolution: lazy(() => import('./modules/Evolution')),
  cell: lazy(() => import('./modules/CellExplorer')),
  research: lazy(() => import('./modules/Research')),
  challenge: lazy(() => import('./modules/Challenge')),
  saved: lazy(() => import('./modules/Saved')),
  settings: lazy(() => import('./modules/Settings')),
};

function readRoute() {
  const [page, id] = window.location.hash.replace(/^#\//, '').split('/');
  return { page: (page in PAGES && Object.prototype.hasOwnProperty.call(PAGES, page) ? page : 'dashboard') as Page, id };
}

class Boundary extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(e: Error) { return { error: e.message }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="panel error">
        <p>This module could not be displayed: {this.state.error}</p>
        <button onClick={() => { go('dashboard'); window.location.reload(); }}>Return to dashboard</button>
      </div>
    );
  }
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const { experiments, settings } = useStore();

  useEffect(() => {
    const onHash = () => { setRoute(readRoute()); setMenu(false); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const Module = PAGES[route.page];
  const experiment = experiments.find((e) => e.id === route.id);
  const key = `${route.page}/${route.id ?? ''}`;

  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}>
      <div className="shell">
        <Sidebar page={route.page} open={menu} onClose={() => setMenu(false)} />
        <div className="main">
          <header className="topbar">
            <button className="icon menu-btn" aria-label="Open navigation" onClick={() => setMenu(true)}><Menu size={20} /></button>
            <span className="crumb">BioLab / <b>{NAV.find((n) => n.page === route.page)?.label}</b></span>
            <button onClick={() => setHelp(true)}><MessageCircleQuestion size={16} /> Lab assistant</button>
          </header>
          {storageError && <div className="alert error" role="alert">{storageError}</div>}
          <motion.main key={key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Boundary key={key}>
              <Suspense fallback={<div className="loading">Preparing laboratory module…</div>}>
                <Module experiment={experiment} />
              </Suspense>
            </Boundary>
          </motion.main>
        </div>
        <Assistant open={help} page={route.page} onClose={() => setHelp(false)} />
      </div>
    </MotionConfig>
  );
}