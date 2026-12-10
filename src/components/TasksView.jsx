import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Avatar, Chip, Dialog, Field } from './ui';
import { STATUS_LABEL } from './ProjectsView';
import { daysUntil, shortDate } from '../lib/format';

const COLUMNS = [
  ['todo', '#8B91A3'],
  ['doing', '#8B7CF6'],
  ['review', '#F5B544'],
  ['done', '#4ADE9A'],
];
const PRIORITY_TONE = { Alta: 'bad', Media: 'warn', Baja: 'neu' };
const EMPTY = { title: '', projectId: '', assignee: '', due: '', priority: 'Media', status: 'todo', notes: '' };

function TaskForm({ initial, projects, team, onSave, onDelete, onCancel }) {
  const [t, setT] = useState({ ...EMPTY, ...initial });
  const set = (k) => (e) => setT({ ...t, [k]: e.target.value });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (t.title.trim()) onSave({ ...t, title: t.title.trim(), assignee: t.assignee.trim() });
      }}
    >
      <Field label="Tarea" className="sm:col-span-2">
        <input className="field" name="title" autoComplete="off" required value={t.title} onChange={set('title')} placeholder="Ej: Revisar PR de webhooks…" />
      </Field>
      <Field label="Proyecto">
        <select className="field" value={t.projectId} onChange={set('projectId')}>
          <option value="">Interno</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Responsable">
        <input className="field" list="team-names" autoComplete="off" value={t.assignee} onChange={set('assignee')} placeholder="Nombre…" />
        <datalist id="team-names">
          {team.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </Field>
      <Field label="Vence">
        <input className="field" type="date" value={t.due} onChange={set('due')} />
      </Field>
      <Field label="Prioridad">
        <select className="field" value={t.priority} onChange={set('priority')}>
          {Object.keys(PRIORITY_TONE).map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </Field>
      <Field label="Estado">
        <select className="field" value={t.status} onChange={set('status')}>
          {COLUMNS.map(([id]) => (
            <option key={id} value={id}>
              {STATUS_LABEL[id]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notas" className="sm:col-span-2">
        <textarea className="field h-24 py-2" value={t.notes} onChange={set('notes')} />
      </Field>
      <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
        {onDelete ? (
          <button type="button" className="btn text-bad" onClick={onDelete}>
            Eliminar tarea
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-p">
            Guardar tarea
          </button>
        </div>
      </div>
    </form>
  );
}

export default function TasksView({ tasks, projects, team, onAdd, onUpdate, onRemove }) {
  const [who, setWho] = useState('all');
  const [projectId, setProjectId] = useState('all');
  const [editing, setEditing] = useState(null); // task, or { status } for a new one
  const [dragId, setDragId] = useState(null);

  const shown = tasks.filter((t) => (who === 'all' || t.assignee === who) && (projectId === 'all' || t.projectId === projectId));
  const open = shown.filter((t) => t.status !== 'done');
  const urgent = open.filter((t) => t.due && daysUntil(t.due) <= 0).length;
  const people = ['all', ...team];
  const projectOf = (t) => projects.find((p) => p.id === t.projectId);

  const save = (t) => {
    if (editing?.id) onUpdate(editing.id, t);
    else onAdd(t);
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Tareas del equipo</h1>
          <p className="mt-1 text-[13px] text-mute">
            {open.length} abiertas · {urgent} para hoy o vencidas
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <label className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-mute sm:flex-none">
            <span className="hidden sm:inline">Proyecto</span>
            <select className="field min-w-0 flex-1 sm:w-auto sm:max-w-[260px]" aria-label="Filtrar por proyecto" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="all">Todos los proyectos</option>
              <option value="">Interno</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-p" onClick={() => setEditing({ status: 'todo', assignee: who === 'all' ? '' : who })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva tarea
          </button>
        </div>
      </header>

      <div role="group" aria-label="Filtrar por persona" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {people.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={who === p}
            onClick={() => setWho(p)}
            className={`btn h-9 shrink-0 rounded-full pl-1.5 pr-3 ${who === p ? 'border-accent bg-accent-bg text-ink hover:bg-accent-bg' : 'text-dim'}`}
          >
            {p === 'all' ? (
              <span className="grid h-6 w-6 place-items-center rounded-full bg-line2 text-[10px] text-soft">∗</span>
            ) : (
              <Avatar name={p} size={24} />
            )}
            {p === 'all' ? 'Todos' : p}
            <span className="text-xs text-mute">{p === 'all' ? tasks.length : tasks.filter((t) => t.assignee === p).length}</span>
          </button>
        ))}
      </div>

      {/* Phones: swipe between columns. Tablets: 2 columns. Desktop: 4. */}
      <div className="-mx-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
        {COLUMNS.map(([status, dot]) => {
          const list = shown.filter((t) => t.status === status);
          return (
            <section
              key={status}
              aria-label={STATUS_LABEL[status]}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId) onUpdate(dragId, { status });
                setDragId(null);
              }}
              className="flex min-h-40 w-[86%] max-w-[340px] shrink-0 snap-start flex-col gap-2 rounded-xl border border-line2 bg-sunk p-2.5 sm:w-auto sm:max-w-none"
            >
              <div className="flex items-center gap-2 px-1 pb-1.5 pt-1">
                <span className="h-2 w-2 rounded-full" style={{ background: dot }} aria-hidden="true" />
                <h2 className="text-[13px] font-semibold">{STATUS_LABEL[status]}</h2>
                <span className="text-xs text-mute">{list.length}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon ml-auto h-8 w-8"
                  aria-label={`Agregar tarea en ${STATUS_LABEL[status]}`}
                  onClick={() => setEditing({ status, assignee: who === 'all' ? '' : who })}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {list.map((t) => {
                const p = projectOf(t);
                const d = daysUntil(t.due);
                return (
                  <button
                    key={t.id}
                    type="button"
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    onClick={() => setEditing(t)}
                    className={`flex cursor-grab flex-col gap-2.5 rounded-[10px] border border-line bg-panel p-3 text-left transition-colors hover:border-line4 ${
                      dragId === t.id ? 'opacity-50' : ''
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-xs text-mute">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-sm" style={{ background: p?.color || '#8B91A3' }} aria-hidden="true" />
                      <span className="truncate">{p?.name || 'Interno'}</span>
                    </span>
                    <span className={`text-sm font-medium leading-snug ${status === 'done' ? 'text-mute line-through' : ''}`}>{t.title}</span>
                    <span className="flex items-center gap-2">
                      <Chip tone={PRIORITY_TONE[t.priority]}>{t.priority}</Chip>
                      {t.due && (
                        <span className={`text-xs ${status !== 'done' && d < 0 ? 'text-bad' : status !== 'done' && d === 0 ? 'text-warn' : 'text-mute'}`}>
                          {d === 0 ? 'Hoy' : d < 0 && status !== 'done' ? `Vencida ${shortDate(t.due)}` : shortDate(t.due)}
                        </span>
                      )}
                      {t.assignee && <Avatar name={t.assignee} size={24} className="ml-auto" />}
                    </span>
                  </button>
                );
              })}
              {list.length === 0 && <p className="px-2 py-4 text-center text-[13px] text-mute">Sin tareas</p>}
            </section>
          );
        })}
      </div>

      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar tarea' : 'Nueva tarea'}>
        {editing && (
          <TaskForm
            initial={editing}
            projects={projects}
            team={team}
            onSave={save}
            onCancel={() => setEditing(null)}
            onDelete={
              editing.id
                ? () => {
                    if (window.confirm(`¿Eliminar la tarea "${editing.title}"?`)) {
                      onRemove(editing.id);
                      setEditing(null);
                    }
                  }
                : null
            }
          />
        )}
      </Dialog>
    </div>
  );
}
