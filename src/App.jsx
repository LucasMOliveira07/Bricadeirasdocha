import { useEffect, useState } from 'react';
import { Smartphone, ShieldCheck, Tv, PartyPopper } from 'lucide-react';
import { useGameStore } from './store/gameStore';
import GuestView from './components/GuestView';
import AdminView from './components/AdminView';
import TvView from './components/TvView';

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

  useEffect(() => {
    const onHashChange = () => setView(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextView) => {
    window.location.hash = nextView;
    setView(nextView);
  };

  return (
    <div>
      {/* Barra do Protótipo para alternar entre as 3 telas */}
      <nav className="proto-nav">
        <div className="proto-nav-inner">
          <div className="brand">
            <PartyPopper size={20} color="var(--primary)" />
            <span>Chá de Panela</span>
            <span className="brand-badge">
              {store.connectionStatus === 'supabase'
                ? 'Supabase Ao Vivo'
                : store.connectionStatus === 'needs_schema'
                ? 'Aguardando SQL no Supabase'
                : store.connectionStatus === 'connecting'
                ? 'Conectando...'
                : 'Modo Local'}
            </span>
          </div>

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
          </div>
        </div>
      </nav>

      {view === 'convidado' && <GuestView store={store} />}
      {view === 'admin' && <AdminView store={store} />}
      {view === 'tv' && <TvView store={store} />}
    </div>
  );
}
