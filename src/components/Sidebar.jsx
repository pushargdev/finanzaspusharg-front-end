import React from 'react';
import { Home, FolderKanban, SquareCheckBig, CreditCard, Users, LockKeyhole, SlidersHorizontal, LogOut, RefreshCw } from 'lucide-react';
import { Avatar } from './ui';

export const NAV = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'projects', label: 'Proyectos', icon: FolderKanban },
  { id: 'tasks', label: 'Tareas', icon: SquareCheckBig },
  { id: 'payments', label: 'Pagos', icon: CreditCard },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'vault', label: 'Bóveda', icon: LockKeyhole },
];

const navClass = (active) =>
  `flex items-center gap-2.5 h-10 px-3 rounded-lg text-sm font-medium transition-colors ${
    active ? 'bg-accent-bg text-white [&>svg]:text-[#A99DFF]' : 'text-[#A3A9BA] hover:bg-raise hover:text-ink'
  }`;

function Logo() {
  return (
    <div className="flex items-center gap-2.5 px-2 py-1.5">
      <img src="./logo.png" alt="" width="54" height="30" className="h-[30px] w-[54px] object-contain" />
      <div className="min-w-0">
        <div className="text-sm font-semibold leading-tight">pushArg</div>
        <div className="text-xs text-mute">Finanzas &amp; equipo</div>
      </div>
    </div>
  );
}

function Status({ live, onSync }) {
  return (
    <button type="button" onClick={onSync} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-mute hover:bg-raise hover:text-ink">
      <span className={`h-2 w-2 rounded-full ${live ? 'bg-ok' : 'bg-warn'}`} aria-hidden="true" />
      <span className="flex-1 text-left">{live ? 'Conectado al servidor' : 'Sin conexión · reintentar'}</span>
      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

export default function Sidebar({ tab, setTab, counts, projects, onOpenProject, currentUser, onLogout, dolar, live, onSync }) {
  const name = currentUser?.alias || currentUser?.name || 'Equipo';
  const active = projects.filter((p) => p.status !== 'Completado').slice(0, 5);
  return (
    <aside className="hidden lg:flex sticky top-0 h-screen w-[248px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-[#1C2029] bg-side px-3 py-4">
      <Logo />

      <nav aria-label="Principal" className="flex flex-col gap-0.5">
        {NAV.map(({ id, label, icon: Icon }) => (
          <a key={id} href={`#${id}`} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={navClass(tab === id)}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            {label}
            {counts[id] ? (
              <span className="ml-auto rounded-full bg-[#2A2550] px-1.5 text-[11px] font-semibold text-[#C9C1FF]">{counts[id]}</span>
            ) : null}
          </a>
        ))}
      </nav>

      {active.length > 0 && (
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-mute">Proyectos activos</p>
          <div className="flex flex-col gap-0.5">
            {active.map((p) => (
              <a
                key={p.id}
                href="#projects"
                onClick={() => onOpenProject(p.id)}
                className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-[#A3A9BA] hover:bg-raise hover:text-ink"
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
        <div className="rounded-[10px] border border-[#22262F] bg-panel p-3">
          <div className="flex items-baseline justify-between text-xs text-mute">
            <span>Dólar blue</span>
            {dolar?.fecha && (
              <span>{new Date(dolar.fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>
            )}
          </div>
          <div className="num mt-1 text-lg">$&nbsp;{Math.round(dolar?.promedio || 0).toLocaleString('es-AR')}</div>
        </div>
        <div className="flex items-center gap-2.5 px-1">
          <Avatar name={name} size={32} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{name}</div>
            <div className="truncate text-xs text-mute">{currentUser?.role || 'Miembro'}</div>
          </div>
          <a href="#settings" onClick={() => setTab('settings')} className="btn btn-ghost btn-icon" aria-label="Configuración">
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
          <button type="button" onClick={onLogout} className="btn btn-ghost btn-icon" aria-label="Cerrar sesión">
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

// Phones and tablets: logo bar on top, tab bar at the bottom (respects the iPhone home indicator).
export function MobileBars({ tab, setTab, currentUser, live, onSync }) {
  const name = currentUser?.alias || currentUser?.name || 'Equipo';
  return (
    <>
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/95 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <img src="./logo.png" alt="pushArg" width="50" height="28" className="h-7 w-[50px] object-contain" />
        <div className="flex items-center gap-1">
          <button type="button" onClick={onSync} className="btn btn-ghost btn-icon" aria-label={live ? 'Conectado. Sincronizar' : 'Sin conexión. Reintentar'}>
            <span className={`h-2.5 w-2.5 rounded-full ${live ? 'bg-ok' : 'bg-warn'}`} aria-hidden="true" />
          </button>
          <a href="#settings" onClick={() => setTab('settings')} aria-label="Configuración" className="grid h-10 w-10 place-items-center">
            <Avatar name={name} size={30} />
          </a>
        </div>
      </header>
      <nav
        aria-label="Principal"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-side/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        {NAV.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`flex h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium ${tab === id ? 'text-accent-ink' : 'text-mute'}`}
          >
            <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
