import type { ReactElement, ReactNode } from 'react';
import { ResponsiveContainer } from 'recharts';

export const PageHeader = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="page-head"><h1>{title}</h1><p>{children}</p></div>
);
export const Panel = ({ title, actions, children, className = '' }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}>
    {(title || actions) && <div className="panel-head"><h2>{title}</h2><div className="row">{actions}</div></div>}
    {children}
  </section>
);
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="field"><span>{label}</span>{children}</label>
);
export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (
  <div className="stat"><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>
);
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export const Chart = ({ children, height = 240 }: { children: ReactElement; height?: number }) => (
  <ResponsiveContainer width="100%" height={height}>{children}</ResponsiveContainer>
);
export const DataTable = ({ rows }: { rows: Record<string, string | number>[] }) => !rows.length ? null : (
  <div className="scroll">
    <table>
      <thead><tr>{Object.keys(rows[0]).map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{Object.keys(rows[0]).map((h) => <td key={h}>{r[h]}</td>)}</tr>)}</tbody>
    </table>
  </div>
);
export const COLORS = ['#2dd4bf', '#a78bfa', '#22d3ee', '#fbbf24', '#f472b6', '#4ade80', '#fb923c', '#60a5fa'];
export const axis = { stroke: '#7c8aa5', fontSize: 11 };
export const tip = { contentStyle: { background: '#101a2e', border: '1px solid #243352', borderRadius: 6, fontSize: 12 } };