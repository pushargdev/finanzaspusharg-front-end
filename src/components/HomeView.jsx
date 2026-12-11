import React from 'react';
import { Plus, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Avatar, CardHeader, Chip, Empty, Progress, STATUS_TONE } from './ui';
import { ars, usd, pct, shortDate, dayAndMonth, daysUntil, idOf } from '../lib/format';

const sum = (list, key) => list.reduce((acc, x) => acc + (Number(x[key]) || 0), 0);

// A milestone is paid if a payment settled it; the rest of the money covers the others in date order.
export function milestonesWithStatus(project) {
  const list = project.milestones || [];
  let left = (project.paidARS || 0) - list.filter((m) => m.status === 'Cobrado').reduce((a, m) => a + (m.amountARS || 0), 0);
  return [...list]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((m) => {
      if (m.status === 'Cobrado') return m;
      const amount = m.amountARS || 0;
      const covered = left >= amount;
      left -= amount;
      return covered ? { ...m, status: 'Cobrado' } : m;
    });
}

export function pendingMilestones(projects) {
  return projects
    .flatMap((p) => milestonesWithStatus(p).filter((m) => m.status !== 'Cobrado').map((m) => ({ ...m, project: p })))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function dueChip(date) {
  const d = daysUntil(date);
  if (Number.isNaN(d)) return <Chip tone="neu">Sin fecha</Chip>;
  if (d < 0) return <Chip tone="bad">Vencido</Chip>;
  if (d <= 14) return <Chip tone="warn">{d === 0 ? 'Hoy' : `En ${d} días`}</Chip>;
  return <Chip tone="neu">Programado</Chip>;
}

function Kpi({ label, value, children }) {
  return (
    <div className="card flex min-w-0 flex-col gap-1.5 p-3.5 sm:p-[18px]">
      <span className="text-[13px] text-mute">{label}</span>
      <span className="kpi">{value}</span>
      <span className="text-xs text-mute">{children}</span>
    </div>
  );
}

export default function HomeView({ projects, transactions, tasks, me, onToggleTask, setTab, onOpenProject, onNewPayment }) {
  const budgetARS = sum(projects, 'budgetARS');
  const paidARS = sum(projects, 'paidARS');
  const pendingARS = Math.max(0, budgetARS - paidARS);
  const teamARS = sum(projects, 'teamCostARS');
  const upcoming = pendingMilestones(projects);
  const overdue = upcoming.filter((m) => daysUntil(m.date) < 0).length;
  const mine = tasks
    .filter((t) => t.status !== 'done' && t.assignee === me)
    .sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')))
    .slice(0, 5);
  const active = projects.filter((p) => p.status !== 'Completado');
  const recent = [...transactions].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
  const today = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const hour = new Date().getHours();
  const hello = hour < 13 ? 'Buen día' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-[13px] text-mute first-letter:uppercase">{today}</p>
          <h1 className="h-page">
            {hello}, {me.split(' ')[0]}
          </h1>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <a className="btn" href="#tasks" onClick={() => setTab('tasks')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva tarea
          </a>
          <button type="button" className="btn btn-p" onClick={onNewPayment}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Registrar cobro
          </button>
        </div>
      </header>

      <section aria-label="Resumen financiero" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Presupuestado" value={ars(budgetARS)}>
          <span className="num text-soft">{usd(sum(projects, 'budgetUSD'))}</span> · {projects.length} proyectos
        </Kpi>
        <div className="card flex min-w-0 flex-col gap-1.5 p-3.5 sm:p-[18px]">
          <span className="text-[13px] text-mute">Cobrado</span>
          <span className="kpi">{ars(paidARS)}</span>
          <div className="flex items-center gap-2">
            <Progress value={pct(paidARS, budgetARS)} className="flex-1" />
            <span className="num text-xs text-soft">{pct(paidARS, budgetARS)}%</span>
          </div>
        </div>
        <Kpi label="Por cobrar" value={ars(pendingARS)}>
          {overdue > 0 && <span className="text-bad">{overdue} vencido · </span>}
          {upcoming.length} hitos pendientes
        </Kpi>
        <Kpi label="Margen sobre lo cobrado" value={ars(paidARS - teamARS)}>
          Costo equipo <span className="num text-soft">{ars(teamARS)}</span>
        </Kpi>
      </section>

      <div className="flex flex-wrap gap-4">
        <section className="card min-w-0 flex-[3_1_480px]">
          <CardHeader title="Próximos cobros">
            <a href="#payments" onClick={() => setTab('payments')} className="text-[13px] text-accent-ink hover:text-accent-strong">
              Ver todos
            </a>
          </CardHeader>
          {upcoming.length === 0 ? (
            <Empty>No hay hitos pendientes. Cargalos al crear o editar un proyecto.</Empty>
          ) : (
            <ul>
              {upcoming.slice(0, 5).map((m, i) => {
                const { day, month } = dayAndMonth(m.date);
                return (
                  <li key={i} className="flex items-center gap-3 border-t border-line2 px-[18px] py-3 hover:bg-hover sm:gap-3.5">
                    <div className="w-10 shrink-0 text-center">
                      <div className="num text-[17px]">{day}</div>
                      <div className="text-[11px] text-mute">{month}</div>
                    </div>
                    <button type="button" onClick={() => onOpenProject(idOf(m.project))} className="min-w-0 flex-1 text-left">
                      <div className="truncate font-medium">{m.name}</div>
                      <div className="truncate text-xs text-mute">
                        {m.project.name} · {m.project.client}
                      </div>
                    </button>
                    <span className="num hidden text-sm sm:inline">{ars(m.amountARS)}</span>
                    {dueChip(m.date)}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card min-w-0 flex-[2_1_320px]">
          <CardHeader title={`Mis tareas · ${mine.length}`}>
            <a href="#tasks" onClick={() => setTab('tasks')} className="text-[13px] text-accent-ink hover:text-accent-strong">
              Abrir tablero
            </a>
          </CardHeader>
          {mine.length === 0 ? (
            <Empty>No tenés tareas abiertas.</Empty>
          ) : (
            <ul className="px-2 pb-2">
              {mine.map((t) => {
                const d = daysUntil(t.due);
                return (
                  <li key={t.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg p-2.5 hover:bg-hover">
                      <input type="checkbox" className="h-4 w-4 accent-accent" onChange={() => onToggleTask(t)} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{t.title}</span>
                        <span className="text-xs text-mute">{projects.find((p) => p.id === t.projectId)?.name || 'Interno'}</span>
                      </span>
                      {t.due && <span className={`text-xs ${d < 1 ? 'text-bad' : d < 3 ? 'text-warn' : 'text-mute'}`}>{d === 0 ? 'Hoy' : shortDate(t.due)}</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-4">
        <section className="card min-w-0 flex-[3_1_480px]">
          <CardHeader title="Proyectos activos">
            <a href="#projects" onClick={() => setTab('projects')} className="text-[13px] text-accent-ink hover:text-accent-strong">
              Ver proyectos
            </a>
          </CardHeader>
          {active.length === 0 ? (
            <Empty>Sin proyectos activos.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse sm:min-w-[520px] text-[13px]">
                <thead>
                  <tr className="text-left text-xs text-mute">
                    <th className="px-4 py-2.5 font-medium">Proyecto</th>
                    <th className="px-4 py-2.5 font-medium">Cobrado</th>
                    <th className="px-4 py-2.5 font-medium">Entrega</th>
                    <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Equipo</th>
                  </tr>
                </thead>
                <tbody>
                  {active.map((p) => {
                    const v = pct(p.paidARS, p.budgetARS);
                    return (
                      <tr key={p.id} className="border-t border-line2 hover:bg-hover">
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => onOpenProject(p.id)} className="text-left font-medium hover:text-accent-ink">
                            {p.name}
                          </button>
                          <div className="text-xs text-mute">{p.client}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Progress value={v} className="w-14 sm:w-24" />
                            <span className="num text-xs">{v}%</span>
                          </div>
                        </td>
                        <td className={`px-4 py-3 ${daysUntil(p.deadline) < 0 ? 'text-bad' : 'text-soft'}`}>{shortDate(p.deadline)}</td>
                        <td className="hidden px-4 py-3 sm:table-cell">
                          <div className="flex pl-1.5">
                            {(p.contributions || []).slice(0, 4).map((c) => (
                              <Avatar key={c.member} name={c.member} size={26} ring />
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card min-w-0 flex-[2_1_320px]">
          <CardHeader title="Últimos movimientos" />
          {recent.length === 0 ? (
            <Empty>Todavía no hay movimientos.</Empty>
          ) : (
            <ol className="flex flex-col gap-4 px-[18px] pb-4">
              {recent.map((t) => {
                const income = t.type === 'Ingreso';
                const Icon = income ? ArrowDownLeft : ArrowUpRight;
                return (
                  <li key={t.id} className="flex items-center gap-3">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${income ? 'bg-ok-bg text-ok' : 'bg-line2 text-soft'}`}>
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 text-[13px]">
                      <div className="truncate">{t.title}</div>
                      <div className="text-xs text-mute">
                        {shortDate(t.date)} · {t.projectName || t.category}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`num text-[13px] ${income ? 'text-ok' : ''}`}>
                        {income ? '+' : '−'}
                        {ars(t.amountARS)}
                      </div>
                      {t.status === 'Pendiente' && <Chip tone={STATUS_TONE[t.status]}>{t.status}</Chip>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
