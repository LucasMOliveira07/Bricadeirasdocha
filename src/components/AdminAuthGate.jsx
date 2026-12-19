import { useState } from 'react';
import { ShieldCheck, Mail, LogIn, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

export const ALLOWED_ADMIN_EMAIL = 'lucashmo@gmail.com';

export function isAuthorizedEmail(email) {
  return String(email || '').trim().toLowerCase() === ALLOWED_ADMIN_EMAIL;
}

export default function AdminAuthGate({
  session,
  authLoading,
  onBackToGuest,
  onLocalDevUnlock,
}) {
  const [email, setEmail] = useState(ALLOWED_ADMIN_EMAIL);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const loggedEmail = session?.user?.email;
  const wrongAccount = Boolean(loggedEmail && !isAuthorizedEmail(loggedEmail));

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setErrorMsg('');
    setInfoMsg('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/${window.location.hash || '#admin'}`,
      },
    });
    if (error) {
      setErrorMsg(error.message || 'Não foi possível iniciar o login com Google.');
    }
  };

  const handleMagicLink = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg('');
    setInfoMsg('');

    const normalized = email.trim().toLowerCase();
    if (!isAuthorizedEmail(normalized)) {
      setErrorMsg(`Acesso restrito apenas ao e-mail ${ALLOWED_ADMIN_EMAIL}.`);
      return;
    }

    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalized,
      options: {
        emailRedirectTo: `${window.location.origin}/${window.location.hash || '#admin'}`,
      },
    });
    setSending(false);

    if (error) {
      setErrorMsg(error.message || 'Erro ao enviar o link de acesso.');
    } else {
      setInfoMsg(`Link de acesso enviado para ${normalized}. Confira sua caixa de entrada!`);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setErrorMsg('');
    setInfoMsg('');
  };

  if (authLoading) {
    return (
      <div className="page-container" style={{ maxWidth: 460 }}>
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <ShieldCheck size={34} color="var(--primary)" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Verificando acesso...</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Aguarde um instante enquanto validamos sua sessão.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: 480 }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <ShieldCheck size={26} color="var(--primary)" />
          <h2 style={{ fontSize: '1.3rem' }}>Acesso Restrito — Organizador</h2>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', marginTop: 0 }}>
          O Painel Admin e a Tela da TV são liberados apenas para{' '}
          <strong>{ALLOWED_ADMIN_EMAIL}</strong>.
        </p>

        {wrongAccount && (
          <div
            style={{
              background: '#fdecec',
              border: '1px solid #f5bcbc',
              color: '#8e1f1f',
              padding: 12,
              borderRadius: 12,
              fontSize: '0.9rem',
              marginBottom: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={18} />
              <span>
                Você está conectado como <strong>{loggedEmail}</strong>, que não tem permissão.
              </span>
            </div>
            <button type="button" className="btn btn-soft btn-sm" onClick={handleSignOut}>
              Sair desta conta
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              background: '#fdecec',
              border: '1px solid #f5bcbc',
              color: '#8e1f1f',
              padding: 12,
              borderRadius: 12,
              fontSize: '0.9rem',
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div
            style={{
              background: '#e9f7ec',
              border: '1px solid #b7e1c0',
              color: '#1b5e20',
              padding: 12,
              borderRadius: 12,
              fontSize: '0.9rem',
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <CheckCircle2 size={18} />
            <span>{infoMsg}</span>
          </div>
        )}

        {isSupabaseConfigured ? (
          <>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginBottom: 14 }}
              onClick={handleGoogleLogin}
            >
              <LogIn size={18} /> Entrar com Google ({ALLOWED_ADMIN_EMAIL})
            </button>

            <div
              style={{
                textAlign: 'center',
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
                marginBottom: 14,
              }}
            >
              ou receba um link mágico no seu e-mail
            </div>

            <form onSubmit={handleMagicLink}>
              <div className="field">
                <label htmlFor="admin-email">E-mail autorizado</label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={ALLOWED_ADMIN_EMAIL}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-soft"
                style={{ width: '100%' }}
                disabled={sending}
              >
                <Mail size={18} /> {sending ? 'Enviando...' : 'Enviar Link de Acesso'}
              </button>
            </form>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
              Supabase não configurado neste ambiente local. Você pode liberar o acesso de teste
              localmente:
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={onLocalDevUnlock}
            >
              <ShieldCheck size={18} /> Desbloquear Modo Local ({ALLOWED_ADMIN_EMAIL})
            </button>
          </div>
        )}

        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button type="button" className="btn btn-soft btn-sm" onClick={onBackToGuest}>
            <ArrowLeft size={15} /> Voltar para tela do Convidado
          </button>
        </div>
      </div>
    </div>
  );
}
