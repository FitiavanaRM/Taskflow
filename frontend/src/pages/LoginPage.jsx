import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(form);
      setIsLeaving(true);
      window.setTimeout(() => navigate('/', { replace: true }), 150);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Connexion impossible. Vérifiez vos informations.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className={`auth-card auth-card--login${isLeaving ? ' auth-card--leaving' : ''}`} aria-labelledby="login-title">
        <BrandMark />
        <p className="auth-eyebrow">BON RETOUR</p>
        <h1 id="login-title">Connectez-vous à TaskFlow</h1>
        <p className="auth-subtitle">Retrouvez vos projets et reprenez là où vous en étiez.</p>
        {location.state?.message && <div className="notice notice--info" role="status">{location.state.message}</div>}
        {error && <div className="notice notice--error" role="alert">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Adresse e-mail</label>
          <input id="login-email" autoComplete="email" type="email" required value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <div className="auth-label-row">
            <label htmlFor="login-password">Mot de passe</label>
            <Link to="/forgot-password">Mot de passe oublié ?</Link>
          </div>
          <div className="password-field">
            <input id="login-password" autoComplete="current-password" type={showPassword ? 'text' : 'password'} required value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={showPassword}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.7" />{showPassword && <path d="m4 4 16 16" />}</svg>
            </button>
          </div>
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting && <span className="button-spinner" aria-hidden="true" />}
            {isSubmitting ? 'Connexion en cours…' : 'Se connecter'}
          </button>
        </form>

        <p className="auth-switch">Vous n’avez pas de compte ? <Link to="/register">Créer un compte</Link></p>
      </section>
    </main>
  );
}

export function BrandMark() {
  return (
    <Link className="brand auth-brand" to="/" aria-label="TaskFlow, accueil">
      <span className="brand__mark"><span /><span /><span /></span>
      <span>taskflow</span>
    </Link>
  );
}
