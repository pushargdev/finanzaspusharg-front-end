import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../services/api';

// Closed team app: accounts are created by an admin on the server, there is no self-signup.
export default function LoginScreen({ onLoginSuccess, notice = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      onLoginSuccess(await loginUser(email.trim().toLowerCase(), password));
    } catch (err) {
      setPassword('');
      setError(
        err.message === 'Failed to fetch'
          ? 'No hay conexión con el servidor. Puede estar despertando: esperá unos segundos y volvé a intentar.'
          : err.message || 'No se pudo iniciar sesión. Revisá el email y la contraseña.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10 text-ink">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="./logo.png" alt="pushArg" width="108" height="60" className="h-[60px] w-[108px] object-contain" />
          <div>
            <h1 className="text-xl font-semibold">Iniciar sesión</h1>
            <p className="mt-1 text-sm text-mute">Acceso solo para el equipo pushArg.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-5">
          {notice && !error && <p className="rounded-lg bg-warn-bg px-3 py-2 text-[13px] text-warn">{notice}</p>}

          <label className="block">
            <span className="label">Email</span>
            <input
              className="field"
              type="email"
              name="email"
              autoComplete="username"
              inputMode="email"
              spellCheck={false}
              autoCapitalize="none"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@pusharg.com…"
            />
          </label>

          <label className="block">
            <span className="label">Contraseña</span>
            <span className="flex gap-1.5">
              <input
                className="field min-w-0 flex-1"
                type={show ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="btn btn-icon shrink-0" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow(!show)}>
                {show ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </span>
          </label>

          <p aria-live="polite" className={error ? 'text-[13px] text-bad' : 'sr-only'}>
            {error}
          </p>

          <button type="submit" className="btn btn-p" disabled={loading}>
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="text-center text-xs leading-relaxed text-mute">
          ¿No tenés cuenta o te olvidaste la contraseña? Pedíselo a un admin del equipo.
        </p>
      </div>
    </main>
  );
}
