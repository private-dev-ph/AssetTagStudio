import { useId, useState, type ReactNode } from 'react';
import type { Dataset } from '../types';

function HelpIcon() {
  return <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.6 2.6 0 0 1 5 .8c0 1.9-2.5 2.1-2.5 4M12 16.8h.01" />
  </svg>;
}

export function HelpDetails({ label, children }: { label: string; children: ReactNode }) {
  return <details className="help-details">
    <summary><HelpIcon />{label}</summary>
    <div className="help-content">{children}</div>
  </details>;
}

export function PageHeading({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const helpId = useId();
  return <header className="tool-heading">
    <div className="heading-row">
      <h1>{title}</h1>
      <button type="button" className="page-help" aria-label={`Help for ${title}`} aria-expanded={open} aria-controls={helpId} onClick={() => setOpen(!open)}>
        <HelpIcon />
      </button>
    </div>
    <div className="page-help-panel" id={helpId} hidden={!open}>{children}</div>
  </header>;
}

export function ToolFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="studio-page" aria-label={title}><PageHeading key={title} title={title}>{description}</PageHeading>{children}</section>;
}
export function NoDataset({ onImport }: { onImport: () => void }) {
  return <div className="tool-card"><h2>Start with a dataset</h2><p>Import a spreadsheet or try sample data in Asset Labels.</p><button className="primary-button" onClick={onImport}>Go to Asset Labels</button></div>;
}
export function ColumnSelect({ label, dataset, value, onChange, optional = false, disabled = false }: { label: string; dataset: Dataset; value: string; onChange: (value: string) => void; optional?: boolean; disabled?: boolean }) {
  return <label className="tool-control">{label}<select aria-label={label} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}><option value="">{optional ? 'Not mapped' : 'Choose a column'}</option>{dataset.columns.map(column => <option key={column} value={column}>{column}</option>)}</select></label>;
}
