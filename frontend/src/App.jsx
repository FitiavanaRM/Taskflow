import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/useAuth.js';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/PasswordPages.jsx';

function LoadingScreen() {
  return <main className="auth-loading"><span className="spinner" /> Chargement de votre session…</main>;
}

function ProtectedPage({ children }) {
  const { isAuthenticated, isInitializing } = useAuth();
  if (isInitializing) return <LoadingScreen />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function PublicPage({ children }) {
  const { isAuthenticated, isInitializing } = useAuth();
  if (isInitializing) return <LoadingScreen />;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicPage><LoginPage /></PublicPage>} />
      <Route path="/register" element={<PublicPage><RegisterPage /></PublicPage>} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/" element={<ProtectedPage><DashboardPage /></ProtectedPage>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
