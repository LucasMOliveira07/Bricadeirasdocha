import { useState } from 'react';
import { ShieldCheck, Lock, ArrowLeft, AlertCircle } from 'lucide-react';

export const ALLOWED_ADMIN_EMAIL = 'lucashmo@gmail.com';
export const ADMIN_AUTH_STORAGE_KEY = 'cha_admin_authorized_email';

// Hash FNV-1a simples para não deixar a senha em texto puro no código
const EXPECTED_PASS_HASH = '1871918424';

function hashPassword(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return String(hash >>> 0);
}

export function isAuthorizedEmail(email) {
  return String(email || '').trim().toLowerCase() === ALLOWED_ADMIN_EMAIL;
}

export default function AdminAuthGate({ onUnlock, onBackToGuest }) {
  const [email, setEmail] = useState(ALLOWED_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const normalized = email.trim().toLowerCase();
    if (!isAuthorizedEmail(normalized) || hashPassword(password) !== EXPECTED_PASS_HASH) {
      setErrorMsg('E-mail ou senha inválidos.');
      return;
    }

    localStorage.setItem(ADMIN_AUTH_STORAGE_KEY, normalized);
    onUnlock(normalized);
  };

  return (
    <div className="page-container" style={{ maxWidth: 460 }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <ShieldCheck size={26} color="var(--primary)" />
          <h2 style={{ fontSize: '1.3rem' }}>Acesso Restrito — Organizador</h2>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', marginTop: 0 }}>
          Entre com o e-mail e a senha do organizador para acessar o Painel Admin e a Tela da TV.
        </p>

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

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="admin-email">E-mail</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={ALLOWED_ADMIN_EMAIL}
              autoComplete="email"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Senha</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            <Lock size={18} /> Entrar
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button type="button" className="btn btn-soft btn-sm" onClick={onBackToGuest}>
            <ArrowLeft size={15} /> Voltar para tela do Convidado
          </button>
        </div>
      </div>
    </div>
  );
}
