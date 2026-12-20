import { useEffect, useState } from 'react';
import { Smartphone, ShieldCheck, Tv, PartyPopper, LogOut } from 'lucide-react';
import { useGameStore } from './store/gameStore';
import GuestView from './components/GuestView';
import AdminView from './components/AdminView';
import TvView from './components/TvView';
import AdminAuthGate, {
  ADMIN_AUTH_STORAGE_KEY,
  isAuthorizedEmail,
} from './components/AdminAuthGate';

const ROUTES = {
  convidado: 'convidado',
  admin: 'admin',
  tv: 'tv',
};

function getRouteFromHash() {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  return ROUTES[hash] || ROUTES.convidado;
}

export default function App() {
  const store = useGameStore();
  const [view, setView] = useState(getRouteFromHash);
  const [authorizedEmail, setAuthorizedEmail] = useState(() =>
    localStorage.getItem(ADMIN_AUTH_STORAGE_KEY)
  );

  useEffect(() => {
    const onHashChange = () => setView(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const isAuthorized = isAuthorizedEmail(authorizedEmail);

  const navigate = (nextView) => {
    window.location.hash = nextView;
    setView(nextView);
  };

  const handleSignOut = () => {
    localStorage.removeItem(ADMIN_AUTH_STORAGE_KEY);
    setAuthorizedEmail(null);
    navigate(ROUTES.convidado);
  };

  return (
    <div>
      <nav className="proto-nav">
        <div className="proto-nav-inner">
          <div className="brand">
            <PartyPopper size={20} color="var(--primary)" />
            <span>Chá de Panela</span>
            {isAuthorized && (
              <span className="brand-badge">
                {store.connectionStatus === 'supabase'
                  ? 'Supabase Ao Vivo'
                  : store.connectionStatus === 'needs_schema'
                  ? 'Aguardando SQL no Supabase'
                  : store.connectionStatus === 'connecting'
                  ? 'Conectando...'
                  : 'Modo Local'}
              </span>
            )}
          </div>

          {isAuthorized && (
            <div className="nav-tabs">
              <button
                className={`nav-tab ${view === 'convidado' ? 'active' : ''}`}
                onClick={() => navigate('convidado')}
              >
                <Smartphone size={16} /> Convidado
              </button>
              <button
                className={`nav-tab ${view === 'admin' ? 'active' : ''}`}
                onClick={() => navigate('admin')}
              >
                <ShieldCheck size={16} /> Painel Admin
              </button>
              <button
                className={`nav-tab ${view === 'tv' ? 'active' : ''}`}
                onClick={() => navigate('tv')}
              >
                <Tv size={16} /> Tela da TV
              </button>
              <button
                className="nav-tab"
                onClick={handleSignOut}
                title="Sair do modo organizador"
              >
                <LogOut size={16} /> Sair
              </button>
            </div>
          )}
        </div>
      </nav>

      {view === 'convidado' && <GuestView store={store} />}
      {(view === 'admin' || view === 'tv') && !isAuthorized && (
        <AdminAuthGate
          onUnlock={(email) => setAuthorizedEmail(email)}
          onBackToGuest={() => navigate(ROUTES.convidado)}
        />
      )}
      {view === 'admin' && isAuthorized && <AdminView store={store} />}
      {view === 'tv' && isAuthorized && <TvView store={store} />}
    </div>
  );
}
