import React, { useEffect, useState } from 'react';
import { Plus, Eye, EyeOff, Copy, ShieldCheck, Pencil, Wand2 } from 'lucide-react';
import { Chip, Dialog, Empty, Field } from './ui';
import { generatePassword } from '../lib/vaultCrypto';
import { daysUntil, shortDate } from '../lib/format';

const SECURITY = ['2FA', 'Sin 2FA', 'Token', 'Solo VPN'];
const SECURITY_TONE = { '2FA': 'ok', 'Sin 2FA': 'warn', Token: 'neu', 'Solo VPN': 'neu' };
const ROTATE_DAYS = 90;
function ItemForm({ initial, projects, onSave, onDelete, onCancel }) {
  const [f, setF] = useState({ name: '', host: '', username: '', password: '', projectId: '', security: '2FA', notes: '', ...initial });
  const [show, setShow] = useState(!initial.id);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (f.name.trim()) onSave(f);
      }}
    >
      <Field label="Servicio">
        <input className="field" autoComplete="off" required value={f.name} onChange={set('name')} placeholder="Ej: AWS consola prod…" />
      </Field>
      <Field label="URL o host">
        <input className="field" autoComplete="off" spellCheck={false} value={f.host} onChange={set('host')} placeholder="console.aws.amazon.com…" />
      </Field>
      <Field label="Usuario">
        <input className="field num" autoComplete="off" spellCheck={false} value={f.username} onChange={set('username')} />
      </Field>
      <Field label="Contraseña o token">
        <div className="flex gap-1.5">
          <input
            className="field num min-w-0 flex-1"
            type={show ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            value={f.password}
            onChange={set('password')}
          />
          <button type="button" className="btn btn-icon shrink-0" aria-label={show ? 'Ocultar' : 'Mostrar'} onClick={() => setShow(!show)}>
            {show ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="btn btn-icon shrink-0"
            aria-label="Generar contraseña segura"
            onClick={() => {
              setF({ ...f, password: generatePassword() });
              setShow(true);
            }}
          >
            <Wand2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </Field>
      <Field label="Proyecto">
        <select className="field" value={f.projectId} onChange={set('projectId')}>
          <option value="">Interno pushArg</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Seguridad">
        <select className="field" value={f.security} onChange={set('security')}>
          {SECURITY.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Notas (también se cifran)" className="sm:col-span-2">
        <textarea className="field h-20 py-2" value={f.notes} onChange={set('notes')} placeholder="Códigos de recuperación, a quién pedir el 2FA…" />
      </Field>
      <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
        {onDelete ? (
          <button type="button" className="btn text-bad" onClick={onDelete}>
            Eliminar acceso
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-p">
            Guardar acceso
          </button>
        </div>
      </div>
    </form>
  );
}

export default function VaultView({ store, projects, me }) {
  const plain = store.items;
  const [folder, setFolder] = useState('all');
  const [revealed, setRevealed] = useState({});
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState('');

  // Passwords are only in memory: hide revealed ones again after a minute.
  useEffect(() => {
    if (!Object.values(revealed).some(Boolean)) return undefined;
    const id = setTimeout(() => setRevealed({}), 60000);
    return () => clearTimeout(id);
  }, [revealed]);

  const count = (pid) => plain.filter((x) => (x.projectId || '') === pid).length;
  const shown = folder === 'all' ? plain : plain.filter((x) => (x.projectId || '') === folder);
  const stale = plain.filter((x) => daysUntil(x.updatedAt) < -ROTATE_DAYS);
  const folders = [
    ['all', 'Todos', plain.length, null],
    ...projects.filter((p) => count(p.id)).map((p) => [p.id, p.name, count(p.id), p.color]),
    ['', 'Interno pushArg', count(''), '#8B91A3'],
  ];

  const save = async (f) => {
    const { name, host, username, password, security, notes, projectId } = f;
    const record = { name, host, username, password, security, notes, projectId, updatedAt: new Date().toISOString(), updatedBy: me };
    if (editing?.id) store.update(editing.id, record);
    else store.add(record);
    setEditing(null);
  };

  const copy = async (it) => {
    try {
      await navigator.clipboard.writeText(it.password || '');
      setToast(`Copiada: ${it.name}. Se borra del portapapeles en 30 s.`);
      setTimeout(() => navigator.clipboard.writeText('').catch(() => {}), 30000);
    } catch {
      setToast('No se pudo copiar. Mostrala y copiala a mano.');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Bóveda de accesos</h1>
          <p className="mt-1 text-[13px] text-mute">Claves, tokens y cuentas de cada proyecto.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-p" onClick={() => setEditing({ projectId: folder === 'all' ? '' : folder })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo acceso
          </button>
        </div>
      </header>

      <div role="status" className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[10px] border border-ok/30 bg-ok-bg px-4 py-3 text-[13px]">
        <span className="flex items-center gap-2 font-medium text-ok">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Cifrada en el servidor
        </span>
        <span className="text-dim">La ve todo el equipo con su usuario de pushArg. Si olvidás tu clave, se resetea el usuario y no se pierde nada.</span>
        {stale.length > 0 && <span className="text-warn sm:ml-auto">{stale.length} claves para rotar</span>}
      </div>

      {!store.remote && (
        <p className="rounded-[10px] border border-warn/30 bg-warn-bg px-4 py-3 text-[13px] text-warn">
          No se pudo conectar con la bóveda del servidor. Lo que cargues ahora queda solo en esta pestaña hasta que vuelva la conexión.
        </p>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <nav aria-label="Carpetas" className="flex w-full flex-row gap-1 overflow-x-auto md:w-56 md:flex-col md:gap-0.5">
          {folders.map(([id, label, n, color]) => (
            <button
              key={id || 'internal'}
              type="button"
              aria-current={folder === id ? 'true' : undefined}
              onClick={() => setFolder(id)}
              className={`flex h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-medium ${
                folder === id ? 'bg-accent-bg text-ink' : 'text-dim hover:bg-hover hover:text-ink'
              }`}
            >
              {color && <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: color }} aria-hidden="true" />}
              <span className="truncate">{label}</span>
              <span className="num ml-auto pl-2 text-xs">{n}</span>
            </button>
          ))}
        </nav>

        <section className="card min-w-0 flex-[999_1_560px] overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <h2 className="h-card">
              {folders.find(([id]) => id === folder)?.[1]} <span className="font-normal text-mute">· {shown.length} accesos</span>
            </h2>
            <span aria-live="polite" className="text-xs text-ok">
              {toast}
            </span>
          </div>
          {shown.length === 0 ? (
            <Empty>Sin accesos en esta carpeta.</Empty>
          ) : (
            <>
            <ul className="md:hidden">
              {shown.map((it) => {
                const old = daysUntil(it.updatedAt) < -ROTATE_DAYS;
                const open = revealed[it.id];
                return (
                  <li key={it.id} className="flex flex-col gap-2 border-t border-line2 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className={`font-medium ${it.unreadable ? 'text-bad' : ''}`}>{it.name}</div>
                        <div className="truncate text-xs text-mute" translate="no">
                          {it.username}
                          {it.host ? ` · ${it.host}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon shrink-0"
                        aria-label={`Editar ${it.name}`}
                        onClick={() => setEditing(it)}
                        disabled={it.unreadable}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg bg-sunk py-0.5 pl-3 pr-0.5">
                      <span className={`num min-w-0 flex-1 truncate text-[13px] ${open ? '' : 'tracking-[.12em]'}`} translate="no">
                        {open ? it.password : '••••••••••'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        aria-label={`${open ? 'Ocultar' : 'Mostrar'} contraseña de ${it.name}`}
                        onClick={() => setRevealed({ ...revealed, [it.id]: !open })}
                        disabled={it.unreadable}
                      >
                        {open ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                      <button type="button" className="btn btn-ghost btn-icon" aria-label={`Copiar contraseña de ${it.name}`} onClick={() => copy(it)} disabled={it.unreadable}>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      {it.security ? <Chip tone={SECURITY_TONE[it.security]}>{it.security}</Chip> : <span />}
                      <span className={old ? 'text-warn' : 'text-mute'}>
                        {shortDate(it.updatedAt)}
                        {old && ' · rotar'}
                        {it.updatedBy && ` · ${it.updatedBy}`}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] border-collapse text-[13px]">
                <thead>
                  <tr className="text-left text-xs text-mute">
                    <th className="px-3 py-2.5 font-medium">Servicio</th>
                    <th className="px-3 py-2.5 font-medium">Usuario</th>
                    <th className="px-3 py-2.5 font-medium">Contraseña</th>
                    <th className="px-3 py-2.5 font-medium">Seguridad</th>
                    <th className="px-3 py-2.5 font-medium">Actualizada</th>
                    <th className="px-2 py-2.5">
                      <span className="sr-only">Editar</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((it) => {
                    const old = daysUntil(it.updatedAt) < -ROTATE_DAYS;
                    const open = revealed[it.id];
                    return (
                      <tr key={it.id} className="border-t border-line2 hover:bg-hover">
                        <td className="px-3 py-3">
                          <div className={`font-medium ${it.unreadable ? 'text-bad' : ''}`}>{it.name}</div>
                          <div className="break-all text-xs text-mute" translate="no">
                            {it.host}
                          </div>
                        </td>
                        <td className="num px-3 py-3 text-soft" translate="no">
                          {it.username}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-0.5">
                            <span className={`num min-w-28 ${open ? '' : 'tracking-[.12em]'}`} translate="no">
                              {open ? it.password : '••••••••••'}
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost h-8 w-8 px-0"
                              aria-label={`${open ? 'Ocultar' : 'Mostrar'} contraseña de ${it.name}`}
                              onClick={() => setRevealed({ ...revealed, [it.id]: !open })}
                              disabled={it.unreadable}
                            >
                              {open ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost h-8 w-8 px-0"
                              aria-label={`Copiar contraseña de ${it.name}`}
                              onClick={() => copy(it)}
                              disabled={it.unreadable}
                            >
                              <Copy className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-3">{it.security && <Chip tone={SECURITY_TONE[it.security]}>{it.security}</Chip>}</td>
                        <td className={`whitespace-nowrap px-3 py-3 ${old ? 'text-warn' : 'text-mute'}`}>
                          {shortDate(it.updatedAt)}
                          {old && ' · rotar'}
                          {it.updatedBy && <div className="text-xs text-mute">{it.updatedBy}</div>}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <button
                            type="button"
                            className="btn btn-ghost h-8 w-8 px-0"
                            aria-label={`Editar ${it.name}`}
                            onClick={() => setEditing(it)}
                            disabled={it.unreadable}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      </div>

      <Dialog open={!!editing} wide onClose={() => setEditing(null)} title={editing?.id ? 'Editar acceso' : 'Nuevo acceso'}>
        {editing && (
          <ItemForm
            initial={editing}
            projects={projects}
            onSave={save}
            onCancel={() => setEditing(null)}
            onDelete={
              editing.id
                ? () => {
                    if (window.confirm(`¿Eliminar el acceso "${editing.name}"? No se puede recuperar.`)) {
                      store.remove(editing.id);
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
