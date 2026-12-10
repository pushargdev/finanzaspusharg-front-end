import React from 'react';
import { Home, FolderKanban, SquareCheckBig, CreditCard, Users, LockKeyhole, SlidersHorizontal, LogOut, RefreshCw, Sun, Moon } from 'lucide-react';
import { Avatar } from './ui';

export const NAV = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'projects', label: 'Proyectos', icon: FolderKanban },
  { id: 'tasks', label: 'Tareas', icon: SquareCheckBig },
  { id: 'payments', label: 'Pagos', icon: CreditCard },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'vault', label: 'Bóveda', icon: LockKeyhole },
];

// Tablets (md) get an icon rail; labels and extras appear from lg.
const navClass = (active) =>
  `relative flex h-11 items-center justify-center gap-2.5 rounded-lg text-sm font-medium transition-colors lg:h-10 lg:justify-start lg:px-3 ${
    active ? 'bg-accent-bg text-ink [&>svg]:text-accent-ink' : 'text-dim hover:bg-raise hover:text-ink'
  }`;

function ThemeButton({ theme, className = '' }) {
  const dark = theme.theme === 'dark';
  return (
    <button
      type="button"
      onClick={theme.toggle}
      className={`btn btn-ghost btn-icon ${className}`}
      aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={dark ? 'Modo claro' : 'Modo oscuro'}
    >
      {dark ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
    </button>
  );
}

function Status({ live, onSync }) {
  return (
    <button
      type="button"
      onClick={onSync}
      title={live ? 'Conectado al servidor' : 'Sin conexión · reintentar'}
      aria-label={live ? 'Conectado al servidor. Sincronizar' : 'Sin conexión. Reintentar'}
      className="flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs text-mute hover:bg-raise hover:text-ink lg:justify-start lg:px-3"
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${live ? 'bg-ok' : 'bg-warn'}`} aria-hidden="true" />
      <span className="hidden flex-1 text-left lg:inline">{live ? 'Conectado al servidor' : 'Sin conexión · reintentar'}</span>
      <RefreshCw className="hidden h-3.5 w-3.5 lg:block" aria-hidden="true" />
    </button>
  );
}

export default function Sidebar({ tab, setTab, counts, projects, onOpenProject, currentUser, onLogout, dolar, live, onSync, theme }) {
  const name = currentUser?.alias || currentUser?.name || 'Equipo';
  const active = projects.filter((p) => p.status !== 'Completado').slice(0, 5);
  return (
    <aside className="sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-line bg-side px-3 py-4 md:flex lg:w-[248px]">
      <div className="flex items-center justify-center gap-2.5 py-1.5 lg:justify-start lg:px-2">
        <img src="./logo.png" alt="pushArg" width="54" height="30" className="h-[30px] w-[46px] object-contain lg:w-[54px]" />
        <div className="hidden min-w-0 lg:block">
          <div className="text-sm font-semibold leading-tight">pushArg</div>
          <div className="text-xs text-mute">Finanzas &amp; equipo</div>
        </div>
      </div>

      <nav aria-label="Principal" className="flex flex-col gap-1 lg:gap-0.5">
        {NAV.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            aria-label={counts[id] ? `${label} (${counts[id]})` : label}
            title={label}
            className={navClass(tab === id)}
          >
            <Icon className="h-5 w-5 shrink-0 lg:h-[18px] lg:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden lg:inline">{label}</span>
            {counts[id] ? (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent lg:static lg:ml-auto lg:h-auto lg:w-auto lg:rounded-full lg:bg-accent-bg lg:px-1.5 lg:text-[11px] lg:font-semibold lg:text-accent-ink">
                <span className="hidden lg:inline">{counts[id]}</span>
              </span>
            ) : null}
          </a>
        ))}
      </nav>

      {active.length > 0 && (
        <div className="hidden lg:block">
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-mute">Proyectos activos</p>
          <div className="flex flex-col gap-0.5">
            {active.map((p) => (
              <a
                key={p.id}
                href="#projects"
                onClick={() => onOpenProject(p.id)}
                className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-dim hover:bg-raise hover:text-ink"
              >
                <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden="true" />
                <span className="truncate">{p.name}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-col gap-3">
        <Status live={live} onSync={onSync} />
        <div className="hidden rounded-[10px] border border-line bg-panel p-3 lg:block">
          <div className="flex items-baseline justify-between text-xs text-mute">
            <span>Dólar blue</span>
            {dolar?.fecha && <span>{new Date(dolar.fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>}
          </div>
          <div className="num mt-1 text-lg">$&nbsp;{Math.round(dolar?.promedio || 0).toLocaleString('es-AR')}</div>
        </div>
        <div className="flex flex-col items-center gap-1 lg:flex-row lg:gap-1 lg:px-1">
          <a href="#settings" onClick={() => setTab('settings')} className="flex min-w-0 items-center gap-2.5 rounded-lg lg:flex-1" aria-label="Mi perfil y configuración" title={name}>
            <Avatar name={name} size={32} />
            <span className="hidden min-w-0 lg:block">
              <span className="block truncate text-sm font-medium">{name}</span>
              <span className="block truncate text-xs text-mute">{currentUser?.role || 'Miembro'}</span>
            </span>
          </a>
          <ThemeButton theme={theme} />
          <a href="#settings" onClick={() => setTab('settings')} className="btn btn-ghost btn-icon hidden lg:inline-flex" aria-label="Configuración" title="Configuración">
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
          <button type="button" onClick={onLogout} className="btn btn-ghost btn-icon" aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

// Phones: logo bar on top, tab bar at the bottom (respects the iPhone notch and home indicator).
export function MobileBars({ tab, setTab, currentUser, live, onSync, theme }) {
  const name = currentUser?.alias || currentUser?.name || 'Equipo';
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/90 pb-1.5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pt-[max(0.375rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
        <img src="./logo.png" alt="pushArg" width="50" height="28" className="h-7 w-[50px] object-contain" />
        <div className="flex items-center">
          <button type="button" onClick={onSync} className="btn btn-ghost btn-icon" aria-label={live ? 'Conectado. Sincronizar' : 'Sin conexión. Reintentar'}>
            <span className={`h-2.5 w-2.5 rounded-full ${live ? 'bg-ok' : 'bg-warn'}`} aria-hidden="true" />
          </button>
          <ThemeButton theme={theme} />
          <a href="#settings" onClick={() => setTab('settings')} aria-label="Mi perfil y configuración" className="grid h-11 w-11 place-items-center">
            <Avatar name={name} size={30} />
          </a>
        </div>
      </header>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-side/95 px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`flex h-[58px] min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium min-[380px]:text-[11px] ${tab === id ? 'text-accent-ink' : 'text-mute'}`}
          >
            <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${tab === id ? 'bg-accent-bg' : ''}`}>
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="max-w-full truncate px-0.5">{label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
