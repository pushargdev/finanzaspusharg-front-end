import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Download, Trash2 } from 'lucide-react';
import { Avatar, Chip, Dialog, Empty, Field, STATUS_TONE } from './ui';
import { pendingMilestones } from './HomeView';
import { ars, usd, shortDate, daysUntil, monthKey, todayISO, idOf } from '../lib/format';

const REPARTO = 'Reparto equipo';
// shortcut: the backend Transaction model has no `member` field yet, so fall back to the title
// ("Reparto · Juan"). Drop the fallback once docs/BACKEND.md §Transacciones ships.
const memberOf = (t) => t.member || String(t.title).split('·').pop().trim();
const sum = (list) => list.reduce((acc, t) => acc + (Number(t.amountARS) || 0), 0);

const shiftMonth = (key, delta) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
};
const monthLabel = (key) =>
  new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-01`));

function downloadCSV(rows, name) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [['Fecha', 'Concepto', 'Proyecto/Persona', 'Método', 'Monto ARS', 'Monto USD', 'Estado']]
    .concat(rows.map((r) => [r.date, r.title, r.who, r.method, Math.round(r.amountARS || 0), Math.round(r.amountUSD || 0), r.status]))
    .map((r) => r.map(esc).join(','))
    .join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function RepartoForm({ team, projects, rate, onSave, onCancel }) {
  const [f, setF] = useState({ member: team[0] || '', projectId: '', amountARS: '', date: todayISO(), status: 'Pagado' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const amount = Math.round(parseFloat(f.amountARS) || 0);
        const member = f.member.trim();
        if (!member || amount <= 0) return;
        const p = projects.find((x) => x.id === f.projectId);
        onSave({
          id: `tx-${Date.now()}`,
          type: 'Gasto',
          title: `Reparto · ${member}`,
          member,
          projectId: p ? idOf(p) : null,
          projectName: p?.name || '',
          client: p?.client || '',
          category: REPARTO,
          amountARS: amount,
          amountUSD: Math.round((amount / rate) * 100) / 100,
          exchangeRate: rate,
          currency: 'ARS',
          status: f.status,
          date: f.date,
          method: 'Transferencia Bancaria',
        });
      }}
    >
      <Field label="Para">
        <input className="field" list="reparto-names" autoComplete="off" value={f.member} onChange={set('member')} required placeholder="Nombre…" />
        <datalist id="reparto-names">
          {team.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </Field>
      <Field label="Proyecto">
        <select className="field" value={f.projectId} onChange={set('projectId')}>
          <option value="">General</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Monto en pesos">
        <input className="field num" inputMode="decimal" name="amount" autoComplete="off" required value={f.amountARS} onChange={set('amountARS')} placeholder="Ej: 250000…" />
        {parseFloat(f.amountARS) > 0 && <span className="mt-1 block text-xs text-mute">≈ {usd(parseFloat(f.amountARS) / rate)}</span>}
      </Field>
      <Field label="Fecha">
        <input className="field" type="date" value={f.date} onChange={set('date')} required />
      </Field>
      <Field label="Estado">
        <select className="field" value={f.status} onChange={set('status')}>
          <option>Pagado</option>
          <option>Pendiente</option>
        </select>
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-p">
          Guardar reparto
        </button>
      </div>
    </form>
  );
}

export default function PaymentsView({ projects, transactions, team, rate, onPay, onNewExpense, onAddTransaction, onMarkPaid, onDeleteTransaction }) {
  const [month, setMonth] = useState(monthKey(todayISO()));
  const [tab, setTab] = useState('in');
  const [repartoOpen, setRepartoOpen] = useState(false);

  const inMonth = transactions.filter((t) => monthKey(t.date) === month);
  const incomes = inMonth.filter((t) => t.type === 'Ingreso');
  const reparto = inMonth.filter((t) => t.type === 'Gasto' && t.category === REPARTO);
  const expenses = inMonth.filter((t) => t.type === 'Gasto' && t.category !== REPARTO);
  const milestones = pendingMilestones(projects);
  const overdue = milestones.filter((m) => daysUntil(m.date) < 0);
  const upcomingAmount = sum(milestones.filter((m) => daysUntil(m.date) >= 0)) + sum(transactions.filter((t) => t.type === 'Ingreso' && t.status === 'Pendiente'));

  const scheduled = milestones
    .filter((m) => monthKey(m.date) === month)
    .map((m) => ({
      id: `ms-${idOf(m.project)}-${m._id || m.name}`,
      date: m.date,
      title: m.name,
      who: m.project.name,
      method: '—',
      // Dollar-priced installments: pesos at today's rate.
      amountARS: m.currency === 'USD' ? Math.round(m.amountUSD * rate) : m.amountARS,
      amountUSD: m.amountUSD,
      status: daysUntil(m.date) < 0 ? 'Vencido' : 'Programado',
      project: m.project,
      milestoneId: m._id,
    }));

  const toRow = (t) => ({ ...t, who: t.category === REPARTO ? memberOf(t) : t.projectName || t.category });
  const rows = {
    in: [...scheduled, ...incomes.map(toRow)],
    team: reparto.map(toRow),
    out: expenses.map(toRow),
  }[tab].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const byMember = [...new Set(reparto.map(memberOf))]
    .map((m) => {
      const list = reparto.filter((t) => memberOf(t) === m);
      return { m, total: sum(list), pending: list.filter((t) => t.status === 'Pendiente') };
    })
    .filter((x) => x.total > 0);

  const tabs = [
    ['in', 'Cobros'],
    ['team', 'Pagos al equipo'],
    ['out', 'Gastos'],
  ];


  // Row actions, shared by the phone list and the table.
  const actions = (r) =>
    r.project ? (
      <button type="button" className="btn h-8 text-xs" onClick={() => onPay(r.project, r.milestoneId)}>
        Registrar
      </button>
    ) : (
      <>
        {r.status === 'Pendiente' && (
          <button type="button" className="btn h-8 text-xs" onClick={() => onMarkPaid(r.id)}>
            Marcar {r.type === 'Ingreso' ? 'cobrado' : 'pagado'}
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-icon h-8 w-8"
          aria-label={`Eliminar ${r.title}`}
          onClick={() => window.confirm(`¿Eliminar "${r.title}"? No se puede deshacer.`) && onDeleteTransaction(r.id)}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </>
    );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:justify-start">
          <h1 className="h-page">Pagos</h1>
          <div className="flex items-center rounded-lg border border-line3">
            <button type="button" className="btn btn-ghost h-9 w-9 px-0" aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-32 px-1.5 text-center text-[13px] font-medium first-letter:uppercase">{monthLabel(month)}</span>
            <button type="button" className="btn btn-ghost h-9 w-9 px-0" aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          <button type="button" className="btn" onClick={() => downloadCSV(rows, `pusharg-${tab}-${month}.csv`)}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Exportar CSV
          </button>
          <button type="button" className="btn" onClick={onNewExpense}>
            Registrar gasto
          </button>
          <button type="button" className="btn btn-p col-span-2 sm:order-none" onClick={() => onPay(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Registrar cobro
          </button>
        </div>
      </header>

      <section aria-label="Resumen del mes" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="card p-4 sm:px-[18px]">
          <div className="text-[13px] text-mute">Cobrado en el mes</div>
          <div className="kpi mt-1.5">{ars(sum(incomes.filter((t) => t.status === 'Cobrado')))}</div>
          <div className="mt-1 text-xs text-ok">{incomes.filter((t) => t.status === 'Cobrado').length} cobros</div>
        </div>
        <div className="card p-4 sm:px-[18px]">
          <div className="text-[13px] text-mute">Pendiente</div>
          <div className="kpi mt-1.5">{ars(upcomingAmount)}</div>
          <div className="mt-1 text-xs text-mute">{milestones.length - overdue.length} hitos programados</div>
        </div>
        <div className="card p-4 sm:px-[18px]">
          <div className="text-[13px] text-mute">Vencido</div>
          <div className={`kpi mt-1.5 ${overdue.length ? 'text-bad' : ''}`}>{ars(sum(overdue))}</div>
          <div className="mt-1 truncate text-xs text-mute">{overdue.length ? overdue.map((m) => m.project.name).join(', ') : 'Nada vencido'}</div>
        </div>
        <div className="card p-4 sm:px-[18px]">
          <div className="text-[13px] text-mute">Repartido al equipo</div>
          <div className="kpi mt-1.5">{ars(sum(reparto.filter((t) => t.status === 'Pagado')))}</div>
          <div className="mt-1 text-xs text-mute">{reparto.filter((t) => t.status === 'Pendiente').length} pagos pendientes</div>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-4">
        <section className="card min-w-0 flex-[3_1_520px] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:pl-4">
            <div role="tablist" aria-label="Tipo de movimiento" className="flex w-full gap-1 rounded-[9px] border border-line2 bg-sunk p-[3px] sm:w-auto">
              {tabs.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`h-9 flex-1 whitespace-nowrap rounded-[7px] px-3 text-[13px] font-medium sm:flex-none ${tab === id ? 'bg-press text-ink' : 'text-mute hover:text-ink'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-xs text-mute">{rows.length} movimientos</span>
          </div>
          {rows.length === 0 ? (
            <Empty>Sin movimientos en {monthLabel(month)}.</Empty>
          ) : (
            <>
            <ul className="md:hidden">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-col gap-2 border-t border-line2 px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium">{r.title}</div>
                      <div className="truncate text-xs text-mute">
                        <span className="num">{shortDate(r.date)}</span> · {r.who}
                      </div>
                    </div>
                    <div className="num shrink-0 text-right text-[13px]">
                      {ars(r.amountARS)}
                      {r.amountUSD ? <div className="text-xs text-mute">{usd(r.amountUSD)}</div> : null}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip>
                    <div className="flex items-center gap-1">{actions(r)}</div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] border-collapse text-[13px]">
                <thead>
                  <tr className="text-left text-xs text-mute">
                    <th className="px-4 py-2.5 font-medium">Fecha</th>
                    <th className="px-4 py-2.5 font-medium">Concepto</th>
                    <th className="px-4 py-2.5 font-medium">{tab === 'team' ? 'Persona' : 'Proyecto'}</th>
                    <th className="px-4 py-2.5 text-right font-medium">Monto</th>
                    <th className="px-4 py-2.5 font-medium">Estado</th>
                    <th className="px-2 py-2.5">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-line2 hover:bg-hover">
                      <td className="num whitespace-nowrap px-4 py-3 text-mute">{shortDate(r.date)}</td>
                      <td className="px-4 py-3 font-medium">{r.title}</td>
                      <td className="px-4 py-3 text-soft">{r.who}</td>
                      <td className="num whitespace-nowrap px-4 py-3 text-right">
                        {ars(r.amountARS)}
                        {r.amountUSD ? <div className="text-xs text-mute">{usd(r.amountUSD)}</div> : null}
                      </td>
                      <td className="px-4 py-3">
                        <Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip>
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-right">
                        {actions(r)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>

        <section className="card flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 p-[18px]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="h-card">Reparto del mes</h2>
              <p className="mt-1 text-xs leading-relaxed text-mute">Lo que se le pagó a cada uno en {monthLabel(month)}.</p>
            </div>
            <button type="button" className="btn btn-icon shrink-0" aria-label="Registrar reparto" onClick={() => setRepartoOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {byMember.length === 0 && <p className="text-sm text-mute">Todavía no hay repartos este mes.</p>}
          {byMember.map(({ m, total, pending }) => (
            <div key={m} className="flex items-center gap-2.5">
              <Avatar name={m} />
              <div className="min-w-0 flex-1">
                <div>{m}</div>
                <div className="num text-xs text-mute">{ars(total)}</div>
              </div>
              {pending.length ? (
                <button type="button" className="btn h-8 text-xs" onClick={() => pending.forEach((t) => onMarkPaid(t.id))}>
                  Marcar pagado
                </button>
              ) : (
                <Chip tone="ok">Pagado</Chip>
              )}
            </div>
          ))}
          <div className="flex justify-between border-t border-line pt-3 text-[13px]">
            <span className="text-mute">Total del mes</span>
            <span className="num">{ars(sum(reparto))}</span>
          </div>
        </section>
      </div>

      <Dialog open={repartoOpen} onClose={() => setRepartoOpen(false)} title="Registrar reparto">
        <RepartoForm
          team={team}
          projects={projects}
          rate={rate}
          onCancel={() => setRepartoOpen(false)}
          onSave={(tx) => {
            onAddTransaction(tx);
            setRepartoOpen(false);
          }}
        />
      </Dialog>
    </div>
  );
}
