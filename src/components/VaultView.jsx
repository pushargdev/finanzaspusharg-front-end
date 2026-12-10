import React, { useEffect, useState } from 'react';
import { Plus, Eye, EyeOff, Copy, LockKeyhole, ShieldCheck, Pencil, Wand2 } from 'lucide-react';
import { Chip, Dialog, Empty, Field } from './ui';
import { createVaultMeta, unlockVault, seal, unseal, generatePassword } from '../lib/vaultCrypto';
import { fetchVaultMeta, saveVaultMeta } from '../services/api';
import { daysUntil, shortDate } from '../lib/format';

const META_KEY = 'pusharg_vault_meta';
const SECURITY = ['2FA', 'Sin 2FA', 'Token', 'Solo VPN'];
const SECURITY_TONE = { '2FA': 'ok', 'Sin 2FA': 'warn', Token: 'neu', 'Solo VPN': 'neu' };
const ROTATE_DAYS = 90;
const readMeta = () => {
  try {
    return JSON.parse(localStorage.getItem(META_KEY));
  } catch {
    return null;
  }
};

function LockScreen({ meta, onUnlock, onCreate }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const creating = !meta;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (creating && pw.length < 12) return setError('Usá al menos 12 caracteres. Una frase de 4 palabras funciona bien.');
    if (creating && pw !== pw2) return setError('Las dos claves no coinciden. Escribilas de nuevo.');
    setBusy(true);
    try {
      await (creating ? onCreate(pw) : onUnlock(pw));
    } catch {
      setError('Clave maestra incorrecta. Revisá mayúsculas y volvé a intentar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent-bg text-accent-ink">
          <LockKeyhole className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="h-page">{creating ? 'Crear la bóveda del equipo' : 'Bóveda bloqueada'}</h1>
        <p className="text-sm leading-relaxed text-mute">
          {creating
            ? 'Elegí una clave maestra y compartila solo con el equipo, en persona. Las claves se cifran en tu dispositivo: si se pierde la clave maestra no hay forma de recuperarlas.'
            : 'Ingresá la clave maestra del equipo para ver los accesos.'}
        </p>
      </div>
      <form onSubmit={submit} className="card flex flex-col gap-4 p-5">
        {/* Hidden username lets password managers file the master password under a stable entry */}
        <input type="text" name="username" autoComplete="username" value="boveda-pusharg" readOnly hidden />
        <Field label="Clave maestra">
          <input
            className="field"
            type="password"
            name="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            required
          />
        </Field>
        {creating && (
          <Field label="Repetir clave maestra">
            <input className="field" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          </Field>
        )}
        <p aria-live="polite" className="min-h-5 text-[13px] text-bad">
          {error}
        </p>
        <button type="submit" className="btn btn-p" disabled={busy}>
          {busy ? 'Abriendo…' : creating ? 'Crear bóveda' : 'Desbloquear'}
        </button>
      </form>
    </div>
  );
}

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
      <Field label="Notas (también cifradas)" className="sm:col-span-2">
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

export default function VaultView({ store, projects, me, vaultKey, setVaultKey, lockAt, touch }) {
  const [meta, setMeta] = useState(readMeta);
  const [plain, setPlain] = useState([]);
  const [folder, setFolder] = useState('all');
  const [revealed, setRevealed] = useState({});
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(Date.now());

  // The server copy of the meta wins, so every device derives the same key.
  useEffect(() => {
    fetchVaultMeta()
      .then((m) => {
        if (m?.salt) {
          localStorage.setItem(META_KEY, JSON.stringify(m));
          setMeta(m);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!vaultKey) return setPlain([]);
    let alive = true;
    Promise.all(
      store.items.map((it) =>
        unseal(vaultKey, it)
          .then((data) => ({ ...it, ...data }))
          .catch(() => ({ ...it, name: 'No se puede leer', unreadable: true }))
      )
    ).then((list) => alive && setPlain(list));
    return () => {
      alive = false;
    };
  }, [vaultKey, store.items]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!vaultKey) {
    return (
      <LockScreen
        meta={meta}
        onUnlock={async (pw) => setVaultKey(await unlockVault(pw, meta))}
        onCreate={async (pw) => {
          const created = await createVaultMeta(pw);
          localStorage.setItem(META_KEY, JSON.stringify(created.meta));
          setMeta(created.meta);
          saveVaultMeta(created.meta).catch(() => {});
          setVaultKey(created.key);
        }}
      />
    );
  }

  const count = (pid) => plain.filter((x) => (x.projectId || '') === pid).length;
  const shown = folder === 'all' ? plain : plain.filter((x) => (x.projectId || '') === folder);
  const stale = plain.filter((x) => daysUntil(x.updatedAt) < -ROTATE_DAYS);
  const left = Math.max(0, Math.round((lockAt - now) / 1000));
  const folders = [
    ['all', 'Todos', plain.length, null],
    ...projects.filter((p) => count(p.id)).map((p) => [p.id, p.name, count(p.id), p.color]),
    ['', 'Interno pushArg', count(''), '#8B91A3'],
  ];

  const save = async (f) => {
    const { name, host, username, password, security, notes, projectId } = f;
    const blob = await seal(vaultKey, { name, host, username, password, security, notes });
    const record = { ...blob, projectId, updatedAt: new Date().toISOString(), updatedBy: me };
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
    <div className="flex flex-col gap-5" onPointerDown={touch} onKeyDown={touch}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Bóveda de accesos</h1>
          <p className="mt-1 text-[13px] text-mute">Claves, tokens y cuentas de cada proyecto.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={() => setVaultKey(null)}>
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Bloquear ahora
          </button>
          <button type="button" className="btn btn-p" onClick={() => setEditing({ projectId: folder === 'all' ? '' : folder })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo acceso
          </button>
        </div>
      </header>

      <div role="status" className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[10px] border border-ok/30 bg-ok-bg px-4 py-3 text-[13px]">
        <span className="flex items-center gap-2 font-medium text-ok">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Desbloqueada
        </span>
        <span className="text-dim">
          Se bloquea sola en{' '}
          <span className="num text-ink">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </span>
        </span>
        <span className="text-dim">Cifrado en tu dispositivo: el servidor nunca ve las claves</span>
        {stale.length > 0 && <span className="text-warn sm:ml-auto">{stale.length} claves para rotar</span>}
      </div>

      {!store.remote && (
        <p className="rounded-[10px] border border-warn/30 bg-warn-bg px-4 py-3 text-[13px] text-warn">
          Por ahora los accesos se guardan solo en este dispositivo (cifrados). Se van a compartir con el equipo cuando el servidor tenga la bóveda.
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
