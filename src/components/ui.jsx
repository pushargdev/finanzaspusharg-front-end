import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { avatarColors, initials } from '../lib/format';

const TONES = {
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  bad: 'bg-bad-bg text-bad',
  info: 'bg-accent-bg text-accent-ink',
  neu: 'bg-line2 text-[#A3A9BA]',
};

export const STATUS_TONE = {
  Cobrado: 'ok',
  Pagado: 'ok',
  Completado: 'ok',
  'Al día': 'ok',
  Pendiente: 'warn',
  'Pendiente Pago': 'warn',
  Vencido: 'bad',
  Debe: 'bad',
  'En Curso': 'info',
  Programado: 'neu',
};

export function Chip({ tone = 'neu', className = '', children }) {
  return <span className={`chip ${TONES[tone] || TONES.neu} ${className}`}>{children}</span>;
}

export function Avatar({ name, size = 28, ring = false, className = '' }) {
  const [bg, fg] = avatarColors(name);
  return (
    <span
      title={name}
      className={`inline-grid place-items-center rounded-full font-semibold shrink-0 ${ring ? 'border-2 border-panel -ml-1.5 first:ml-0' : ''} ${className}`}
      style={{ width: size, height: size, background: bg, color: fg, fontSize: Math.round(size * 0.4) }}
    >
      {initials(name)}
    </span>
  );
}

export function Progress({ value, className = '' }) {
  return (
    <div
      className={`h-1.5 rounded-full bg-[#1F2330] overflow-hidden ${className}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-accent-hi" style={{ width: `${value}%` }} />
    </div>
  );
}

export function CardHeader({ title, children }) {
  return (
    <div className="flex items-center justify-between gap-3 px-[18px] py-4">
      <h2 className="h-card">{title}</h2>
      {children}
    </div>
  );
}

export function Empty({ children }) {
  return <p className="px-[18px] py-8 text-center text-sm text-mute">{children}</p>;
}

// Native <dialog>: focus trap, Escape and inert background come from the browser.
export function Dialog({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={`w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-2xl border border-line bg-panel p-0 text-ink backdrop:bg-black/70 overscroll-contain`}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold">{title}</h2>
            <button type="button" className="btn btn-ghost btn-icon h-9 w-9" aria-label="Cerrar" onClick={onClose}>
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
