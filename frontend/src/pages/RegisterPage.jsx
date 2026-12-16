import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { BrandMark } from './LoginPage.jsx';

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Création du compte impossible.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card auth-card--wide" aria-labelledby="register-title">
        <BrandMark />
        <p className="auth-eyebrow">COMMENCEZ À ORGANISER</p>
        <h1 id="register-title">Créer votre compte</h1>
        <p className="auth-subtitle">Un espace simple pour suivre le travail de votre équipe.</p>
        {error && <div className="notice notice--error" role="alert">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field-grid">
            <div><label htmlFor="register-first-name">Prénom</label><input id="register-first-name" autoComplete="given-name" required maxLength={80} value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></div>
            <div><label htmlFor="register-last-name">Nom</label><input id="register-last-name" autoComplete="family-name" required maxLength={80} value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></div>
          </div>
          <label htmlFor="register-phone">Téléphone <span>(facultatif)</span></label>
          <input id="register-phone" autoComplete="tel" type="tel" maxLength={30} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          <label htmlFor="register-email">Adresse e-mail</label>
          <input id="register-email" autoComplete="email" type="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <label htmlFor="register-password">Mot de passe</label>
          <input id="register-password" autoComplete="new-password" type="password" required minLength={8} maxLength={72} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <small className="auth-hint">8 caractères minimum.</small>
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Création…' : 'Créer mon compte'}
          </button>
        </form>

        <p className="auth-switch">Vous avez déjà un compte ? <Link to="/login">Se connecter</Link></p>
      </section>
    </main>
  );
}
