import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Dialog, Chip } from './ui';
import { CURRENT_VERSION, unseenReleases } from '../changelog';

const SEEN_KEY = 'pusharg_seen_version';
const CHECK_MS = 5 * 60 * 1000;
const TYPE = { nuevo: ['info', 'Nuevo'], mejora: ['ok', 'Mejora'], arreglo: ['warn', 'Arreglo'] };

export default function UpdateManager() {
  const [pending, setPending] = useState(false);
  const [releases, setReleases] = useState(() => unseenReleases(localStorage.getItem(SEEN_KEY)));

  // Poll version.json (written by every build). A different buildId means a new deploy is live.
  useEffect(() => {
    if (import.meta.env.DEV) return;
    const check = () =>
      fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((v) => v && v.buildId !== __BUILD_ID__ && setPending(true))
        .catch(() => {}); // offline or file:// build: keep running the current version
    const onVisible = () => document.visibilityState === 'visible' && check();
    const id = setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', check);
    };
  }, []);

  // Apply the update on its own the moment the app is in the background, so nobody loses what they are typing.
  useEffect(() => {
    if (!pending) return;
    if (document.visibilityState === 'hidden') return window.location.reload();
    const onHide = () => document.visibilityState === 'hidden' && window.location.reload();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [pending]);

  const closeNotes = () => {
    localStorage.setItem(SEEN_KEY, CURRENT_VERSION);
    setReleases([]);
  };

  return (
    <>
      {pending && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-sm shadow-lg lg:bottom-6"
        >
          <span>Hay una versión nueva. Se aplica sola al minimizar la app.</span>
          <button type="button" className="btn btn-p h-8" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Actualizar ahora
          </button>
        </div>
      )}

      <Dialog open={releases.length > 0} onClose={closeNotes} title="Novedades de la app" wide>
        <div className="flex flex-col gap-6">
          {releases.map((r) => (
            <section key={r.version}>
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="text-[15px] font-semibold">{r.title}</h3>
                <span className="text-xs text-mute">
                  Versión {r.version} · {new Date(`${r.date}T12:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <ul className="flex flex-col gap-2.5">
                {r.changes.map((c, i) => {
                  const [tone, label] = TYPE[c.type] || TYPE.mejora;
                  return (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <Chip tone={tone} className="mt-0.5 shrink-0">{label}</Chip>
                      <span>
                        {c.area && <strong className="font-medium">{c.area}: </strong>}
                        {c.text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <div className="flex justify-end">
            <button type="button" className="btn btn-p" onClick={closeNotes}>
              Entendido
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
