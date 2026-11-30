import { useId, useRef, useState, type DragEvent } from 'react';
import './FilePicker.css';

type FilePickerProps = {
  accept: string;
  inputLabel: string;
  buttonText: string;
  onFile: (file: File) => void;
  disabled?: boolean;
  hint?: string;
  buttonClassName?: string;
  dropTarget?: boolean;
};

export function FilePicker({ accept, inputLabel, buttonText, onFile, disabled = false, hint, buttonClassName = 'secondary-button', dropTarget = false }: FilePickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [dragging, setDragging] = useState(false);

  function openPicker() {
    if (!input.current || disabled) return;
    // Clear before opening so selecting the same file fires change again, even after cancel.
    input.current.value = '';
    input.current.click();
  }

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    if (!dropTarget || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    if (disabled) {
      event.dataTransfer.dropEffect = 'none';
      setDragging(false);
      return;
    }
    event.dataTransfer.dropEffect = 'copy';
    setDragging(true);
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>) {
    if (dropTarget && !event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    if (!dropTarget) return;
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !disabled) onFile(file);
  }

  return <div className={`file-picker${dropTarget ? ' file-picker--drop' : ''}${dragging ? ' is-dragging' : ''}`} onDragOver={dropTarget ? onDragOver : undefined} onDragLeave={dropTarget ? onDragLeave : undefined} onDrop={dropTarget ? onDrop : undefined}>
    {dropTarget && <div className="file-picker__drop-copy" aria-hidden="true">
      <span className="file-picker__tile"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3.75h7l4 4V20H7a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2Z"/><path d="M14 4v4h4M9 13h6m-6 3h6"/></svg></span>
      <span className="file-picker__drop-label">Drop a file here or browse</span>
    </div>}
    <div className="file-picker__actions">
      <button type="button" className={`${buttonClassName} file-picker__button`} disabled={disabled} aria-describedby={hint ? hintId : undefined} onClick={openPicker}>
        <svg className="file-picker__icon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>
        </svg>
        <span>{buttonText}</span>
      </button>
      {hint && <small className="file-picker__hint" id={hintId}>{hint}</small>}
    </div>
    <input
      ref={input}
      className="file-picker__input visually-hidden"
      type="file"
      accept={accept}
      aria-label={inputLabel}
      aria-describedby={hint ? hintId : undefined}
      disabled={disabled}
      tabIndex={-1}
      onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) onFile(file);
      }}
    />
  </div>;
}
