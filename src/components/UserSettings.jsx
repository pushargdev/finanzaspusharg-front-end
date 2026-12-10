import React, { useState } from 'react';
import { Save, Monitor, Sun, Moon } from 'lucide-react';
import { updateUserProfile } from '../services/api';
import { Avatar, Field } from './ui';

const THEMES = [
  { id: 'system', label: 'Sistema', icon: Monitor },
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Oscuro', icon: Moon },
];

export default function UserSettings({ currentUser, setCurrentUser, theme }) {
  const [name, setName] = useState(currentUser?.name || '');
  const [alias, setAlias] = useState(currentUser?.alias || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [error, setError] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState(currentUser?.defaultCurrency || 'ARS');
  const [dolarBlueRate, setDolarBlueRate] = useState(currentUser?.dolarBlueRate || 1280);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavedSuccess(false);
    setError('');
    if (password && password.length < 10) return setError('La contraseña nueva necesita al menos 10 caracteres.');
    if (password && !currentPassword) return setError('Para cambiar la contraseña escribí también la actual.');
    setLoading(true);

    try {
      const updated = await updateUserProfile({
        name,
        alias,
        email,
        password: password || undefined,
        currentPassword: password ? currentPassword : undefined,
        defaultCurrency,
        dolarBlueRate: parseFloat(dolarBlueRate) || 1280
      });

      setCurrentUser({ ...currentUser, ...updated });
      setSavedSuccess(true);
      setPassword('');
      setCurrentPassword('');
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      // Never fake a success here: a password change that did not reach the server must say so.
      setError(`${err.message || 'No se pudo guardar'}. Revisá la conexión y volvé a intentar.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 sm:gap-6">
      <header className="flex items-center gap-3 sm:gap-4">
        <Avatar name={alias || name} size={48} />
        <div className="min-w-0">
          <h1 className="h-page truncate">{name}</h1>
          <p className="truncate text-sm text-mute">
            {[email, currentUser?.role || 'Miembro'].filter(Boolean).join(' · ')}
          </p>
        </div>
      </header>

      <section className="card p-4 sm:p-5" aria-labelledby="appearance-title">
        <h2 id="appearance-title" className="h-card">
          Apariencia
        </h2>
        <p className="mt-0.5 text-[13px] text-mute">Se guarda en este dispositivo.</p>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label="Tema">
          {THEMES.map(({ id, label, icon: Icon }) => (
            <label
              key={id}
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 text-[13px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus sm:flex-row sm:justify-center ${
                theme.pref === id ? 'border-accent bg-accent-bg text-accent-ink' : 'border-line3 bg-raise text-dim hover:border-line4 hover:text-ink'
              }`}
            >
              <input type="radio" className="sr-only" name="theme" value={id} checked={theme.pref === id} onChange={() => theme.setPref(id)} />
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </section>

      <form onSubmit={handleSaveProfile} className="flex flex-col gap-5 sm:gap-6">
        <section className="card p-4 sm:p-5" aria-labelledby="profile-title">
          <h2 id="profile-title" className="h-card">
            Perfil
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Nombre">
              <input className="field" name="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Alias">
              <input className="field" name="nickname" autoComplete="nickname" value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="Nico, Cristo…" />
            </Field>
            <Field label="Email" className="sm:col-span-2">
              <input
                className="field"
                type="email"
                name="email"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </div>
        </section>

        <section className="card p-4 sm:p-5" aria-labelledby="security-title">
          <h2 id="security-title" className="h-card">
            Contraseña
          </h2>
          <p className="mt-0.5 text-[13px] text-mute">Dejá la nueva vacía para no cambiarla. Al cambiarla se cierran tus otras sesiones.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Contraseña actual">
              <input
                className="field"
                type="password"
                name="current-password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </Field>
            <Field label="Contraseña nueva">
              <input
                className="field"
                type="password"
                name="new-password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 10 caracteres…"
              />
            </Field>
          </div>
        </section>

        <section className="card p-4 sm:p-5" aria-labelledby="money-title">
          <h2 id="money-title" className="h-card">
            Moneda
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Moneda por defecto">
              <select className="field" value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)}>
                <option value="ARS">Pesos (ARS)</option>
                <option value="USD">Dólares (USD)</option>
              </select>
            </Field>
            <Field label="Dólar de referencia (si no hay cotización)">
              <input
                className="field num"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                name="reference-rate"
                autoComplete="off"
                value={dolarBlueRate}
                onChange={(e) => setDolarBlueRate(e.target.value)}
              />
            </Field>
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <p aria-live="polite" className={error ? 'text-[13px] text-bad sm:mr-auto' : savedSuccess ? 'text-[13px] text-ok sm:mr-auto' : 'sr-only'}>
            {error || (savedSuccess ? 'Cambios guardados.' : '')}
          </p>
          <button type="submit" className="btn btn-p" disabled={loading}>
            <Save className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
