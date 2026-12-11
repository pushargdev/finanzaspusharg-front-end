import React, { useState } from 'react';
import { Plus, Check, Pencil, Trash2, Eye, EyeOff, Copy } from 'lucide-react';
import { Avatar, CardHeader, Chip, Empty, Progress, STATUS_TONE } from './ui';
import { milestonesWithStatus } from './HomeView';
import { ars, usd, pct, shortDate, daysUntil, idOf } from '../lib/format';

function ProjectList({ projects, selectedId, onSelect, onNew }) {
  const [q, setQ] = useState('');
  const shown = projects.filter((p) => `${p.name} ${p.client}`.toLowerCase().includes(q.toLowerCase()));
  const groups = [
    ['', shown.filter((p) => p.status !== 'Completado')],
    ['Completados', shown.filter((p) => p.status === 'Completado')],
  ];
  return (
    <aside aria-label="Lista de proyectos" className="hidden w-[260px] shrink-0 flex-col gap-3 xl:flex">
      <div className="flex items-center justify-between px-1">
        <h2 className="h-card">Proyectos</h2>
        <button type="button" className="btn btn-icon" aria-label="Crear proyecto" onClick={onNew}>
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <input
        type="search"
        name="q"
        autoComplete="off"
        aria-label="Filtrar proyectos"
        placeholder="Filtrar…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="field"
      />
      <nav className="flex flex-col gap-0.5">
        {groups.map(([label, list]) =>
          list.length ? (
            <React.Fragment key={label || 'active'}>
              {label && <p className="mx-3 mb-1 mt-3 text-[11px] font-semibold uppercase tracking-wider text-mute">{label}</p>}
              {list.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelect(p.id)}
                  aria-current={p.id === selectedId ? 'true' : undefined}
                  className={`rounded-lg px-3 py-2.5 text-left ${p.id === selectedId ? 'bg-accent-bg' : 'hover:bg-hover'}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden="true" />
                    <span className="truncate font-medium">{p.name}</span>
                  </span>
                  <span className="ml-4 mt-0.5 block truncate text-xs text-mute">
                    {p.client} · {pct(p.paidARS, p.budgetARS)}%
                  </span>
                </button>
              ))}
            </React.Fragment>
          ) : null
        )}
        {shown.length === 0 && <p className="px-3 py-4 text-sm text-mute">Sin resultados.</p>}
      </nav>
    </aside>
  );
}

function Stat({ label, ars: a, usd: u, tone = '' }) {
  return (
    <div>
      <div className="text-xs text-mute">{label}</div>
      <div className={`num mt-1 text-lg ${tone}`}>{ars(a)}</div>
      {u !== undefined && <div className="num text-xs text-mute">{usd(u)}</div>}
    </div>
  );
}

// The project's accounts (mail + password), stored encrypted in the vault.
function ProjectAccounts({ items, onAdd, onRemove }) {
  const [mail, setMail] = useState('');
  const [password, setPassword] = useState('');
  const [adding, setAdding] = useState(false);
  const [shown, setShown] = useState({});
  const [copied, setCopied] = useState('');

  const copy = async (it) => {
    try {
      await navigator.clipboard.writeText(it.password || '');
      setCopied(it.id);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setShown({ ...shown, [it.id]: true });
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 && !adding && <p className="text-[13px] text-mute">Sin mails cargados.</p>}
      {items.map((it) => (
        <div key={it.id} className="rounded-lg bg-sunk px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-[13px]" translate="no">{it.username || it.name}</span>
            <button
              type="button"
              className="btn btn-ghost h-7 w-7 shrink-0 px-0"
              aria-label={`Borrar ${it.username || it.name}`}
              onClick={() => window.confirm(`¿Borrar ${it.username || it.name} y su clave?`) && onRemove(it.id)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-0.5">
            <span className={`num min-w-0 flex-1 truncate text-[13px] text-soft ${shown[it.id] ? '' : 'tracking-[.12em]'}`} translate="no">
              {shown[it.id] ? it.password || '—' : '••••••••'}
            </span>
            <button
              type="button"
              className="btn btn-ghost h-7 w-7 px-0"
              aria-label={`${shown[it.id] ? 'Ocultar' : 'Mostrar'} clave de ${it.username || it.name}`}
              onClick={() => setShown({ ...shown, [it.id]: !shown[it.id] })}
            >
              {shown[it.id] ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
            <button type="button" className="btn btn-ghost h-7 w-7 px-0" aria-label={`Copiar clave de ${it.username || it.name}`} onClick={() => copy(it)}>
              {copied === it.id ? <Check className="h-3.5 w-3.5 text-ok" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      ))}
      {adding ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const m = mail.trim();
            if (!m) return;
            onAdd({ name: m, username: m, password });
            setMail('');
            setPassword('');
            setAdding(false);
          }}
        >
          <input className="field" type="email" aria-label="Mail" placeholder="Mail…" autoComplete="off" spellCheck={false} required value={mail} onChange={(e) => setMail(e.target.value)} />
          <input className="field num" type="text" aria-label="Clave del mail" placeholder="Clave…" autoComplete="off" spellCheck={false} value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn h-8 text-xs" onClick={() => setAdding(false)}>Cancelar</button>
            <button type="submit" className="btn btn-p h-8 text-xs">Guardar</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-ghost h-8 self-start px-2 text-accent-ink" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Agregar mail
        </button>
      )}
    </div>
  );
}

export default function ProjectsView({
  projects,
  transactions,
  tasks,
  vault,
  me,
  selectedId,
  onSelect,
  onNew,
  onEdit,
  onDelete,
  onPay,
  rate,
  setTab,
}) {
  const [section, setSection] = useState('summary');
  const project = projects.find((p) => p.id === selectedId) || projects[0];

  if (!project) {
    return (
      <div className="card">
        <Empty>
          Todavía no hay proyectos.{' '}
          <button type="button" className="text-accent-ink underline" onClick={onNew}>
            Crear el primero
          </button>
        </Empty>
      </div>
    );
  }

  const pid = project.id;
  const pendingARS = Math.max(0, project.budgetARS - project.paidARS);
  const pendingUSD = Math.max(0, project.budgetUSD - project.paidUSD);
  const margin = pct(project.budgetARS - project.teamCostARS, project.budgetARS);
  const txs = transactions.filter((t) => t.projectId === pid || t.projectId === project._id);
  const projectTasks = tasks.filter((t) => t.projectId === pid);
  const team = project.contributions || [];
  const confirmDelete = () => {
    if (window.confirm(`¿Eliminar "${project.name}"? Se borra para todo el equipo y no se puede deshacer.`)) onDelete(idOf(project));
  };

  const tabs = [
    ['summary', 'Resumen'],
    ['tasks', `Tareas ${projectTasks.length}`],
    ['moves', `Movimientos ${txs.length}`],
  ];

  return (
    <div className="flex gap-6">
      <ProjectList projects={projects} selectedId={pid} onSelect={onSelect} onNew={onNew} />

      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <label className="xl:hidden">
          <span className="sr-only">Proyecto</span>
          <select className="field" value={pid} onChange={(e) => onSelect(e.target.value)}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="h-page">{project.name}</h1>
              <Chip tone={STATUS_TONE[project.status] || 'neu'}>{project.status}</Chip>
            </div>
            <p className="mt-2 text-[13px] text-mute">
              <a href="#clients" onClick={() => setTab('clients')} className="text-accent-ink hover:text-accent-strong">
                {project.client}
              </a>
              {' · '}
              {project.category} · {shortDate(project.startDate)} → {shortDate(project.deadline)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-icon" aria-label="Eliminar proyecto" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="btn" onClick={() => onEdit(project)}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Editar
            </button>
            <button type="button" className="btn btn-p" onClick={() => onPay(project)}>
              Registrar cobro
            </button>
          </div>
        </header>

        <div role="tablist" aria-label="Secciones del proyecto" className="flex gap-6 overflow-x-auto border-b border-line">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={section === id}
              onClick={() => setSection(id)}
              className={`-mb-px h-10 whitespace-nowrap border-b-2 text-sm font-medium ${
                section === id ? 'border-accent-hi text-ink' : 'border-transparent text-mute hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {section === 'summary' && (
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex min-w-0 flex-[2_1_440px] flex-col gap-4">
              <section className="card flex flex-col gap-4 p-[18px]">
                <h2 className="h-card">Finanzas del proyecto</h2>
                <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                  <Stat label="Presupuesto" ars={project.budgetARS} usd={project.budgetUSD} />
                  <Stat label="Cobrado" ars={project.paidARS} usd={project.paidUSD} tone="text-ok" />
                  <Stat label="Por cobrar" ars={pendingARS} usd={pendingUSD} tone={pendingARS ? 'text-warn' : ''} />
                  <div>
                    <div className="text-xs text-mute">Costo equipo</div>
                    <div className="num mt-1 text-lg">{ars(project.teamCostARS)}</div>
                    <div className="text-xs text-mute">Margen {margin}%</div>
                  </div>
                </div>
                <Progress value={pct(project.paidARS, project.budgetARS)} className="h-2" />
              </section>

              <section className="card">
                <CardHeader title="Hitos de cobro" />
                {(project.milestones || []).length === 0 ? (
                  <Empty>Sin hitos. Agregalos desde “Editar”.</Empty>
                ) : (
                  <ol>
                    {milestonesWithStatus(project).map((m, i) => {
                      const paid = m.status === 'Cobrado';
                      const late = !paid && daysUntil(m.date) < 0;
                      // Unpaid dollar installments: pesos follow today's rate.
                      const inUSD = !paid && m.currency === 'USD';
                      return (
                        <li key={m._id || i} className="flex flex-wrap items-center gap-3 border-t border-line2 px-[18px] py-3.5 sm:flex-nowrap">
                          {paid ? (
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ok-bg text-ok">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-line4" aria-hidden="true" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-medium">{m.name}</div>
                            <div className="text-xs text-mute">
                              {paid ? 'Cobrado' : 'Vence'} {shortDate(m.date)}
                            </div>
                          </div>
                          <span className="text-right">
                            <span className="num block">{inUSD ? usd(m.amountUSD) : ars(m.amountARS)}</span>
                            {inUSD && <span className="num block text-xs text-mute">≈ {ars(m.amountUSD * rate)}</span>}
                          </span>
                          <Chip tone={paid ? 'ok' : late ? 'bad' : 'neu'}>{paid ? 'Cobrado' : late ? 'Vencido' : 'Pendiente'}</Chip>
                          {!paid && m._id && (
                            <button type="button" className="btn h-8 px-3 text-xs" onClick={() => onPay(project, m._id)}>
                              Cobrar
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {(project.description || project.technologies?.length > 0) && (
                <section className="card p-[18px]">
                  <h2 className="h-card mb-2">Descripción</h2>
                  {project.description && <p className="max-w-[68ch] leading-relaxed text-soft">{project.description}</p>}
                  {project.technologies?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {[...project.technologies, ...(project.platforms || [])].map((t) => (
                        <Chip key={t}>{t}</Chip>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>

            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
              <section className="card flex flex-col gap-3 p-[18px]">
                <h2 className="h-card">Contrato</h2>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-[13px]">
                  <dt className="text-mute">Estado</dt>
                  <dd>{project.contractStatus || 'Sin contrato'}</dd>
                  <dt className="text-mute">Mantenimiento</dt>
                  <dd>
                    {project.hasMaintenance ? (
                      <>
                        <span className="num">{ars(project.maintenanceAmountARS)}</span> · {project.maintenanceFrequency}
                      </>
                    ) : (
                      'No'
                    )}
                  </dd>
                </dl>
              </section>

              <section className="card flex flex-col gap-3.5 p-[18px]">
                <h2 className="h-card">Equipo</h2>
                {team.length === 0 && <p className="text-sm text-mute">Sin integrantes cargados.</p>}
                {team.map((c) => (
                  <div key={c.member} className="flex items-center gap-2.5">
                    <Avatar name={c.member} />
                    <div className="min-w-0 flex-1">
                      <div>{c.member}</div>
                      <div className="truncate text-xs text-mute">{[c.role, c.description].filter(Boolean).join(' · ')}</div>
                    </div>
                  </div>
                ))}
              </section>

              <section className="card flex flex-col gap-2.5 p-[18px]">
                <h2 className="h-card">Mails y claves</h2>
                <ProjectAccounts
                  items={vault.items.filter((v) => v.projectId === pid)}
                  onAdd={(acc) => vault.add({ ...acc, host: '', security: '', notes: '', projectId: pid, updatedAt: new Date().toISOString(), updatedBy: me })}
                  onRemove={vault.remove}
                />
              </section>
            </div>
          </div>
        )}

        {section === 'tasks' && (
          <section className="card">
            {projectTasks.length === 0 ? (
              <Empty>Sin tareas para este proyecto.</Empty>
            ) : (
              <ul>
                {projectTasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 border-t border-line2 px-[18px] py-3 first:border-t-0">
                    <span className="min-w-0 flex-1 truncate">{t.title}</span>
                    <Chip tone={t.status === 'done' ? 'ok' : 'neu'}>{STATUS_LABEL[t.status]}</Chip>
                    {t.assignee && <Avatar name={t.assignee} size={24} />}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {section === 'moves' && (
          <section className="card">
            {txs.length === 0 ? (
              <Empty>Sin movimientos.</Empty>
            ) : (
              <ul>
                {txs.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 border-t border-line2 px-[18px] py-3 first:border-t-0">
                    <span className="num w-16 text-xs text-mute">{shortDate(t.date)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{t.title}</span>
                      {(t.account || t.currency === 'USD') && (
                        <span className="block truncate text-xs text-mute">
                          {[t.method, t.currency === 'USD' ? 'en dólares' : 'en pesos', t.account && `a ${t.account}`].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </span>
                    <span className={`num ${t.type === 'Ingreso' ? 'text-ok' : ''}`}>
                      {t.type === 'Ingreso' ? '+' : '−'}
                      {t.currency === 'USD' ? usd(t.amountUSD) : ars(t.amountARS)}
                    </span>
                    <Chip tone={STATUS_TONE[t.status]}>{t.status}</Chip>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export const STATUS_LABEL = { todo: 'Por hacer', doing: 'En curso', review: 'En revisión', done: 'Hecho' };
