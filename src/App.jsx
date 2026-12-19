import { useEffect, useState } from 'react';
import { Smartphone, ShieldCheck, Tv, PartyPopper, LogOut } from 'lucide-react';
import { useGameStore } from './store/gameStore';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import GuestView from './components/GuestView';
import AdminView from './components/AdminView';
import TvView from './components/TvView';
import AdminAuthGate, { isAuthorizedEmail } from './components/AdminAuthGate';

const ROUTES = {
  convidado: 'convidado',
  admin: 'admin',
  tv: 'tv',
};

const AUTH_REDIRECT_KEY = 'cha_auth_redirect_view';

function getRouteFromHash() {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash.startsWith('access_token=') || hash.startsWith('error=')) {
    const saved = sessionStorage.getItem(AUTH_REDIRECT_KEY);
    if (saved && ROUTES[saved]) return ROUTES[saved];
  }
  return ROUTES[hash] || ROUTES.convidado;
}

export default function App() {
  const store = useGameStore();
  const [view, setView] = useState(getRouteFromHash);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [localDevUnlocked, setLocalDevUnlocked] = useState(false);

  useEffect(() => {
    const onHashChange = () => setView(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
      const savedView = sessionStorage.getItem(AUTH_REDIRECT_KEY);
      if (savedView && ROUTES[savedView] && data.session) {
        sessionStorage.removeItem(AUTH_REDIRECT_KEY);
        window.location.hash = savedView;
        setView(savedView);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const isAuthorized = isSupabaseConfigured
    ? isAuthorizedEmail(session?.user?.email)
    : localDevUnlocked;

  useEffect(() => {
    if ((view === ROUTES.admin || view === ROUTES.tv) && !isAuthorized) {
      sessionStorage.setItem(AUTH_REDIRECT_KEY, view);
    }
  }, [view, isAuthorized]);

  const navigate = (nextView) => {
    window.location.hash = nextView;
    setView(nextView);
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setLocalDevUnlocked(false);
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
          session={session}
          authLoading={authLoading}
          onBackToGuest={() => navigate(ROUTES.convidado)}
          onLocalDevUnlock={() => setLocalDevUnlocked(true)}
        />
      )}
      {view === 'admin' && isAuthorized && <AdminView store={store} />}
      {view === 'tv' && isAuthorized && <TvView store={store} />}
    </div>
  );
}
