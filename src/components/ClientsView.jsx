import React, { useState } from 'react';
import { Plus, Pencil, Mail, Phone } from 'lucide-react';
import { Chip, Dialog, Empty, Field, STATUS_TONE } from './ui';
import { ars, initials, avatarColors } from '../lib/format';

const EMPTY = { name: '', industry: '', cuit: '', iva: 'Responsable inscripto', invoicing: '', address: '', notes: '', contacts: [] };
const IVA = ['Responsable inscripto', 'Monotributo', 'Exento', 'Consumidor final', 'Exterior'];

function Logo({ name, size = 40 }) {
  const [bg, fg] = avatarColors(name);
  return (
    <span className="grid shrink-0 place-items-center rounded-[10px] font-semibold" style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.33 }}>
      {initials(name)}
    </span>
  );
}

function ClientForm({ initial, onSave, onCancel, onDelete }) {
  const [c, setC] = useState({ ...EMPTY, ...initial, contacts: initial.contacts?.length ? initial.contacts : [{ name: '', role: '', email: '', phone: '' }] });
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });
  const setContact = (i, k) => (e) => setC({ ...c, contacts: c.contacts.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!c.name.trim()) return;
        onSave({ ...c, name: c.name.trim(), contacts: c.contacts.filter((x) => x.name.trim()) });
      }}
    >
      <Field label="Razón social" className="sm:col-span-2">
        <input className="field" name="organization" autoComplete="organization" required value={c.name} onChange={set('name')} />
      </Field>
      <Field label="Rubro">
        <input className="field" autoComplete="off" value={c.industry} onChange={set('industry')} placeholder="Ej: Distribución mayorista…" />
      </Field>
      <Field label="CUIT">
        <input className="field num" inputMode="numeric" autoComplete="off" spellCheck={false} value={c.cuit} onChange={set('cuit')} placeholder="30-12345678-9…" />
      </Field>
      <Field label="Condición IVA">
        <select className="field" value={c.iva} onChange={set('iva')}>
          {IVA.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </Field>
      <Field label="Facturación">
        <input className="field" autoComplete="off" value={c.invoicing} onChange={set('invoicing')} placeholder="Ej: Factura A · 30 días…" />
      </Field>
      <Field label="Domicilio fiscal" className="sm:col-span-2">
        <input className="field" autoComplete="street-address" value={c.address} onChange={set('address')} />
      </Field>
      <fieldset className="grid gap-3 sm:col-span-2">
        <legend className="label">Contactos</legend>
        {c.contacts.map((k, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
            <input className="field" aria-label="Nombre del contacto" autoComplete="off" value={k.name} onChange={setContact(i, 'name')} placeholder="Nombre…" />
            <input className="field" aria-label="Rol" autoComplete="off" value={k.role} onChange={setContact(i, 'role')} placeholder="Rol (Compras, IT…)" />
            <input className="field" type="email" aria-label="Email" autoComplete="off" spellCheck={false} value={k.email} onChange={setContact(i, 'email')} placeholder="nombre@empresa.com…" />
            <input className="field" type="tel" aria-label="Teléfono" autoComplete="off" value={k.phone} onChange={setContact(i, 'phone')} placeholder="+54 11…" />
          </div>
        ))}
        <button type="button" className="btn justify-self-start" onClick={() => setC({ ...c, contacts: [...c.contacts, { name: '', role: '', email: '', phone: '' }] })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar contacto
        </button>
      </fieldset>
      <Field label="Nota interna" className="sm:col-span-2">
        <textarea className="field h-20 py-2" value={c.notes} onChange={set('notes')} />
      </Field>
      <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
        {onDelete ? (
          <button type="button" className="btn text-bad" onClick={onDelete}>
            Eliminar ficha
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-p">
            Guardar cliente
          </button>
        </div>
      </div>
    </form>
  );
}

export default function ClientsView({ clients, projects, onAdd, onUpdate, onRemove, onUpdateProject, onOpenProject }) {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);

  // Clients with a saved record plus any client name that only appears on a project.
  const names = new Set(clients.map((c) => c.name));
  const all = [
    ...clients,
    ...[...new Set(projects.map((p) => p.client).filter(Boolean))].filter((n) => !names.has(n)).map((name) => ({ name, unsaved: true })),
  ].map((c) => {
    const ps = projects.filter((p) => p.client === c.name);
    const billed = ps.reduce((a, p) => a + (p.budgetARS || 0), 0);
    const due = ps.reduce((a, p) => a + Math.max(0, (p.budgetARS || 0) - (p.paidARS || 0)), 0);
    const late = ps.some((p) => p.status === 'Pendiente Pago');
    const active = ps.some((p) => p.status !== 'Completado');
    return { ...c, projects: ps, billed, due, state: late ? 'Debe' : active ? 'Activo' : 'Al día' };
  });
  const shown = all.filter((c) => `${c.name} ${c.cuit || ''}`.toLowerCase().includes(q.toLowerCase()));
  const sel = all.find((c) => c.name === selected) || shown[0];

  const save = (data) => {
    if (editing?.id) onUpdate(editing.id, data);
    else onAdd(data);
    // Projects link to a client by name: carry them over when the name changes.
    const oldName = editing?.name;
    if (oldName && data.name && data.name !== oldName) {
      projects.filter((p) => p.client === oldName).forEach((p) => onUpdateProject(p._id || p.id, { client: data.name }));
    }
    setSelected(data.name);
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Clientes</h1>
          <p className="mt-1 text-[13px] text-mute">
            {all.length} empresas · {all.filter((c) => c.state !== 'Al día').length} con proyectos activos
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <input
            type="search"
            name="q"
            autoComplete="off"
            aria-label="Buscar clientes"
            placeholder="Buscar por nombre o CUIT…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="field flex-1 sm:w-64"
          />
          <button type="button" className="btn btn-p" onClick={() => setEditing({})}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo cliente
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-start gap-4">
        <section aria-label="Lista de clientes" className="card flex min-w-0 flex-[1_1_300px] flex-col gap-0.5 p-2">
          {shown.length === 0 && <Empty>Sin resultados.</Empty>}
          {shown.map((c) => (
            <button
              key={c.name}
              type="button"
              aria-pressed={sel?.name === c.name}
              onClick={() => setSelected(c.name)}
              className={`flex w-full items-center gap-3 rounded-[10px] border p-3 text-left transition-colors ${
                sel?.name === c.name ? 'border-accent/40 bg-accent-bg' : 'border-transparent hover:bg-hover'
              }`}
            >
              <Logo name={c.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="text-xs text-mute">{c.industry || (c.unsaved ? 'Sin ficha' : '—')}</span>
              </span>
              <Chip tone={c.state === 'Debe' ? 'bad' : c.state === 'Activo' ? 'info' : 'ok'}>{c.state}</Chip>
            </button>
          ))}
        </section>

        {sel && (
          <section aria-live="polite" className="card flex min-w-0 flex-[2_1_480px] flex-col">
            <div className="flex flex-wrap items-center gap-4 p-5">
              <Logo name={sel.name} size={56} />
              <div className="min-w-[200px] flex-1">
                <h2 className="text-xl font-semibold">{sel.name}</h2>
                <p className="mt-1 text-[13px] text-mute">{sel.industry || 'Completá la ficha con los datos fiscales y contactos.'}</p>
              </div>
              <button type="button" className="btn" onClick={() => setEditing(sel.unsaved ? { name: sel.name } : sel)}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                {sel.unsaved ? 'Completar ficha' : 'Editar datos'}
              </button>
            </div>

            <div className="grid grid-cols-3 border-y border-line">
              {[
                ['Presupuestado', ars(sel.billed), ''],
                ['Saldo pendiente', ars(sel.due), sel.due > 0 ? (sel.state === 'Debe' ? 'text-bad' : 'text-warn') : 'text-ok'],
                ['Proyectos', sel.projects.length, ''],
              ].map(([l, v, tone], i) => (
                <div key={l} className={`px-4 py-3.5 sm:px-5 ${i < 2 ? 'border-r border-line' : ''}`}>
                  <div className="text-xs text-mute">{l}</div>
                  <div className={`num mt-1 text-sm sm:text-[17px] ${tone}`}>{v}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-6 p-5">
              <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-3">
                <h3 className="text-[13px] font-semibold text-soft">Datos fiscales</h3>
                <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-[13px]">
                  <dt className="text-mute">CUIT</dt>
                  <dd className="num">{sel.cuit || '—'}</dd>
                  <dt className="text-mute">Condición IVA</dt>
                  <dd>{sel.iva || '—'}</dd>
                  <dt className="text-mute">Facturación</dt>
                  <dd>{sel.invoicing || '—'}</dd>
                  <dt className="text-mute">Domicilio</dt>
                  <dd className="break-words">{sel.address || '—'}</dd>
                </dl>
              </div>
              <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-3">
                <h3 className="text-[13px] font-semibold text-soft">Contactos</h3>
                {!(sel.contacts || []).length && <p className="text-[13px] text-mute">Sin contactos cargados.</p>}
                {(sel.contacts || []).map((k) => (
                  <div key={k.name} className="text-[13px]">
                    <div className="font-medium">
                      {k.name} {k.role && <span className="font-normal text-mute">· {k.role}</span>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-mute">
                      {k.email && (
                        <a href={`mailto:${k.email}`} className="inline-flex items-center gap-1 break-all text-accent-ink hover:text-accent-strong">
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          {k.email}
                        </a>
                      )}
                      {k.phone && (
                        <a href={`tel:${k.phone.replace(/\s/g, '')}`} className="num inline-flex items-center gap-1 text-accent-ink hover:text-accent-strong">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          {k.phone}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 px-5 pb-5">
              <h3 className="text-[13px] font-semibold text-soft">Proyectos</h3>
              {sel.projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProject(p.id)}
                  className="flex items-center gap-3 rounded-[10px] border border-line px-3.5 py-3 text-left hover:bg-hover"
                >
                  <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                  <span className="num hidden text-[13px] text-soft sm:inline">{ars(p.budgetARS)}</span>
                  <Chip tone={STATUS_TONE[p.status] || 'neu'}>{p.status}</Chip>
                </button>
              ))}
              {sel.notes && (
                <div className="mt-1.5 rounded-[10px] bg-sunk px-3.5 py-3 text-[13px] leading-relaxed text-soft">
                  <span className="mb-0.5 block text-xs text-mute">Nota interna</span>
                  {sel.notes}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <Dialog open={!!editing} wide onClose={() => setEditing(null)} title={editing?.id ? 'Editar cliente' : 'Nuevo cliente'}>
        {editing && (
          <ClientForm
            initial={editing}
            onSave={save}
            onCancel={() => setEditing(null)}
            onDelete={
              editing.id
                ? () => {
                    if (window.confirm(`¿Eliminar la ficha de "${editing.name}"? Los proyectos no se borran.`)) {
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
