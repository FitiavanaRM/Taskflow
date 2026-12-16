import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client.js';
import { BrandMark } from './LoginPage.jsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'La demande n’a pas pu être envoyée.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthMessageLayout title="Mot de passe oublié" subtitle="Entrez votre adresse e-mail pour recevoir les instructions.">
      {error && <div className="notice notice--error" role="alert">{error}</div>}
      {message ? <div className="notice notice--info" role="status">{message}</div> : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">Adresse e-mail</label>
          <input id="forgot-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Envoi…' : 'Envoyer les instructions'}</button>
        </form>
      )}
      <p className="auth-switch"><Link to="/login">Retour à la connexion</Link></p>
    </AuthMessageLayout>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      navigate('/login', { replace: true, state: { message: 'Mot de passe modifié. Connectez-vous.' } });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Le lien est invalide ou expiré.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthMessageLayout title="Choisir un nouveau mot de passe" subtitle="Le mot de passe doit contenir au moins 8 caractères.">
      {error && <div className="notice notice--error" role="alert">{error}</div>}
      {!token ? <div className="notice notice--error" role="alert">Le lien ne contient pas de jeton de réinitialisation.</div> : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="reset-password">Nouveau mot de passe</label>
          <input id="reset-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} />
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Modification…' : 'Modifier le mot de passe'}</button>
        </form>
      )}
      <p className="auth-switch"><Link to="/login">Retour à la connexion</Link></p>
    </AuthMessageLayout>
  );
}

function AuthMessageLayout({ title, subtitle, children }) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-message-title">
        <BrandMark />
        <h1 id="auth-message-title">{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </section>
    </main>
  );
}
