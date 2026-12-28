import { CATEGORY_LABEL, type Experiment } from '../types';

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function cell(value: string | number): string {
  let s = String(value);
  if (typeof value === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(experiments: Experiment[]): string {
  const lines: (string | number)[][] = [];
  experiments.forEach((e) => {
    lines.push(['Experiment', e.name], ['Category', CATEGORY_LABEL[e.category]],
      ['Created', new Date(e.createdAt).toISOString()], ['Notes', e.notes], ['Summary', e.summary]);
    Object.entries(e.metrics).forEach(([k, v]) => lines.push([k, v]));
    if (e.table.length) {
      const head = Object.keys(e.table[0]);
      lines.push([], head, ...e.table.map((r) => head.map((h) => r[h] ?? '')));
    }
    lines.push([]);
  });
  return lines.map((l) => l.map(cell).join(',')).join('\r\n');
}
export const exportCsv = (list: Experiment[], name = 'biolab-experiments') =>
  download(`${name.replace(/[^\w-]+/g, '_')}.csv`, '\ufeff' + toCsv(list), 'text/csv;charset=utf-8');