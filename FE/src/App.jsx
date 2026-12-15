import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import Dashboard from './Dashboard.jsx';
import Inventory from './Inventory.jsx';
import WorkspaceLayout from './components/WorkspaceLayout.jsx';
import ColorExtractor from './pages/ColorExtractor.jsx';
import Landing from './pages/Landing.jsx';
import LegacyStorageRunner from './pages/LegacyStorageRunner.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Reports from './pages/Reports.jsx';
import Sales from './pages/Sales.jsx';
import Settings from './pages/Settings.jsx';
import Shipments from './pages/Shipments.jsx';
import Suppliers from './pages/Suppliers.jsx';
import { clearSession, getSessionToken, readSession, saveSession, sessionExpiredEvent } from './services/session.js';

const landingTitle = 'StockWise — Inventory Reorder Intelligence';
const publicTitles = {
  '/': landingTitle,
  '/landing-page': landingTitle,
  '/login': 'Clock In — StockWise Access Terminal',
  '/register': 'Request Access — StockWise',
  '/signup': 'Request Access — StockWise',
  '/color-extractor': 'Color Extractor — StockWise',
  '/reorder-tool/tests/test-runner': 'StockWise — storage.js Test Runner',
};

function RouteEffects() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
    document.title = Object.hasOwn(publicTitles, path) ? publicTitles[path] : 'Dashboard — StockWise';
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return null;
}

function DashboardRoute() {
  const dashboard = useOutletContext();
  const { hash } = useLocation();
  const [query] = useSearchParams();
  const section = query.get('section');
  if (section === 'shipments' || section === 'settings') {
    const search = new URLSearchParams(query);
    search.delete('section');
    return <Navigate replace to={{ pathname: '/' + section, search: search.toString(), hash }} />;
  }
  return <Dashboard {...dashboard} />;
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const navigate = useNavigate();

  useEffect(() => {
    function onSessionExpired() {
      if (getSessionToken()) return;
      setSession(null);
      navigate('/login', { replace: true });
    }
    function onStorageChange(event) {
      if (event.key !== 'token' && event.key !== null) return;
      const nextSession = readSession();
      setSession(current => current?.token === nextSession?.token ? current : nextSession);
    }
    window.addEventListener(sessionExpiredEvent, onSessionExpired);
    window.addEventListener('storage', onStorageChange);
    return () => {
      window.removeEventListener(sessionExpiredEvent, onSessionExpired);
      window.removeEventListener('storage', onStorageChange);
    };
  }, [navigate]);

  function signIn(nextSession, options) {
    saveSession(nextSession, options);
    setSession(nextSession);
  }

  function signOut() {
    clearSession();
    setSession(null);
    navigate('/login', { replace: true });
  }

  return (
    <>
      <RouteEffects />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/landing-page" element={<Landing />} />
        <Route path="/login" element={<Login onAuthenticate={signIn} />} />
        <Route path="/register" element={<Register onAuthenticate={signIn} />} />
        <Route path="/signup" element={<Register onAuthenticate={signIn} />} />
        <Route path="/color-extractor" element={<ColorExtractor />} />
        <Route path="/color_extractor" element={<Navigate to="/color-extractor" replace />} />
        <Route path="/color_extractor.html" element={<Navigate to="/color-extractor" replace />} />
        <Route path="/reorder-tool/tests/test-runner" element={<LegacyStorageRunner />} />
        <Route path="/reorder-tool/tests/test-runner.html" element={<Navigate to="/reorder-tool/tests/test-runner" replace />} />
        <Route element={session
          ? <WorkspaceLayout key={session.token} session={session} onLogout={signOut} />
          : <Navigate to="/login" replace />
        }>
          <Route path="/dashboard" element={<DashboardRoute />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/shipments" element={<Shipments />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
