import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, Check, CalendarClock } from 'lucide-react';
import { Dialog, Field } from './ui';
import { ars } from '../lib/format';
import confetti from 'canvas-confetti';
import { fetchDolar, fetchDolarByDate } from '../services/api';

const today = () => new Date().toISOString().slice(0, 10);

export default function PaymentModal({ isOpen, onClose, project, onSubmit, fallbackRate = 1280 }) {
  const [rate, setRate] = useState(fallbackRate);
  const [rateInfo, setRateInfo] = useState(null);
  const [loadingRate, setLoadingRate] = useState(false);
  const [rateError, setRateError] = useState('');
  const [amountARS, setAmountARS] = useState('');
  const [amountUSD, setAmountUSD] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const lastEdited = useRef(null); // 'ARS' | 'USD'

  const isHistoric = date < today();

  // Reset fields each time the modal opens.
  useEffect(() => {
    if (isOpen) {
      setAmountARS('');
      setAmountUSD('');
      setNote('');
      setDate(today());
      setSaving(false);
      lastEdited.current = null;
    }
  }, [isOpen]);

  // Fetch the rate for the chosen date: live for today/future, historical for a past date.
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingRate(true);
    setRateError('');
    const request = date < today() ? fetchDolarByDate(date) : fetchDolar();
    request
      .then((d) => {
        if (!active || !d || !d.promedio) return;
        setRate(d.promedio);
        setRateInfo(d);
        // Re-derive the non-edited amount with the new rate.
        if (lastEdited.current === 'ARS' && amountARS) {
          setAmountUSD(String(Math.round((parseFloat(amountARS) / d.promedio) * 100) / 100));
        } else if (lastEdited.current === 'USD' && amountUSD) {
          setAmountARS(String(Math.round(parseFloat(amountUSD) * d.promedio)));
        }
      })
      .catch(() => { if (active) setRateError('Sin cotización para esa fecha'); })
      .finally(() => { if (active) setLoadingRate(false); });
    return () => { active = false; };
  }, [isOpen, date]);

  const onChangeARS = (v) => {
    lastEdited.current = 'ARS';
    setAmountARS(v);
    const n = parseFloat(v);
    setAmountUSD(!isNaN(n) && rate ? String(Math.round((n / rate) * 100) / 100) : '');
  };
  const onChangeUSD = (v) => {
    lastEdited.current = 'USD';
    setAmountUSD(v);
    const n = parseFloat(v);
    setAmountARS(!isNaN(n) ? String(Math.round(n * rate)) : '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const arsN = parseFloat(amountARS) || 0;
    const usdN = parseFloat(amountUSD) || 0;
    if (arsN <= 0 && usdN <= 0) return;

    setSaving(true);
    try {
      await onSubmit({
        amountARS: Math.round(arsN),
        amountUSD: Math.round(usdN * 100) / 100,
        exchangeRate: rate,
        date,
        note: note.trim(),
      });
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.5 } });
      setSaving(false);
      onClose();
    } catch (err) {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen && !!project} onClose={onClose} title={`Registrar cobro · ${project?.name || ''}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Rate banner: live today, historical for a past date */}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-sunk px-3 py-2.5 text-[13px]">
          <span className="flex min-w-0 items-center gap-2 text-dim">
            {isHistoric ? (
              <CalendarClock className="h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
            ) : (
              <RefreshCw className={`h-4 w-4 shrink-0 text-accent-ink ${loadingRate ? 'animate-spin' : ''}`} aria-hidden="true" />
            )}
            <span className="truncate">{isHistoric ? `Dólar al ${rateInfo?.fecha || date}` : 'Dólar blue ahora'}</span>
          </span>
          <span className="num shrink-0 font-semibold text-ink" aria-live="polite">
            {loadingRate ? 'Cargando…' : rateError ? '—' : ars(rate)}
          </span>
        </div>
        {rateError && <p className="-mt-2 text-xs text-bad">{rateError}. Cargá los montos a mano.</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Monto en pesos">
            <input
              className="field num"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              name="amount-ars"
              autoComplete="off"
              value={amountARS}
              onChange={(e) => onChangeARS(e.target.value)}
              placeholder="500000"
            />
          </Field>
          <Field label="Monto en dólares">
            <input
              className="field num"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              name="amount-usd"
              autoComplete="off"
              value={amountUSD}
              onChange={(e) => onChangeUSD(e.target.value)}
              placeholder="325"
            />
          </Field>
        </div>
        <p className="-mt-2 text-xs text-mute">
          Escribí uno y el otro se completa con el dólar {isHistoric ? 'de esa fecha' : 'de este momento'}.
        </p>

        <Field label="Fecha del cobro">
          <input className="field" type="date" name="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} />
        </Field>
        {isHistoric && (
          <p className="-mt-2 text-xs text-warn">
            Fecha pasada: se usa el dólar de ese día{rateInfo?.fecha && rateInfo.fecha !== date ? ` (el más cercano es ${rateInfo.fecha})` : ''}.
          </p>
        )}

        <Field label="Nota (opcional)">
          <input className="field" name="note" autoComplete="off" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anticipo 50%, cuota 2…" />
        </Field>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-p" disabled={saving || loadingRate}>
            <Check className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Guardando…' : 'Registrar cobro'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
