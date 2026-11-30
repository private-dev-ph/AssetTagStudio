import type { ReactNode } from 'react';
import type { StudioView } from './contracts';

const icons: Record<StudioView, ReactNode> = {
  favorites: <path d="m12 3 2.8 5.9 6.5.9-4.7 4.6 1.1 6.5-5.7-3.1-5.7 3.1 1.1-6.5-4.7-4.6 6.5-.9z" />,
  'asset-labels': <><path d="M3.5 6.5h11l6 5.5-6 5.5h-11z" /><circle cx="7.5" cy="12" r="1" /><path d="M11 10h4M11 13h3" /></>,
  'cable-labels': <><path d="M4 5v4a4 4 0 0 0 4 4h4a4 4 0 0 1 4 4v2" /><path d="M2.5 3.5h3v3h-3zM14.5 18.5h3v3h-3z" /><path d="M8 5h9v5H8zM10 7.5h5" /></>,
  'location-labels': <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /><path d="M3 5V3h2M19 3h2v2" /></>,
  codes: <><path d="M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7z" /><path d="M6 6h2v2H6zM16 6h2v2h-2zM6 16h2v2H6zM14 14v2h2M18 14h2v3M14 19h3M19 20h1" /></>,
  'data-health': <><path d="M3 12h4l2-5 4 10 2-5h6" /><path d="M4 4h16v16H4z" /></>,
  'id-generator': <><path d="M8 3 6 21M16 3l-2 18M3 9h18M2 15h18" /><path d="M17.5 4.5h4v4" /></>,
  'serial-tools': <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.8-2L20 12M4 12l2.7 5a7 7 0 0 0 11.8-2" /><path d="M9 12h6" /></>,
  templates: <><rect x="3.5" y="4" width="13" height="16" rx="1.5" /><path d="M7 8h6M7 11h6M7 14h3" /><path d="M17 7h3.5v13H8" /></>,
  'payload-builder': <><path d="m8 5-5 7 5 7M16 5l5 7-5 7M14 4l-4 16" /><path d="M3 12h18" opacity=".35" /></>,
  calibration: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3M22 12h-3M12 22v-3M2 12h3M17 7l2-2" /></>,
  'code-inspector': <><path d="M4 4h12v15H4z" /><path d="M7 8h6M7 11h6M7 14h3" /><circle cx="16.5" cy="16.5" r="4" /><path d="m19.5 19.5 2 2" /></>,
  manifest: <><path d="M6 3.5h9l4 4V21H6z" /><path d="M15 3.5V8h4M9 11h7M9 14h7M9 17h4" /><path d="M3 6v15h3" /></>,
  fieldlens: <><path d="M3 7h4l1.5-2h7L17 7h4v12H3z" /><circle cx="12" cy="13" r="4" /><circle cx="12" cy="13" r="1.5" /><path d="M5.5 9.5h.01" /></>,
};

export function ToolIcon({ view }: { view: StudioView }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icons[view]}</svg>;
}
