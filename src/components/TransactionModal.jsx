import React, { useState } from 'react';
import { Dialog, Field } from './ui';
import { ars } from '../lib/format';
import { CATEGORIES } from '../mockData';
import confetti from 'canvas-confetti';

export default function TransactionModal({ isOpen, onClose, projects, onAddTransaction, rate = 1280 }) {
  const [type, setType] = useState('Ingreso');
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id || 'varios');
  const [client, setClient] = useState('');
  const [category, setCategory] = useState(CATEGORIES.Ingreso[0]);
  const [amountARS, setAmountARS] = useState('');
  const [amountUSD, setAmountUSD] = useState('');
  const [status, setStatus] = useState('Cobrado');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const handleTypeChange = (newType) => {
    setType(newType);
    setCategory(CATEGORIES[newType][0]);
    setStatus(newType === 'Ingreso' ? 'Cobrado' : 'Pagado');
  };

  const handleProjectSelect = (e) => {
    const id = e.target.value;
    setProjectId(id);
    const selected = projects.find(p => p.id === id);
    if (selected) {
      setClient(selected.client);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || (!amountARS && !amountUSD)) return;

    const selectedProj = projects.find(p => p.id === projectId);
    const numARS = parseFloat(amountARS) || (parseFloat(amountUSD) * rate || 0);
    const numUSD = parseFloat(amountUSD) || (parseFloat(amountARS) / rate || 0);

    const newTx = {
      id: `tx-${Date.now()}`,
      type,
      title,
      projectId,
      projectName: selectedProj ? selectedProj.name : 'Proyecto General',
      client: client || (selectedProj ? selectedProj.client : 'Cliente Varios'),
      category,
      amountARS: numARS,
      amountUSD: Math.round(numUSD),
      currency: 'ARS',
      status,
      date,
      method: 'Transferencia Bancaria',
      invoice: `MOCK-${Math.floor(1000 + Math.random() * 9000)}`
    };

    onAddTransaction(newTx);
    confetti({ particleCount: 60, spread: 60, origin: { y: 0.5 } });
    onClose();
  };

  const paidLabel = type === 'Ingreso' ? 'Cobrado' : 'Pagado';

  return (
    <Dialog open={isOpen} onClose={onClose} title="Nuevo movimiento">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className="label">Tipo</legend>
          <div className="grid grid-cols-2 rounded-lg border border-line3 bg-raise p-0.5">
            {['Ingreso', 'Gasto'].map((t) => (
              <label
                key={t}
                className={`flex h-9 cursor-pointer items-center justify-center rounded-md text-[13px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus ${
                  type === t ? (t === 'Ingreso' ? 'bg-ok-bg text-ok' : 'bg-bad-bg text-bad') : 'text-mute hover:text-ink'
                }`}
              >
                <input type="radio" className="sr-only" name="tx-type" value={t} checked={type === t} onChange={() => handleTypeChange(t)} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Concepto" className="sm:col-span-2">
          <input
            className="field"
            name="title"
            autoComplete="off"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'Ingreso' ? 'Anticipo 50% sprint 1…' : 'Servidores, licencias, freelance…'}
          />
        </Field>

        <Field label="Proyecto">
          <select className="field" value={projectId} onChange={handleProjectSelect}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value="varios">General / varios</option>
          </select>
        </Field>
        <Field label="Categoría">
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES[type].map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </Field>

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
            onChange={(e) => setAmountARS(e.target.value)}
            placeholder={amountUSD ? String(Math.round(amountUSD * rate)) : '1500000'}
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
            onChange={(e) => setAmountUSD(e.target.value)}
            placeholder={amountARS ? String(Math.round(amountARS / rate)) : '1200'}
          />
        </Field>
        <p className="-mt-2 text-xs text-mute sm:col-span-2">Con una sola moneda alcanza: la otra se calcula con el dólar a {ars(rate)}.</p>

        <Field label="Estado">
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value={paidLabel}>{paidLabel}</option>
            <option value="Pendiente">Pendiente</option>
          </select>
        </Field>
        <Field label="Fecha">
          <input className="field" type="date" name="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-p">
            Guardar {type === 'Ingreso' ? 'ingreso' : 'gasto'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
