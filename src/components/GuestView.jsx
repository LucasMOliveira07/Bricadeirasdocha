import { useState } from 'react';
import { KeyRound, Utensils, Copy, Check, QrCode, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { buildPixBrCode } from '../utils/pix';

export default function GuestView({ store }) {
  const { state, requestKeys, submitPastaGuess } = store;
  const [activeTab, setActiveTab] = useState('keys'); // 'keys' | 'pasta'

  // Estado Chaves
  const [keyName, setKeyName] = useState('');
  const [qty, setQty] = useState(5);
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [showManualPix, setShowManualPix] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  // Estado Macarrão
  const [pastaName, setPastaName] = useState('');
  const [guess, setGuess] = useState('');
  const [lastGuess, setLastGuess] = useState(null);

  const totalKeysSold = state.keyOrders
    .filter((o) => o.status === 'approved')
    .reduce((acc, o) => acc + o.qty, 0);

  const handleKeySubmit = async (e) => {
    e.preventDefault();
    const order = await requestKeys(keyName, qty);
    if (order) {
      setLastOrder(order);
    }
  };

  const totalValue = Math.max(1, Number(qty) || 1) * state.config.keyPrice;
  const pixPayload = buildPixBrCode({
    pixKey: state.config.pixKey,
    merchantName: state.config.pixReceiver || 'Yasmin e Lucas',
    merchantCity: 'BELO HORIZONTE',
    amount: totalValue,
    txid: '***',
  });

  const fallbackCopySync = (text) => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.contentEditable = 'true';
      textarea.readOnly = false;
      textarea.style.position = 'fixed';
      textarea.style.top = '0';
      textarea.style.left = '0';
      textarea.style.width = '2em';
      textarea.style.height = '2em';
      textarea.style.padding = '0';
      textarea.style.border = 'none';
      textarea.style.outline = 'none';
      textarea.style.boxShadow = 'none';
      textarea.style.background = 'transparent';
      textarea.style.color = 'transparent';
      textarea.style.fontSize = '16px';
      document.body.appendChild(textarea);
      textarea.focus({ preventScroll: true });

      const range = document.createRange();
      range.selectNodeContents(textarea);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      textarea.setSelectionRange(0, text.length);

      const ok = document.execCommand('copy');
      if (selection) {
        selection.removeAllRanges();
      }
      document.body.removeChild(textarea);
      return Boolean(ok);
    } catch {
      return false;
    }
  };

  // No Safari/WebKit do iOS, execCommand('copy') falha se chamado após um await (token de gesto expira).
  // Em contexto não-seguro (HTTP local) ou sem Clipboard API, executamos o fallback sincronamente.
  const copyText = async (text) => {
    if (!text) return false;
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
    return fallbackCopySync(text);
  };

  const handleCopyPix = async () => {
    const ok = await copyText(pixPayload || state.config.pixKey);
    if (ok) {
      setCopyFailed(false);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2200);
    } else {
      setCopyFailed(true);
      setShowManualPix(true);
    }
  };

  const handleCopyKey = async () => {
    const ok = await copyText(state.config.pixKey);
    if (ok) {
      setCopyFailed(false);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2200);
    } else {
      setCopyFailed(true);
      setShowManualPix(true);
    }
  };

  const handlePastaSubmit = async (e) => {
    e.preventDefault();
    const entry = await submitPastaGuess(pastaName, guess);
    if (entry) {
      setLastGuess(entry);
      setGuess('');
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: 620 }}>
      {/* Cabeçalho festivo */}
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        <span className="pill pill-approved" style={{ marginBottom: 8 }}>
          <Sparkles size={14} /> Brincadeiras ao Vivo
        </span>
        <h1 style={{ fontSize: '1.9rem', marginBottom: 6 }}>{state.config.eventName}</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Participe pelo celular e acompanhe a revelação na TV!
        </p>
      </div>

      {/* Seletor de Brincadeira */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          marginBottom: 18,
        }}
      >
        <button
          className={`btn ${activeTab === 'keys' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => setActiveTab('keys')}
        >
          <KeyRound size={18} /> Chave & Cadeado
        </button>
        <button
          className={`btn ${activeTab === 'pasta' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => setActiveTab('pasta')}
        >
          <Utensils size={18} /> Pote de Macarrão
        </button>
      </div>

      {activeTab === 'keys' ? (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: '1.35rem' }}>Compre suas Chaves</h2>
            <span className="pill pill-approved">R$ {state.config.keyPrice},00 / chave</span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 0 }}>
            Cada chave dá uma chance de abrir o cadeado virtual na TV! Já temos{' '}
            <strong>{totalKeysSold} chaves</strong> confirmadas (meta: {state.config.minKeysGoal}).
          </p>

          {state.submissionsClosed ? (
            <div
              style={{
                padding: 18,
                borderRadius: 14,
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
                textAlign: 'center',
                marginBottom: 16,
              }}
            >
              <strong>Participações encerradas!</strong>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Acompanhe a revelação das chaves ao vivo na TV!
              </div>
            </div>
          ) : (
            <form onSubmit={handleKeySubmit}>
            <div className="field">
              <label>Seu nome (ou apelido)</label>
              <input
                type="text"
                placeholder="Ex: Tia Márcia"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Quantas chaves você quer?</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                {[1, 3, 5, 10, 20].map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    className={`btn btn-sm ${Number(qty) === preset ? 'btn-primary' : 'btn-soft'}`}
                    onClick={() => setQty(preset)}
                  >
                    {preset} {preset === 1 ? 'chave' : 'chaves'}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={100}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                required
              />
            </div>

            {/* Bloco do Pix ("Copia e Cola First" para iOS/Android) */}
            <div
              style={{
                background: 'var(--surface-soft)',
                border: '1px dashed var(--primary)',
                borderRadius: 14,
                padding: 16,
                marginBottom: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Total a pagar via Pix (sem taxas):
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)', margin: '2px 0 4px' }}>
                  R$ {totalValue.toFixed(2).replace('.', ',')}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Chave Pix: <strong>{state.config.pixKey}</strong> ({state.config.pixReceiver})
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleCopyPix}
                >
                  {copiedPix ? <Check size={16} /> : <Copy size={16} />}
                  {copiedPix ? 'Pix Copia e Cola copiado!' : 'Copiar Pix Copia e Cola'}
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  style={{ width: '100%' }}
                  onClick={handleCopyKey}
                >
                  {copiedKey ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey ? 'Chave Pix copiada!' : 'Copiar apenas a Chave Pix'}
                </button>
              </div>

              <div
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  lineHeight: 1.45,
                  background: '#ffffffb3',
                  padding: '8px 10px',
                  borderRadius: 10,
                }}
              >
                <strong>Como pagar no celular:</strong> 1) Toque em <strong>Copiar Pix Copia e Cola</strong> → 2) Abra o
                app do seu banco → <strong>Pix → Pix Copia e Cola</strong> → 3) Pague e toque em{' '}
                <strong>Já fiz o Pix</strong> abaixo.
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setShowManualPix((v) => !v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--primary)',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  {showManualPix ? 'Ocultar código manual' : 'Ver código Pix Copia e Cola'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrCode((v) => !v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--text-muted)',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  {showQrCode ? 'Ocultar QR Code' : 'Vai pagar com outro celular? Mostrar QR Code'}
                </button>
              </div>

              {showManualPix && (
                <div>
                  {copyFailed && (
                    <div style={{ fontSize: '0.74rem', color: '#b45309', fontWeight: 600, marginBottom: 4 }}>
                      Toque no código abaixo, selecione tudo e toque em Copiar:
                    </div>
                  )}
                  <textarea
                    readOnly
                    rows={3}
                    value={pixPayload || state.config.pixKey}
                    onFocus={(e) => e.target.select()}
                    onClick={(e) => e.target.select()}
                    aria-label="Código Pix Copia e Cola"
                    style={{
                      width: '100%',
                      fontSize: '0.75rem',
                      fontFamily: 'monospace',
                      padding: 8,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: '#fff',
                      color: 'var(--text)',
                      resize: 'none',
                      wordBreak: 'break-all',
                    }}
                  />
                </div>
              )}

              {showQrCode && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    paddingTop: 6,
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: '#92400e',
                      background: '#fef3c7',
                      border: '1px solid #fcd34d',
                      borderRadius: 8,
                      padding: '6px 10px',
                      textAlign: 'center',
                      fontWeight: 600,
                    }}
                  >
                    Não use a câmera do iPhone/Android! Abra o app do seu banco → Pix → Ler QR Code.
                  </div>
                  <div style={{ background: '#fff', padding: 6, borderRadius: 10, border: '1px solid var(--border)' }}>
                    <QRCodeSVG
                      value={pixPayload || state.config.pixKey}
                      size={160}
                      level="M"
                      includeMargin={true}
                      bgColor="#ffffff"
                      fgColor="#000000"
                    />
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <QrCode size={18} /> Já fiz o Pix — Enviar Pedido de Chaves
            </button>
          </form>
          )}

          {lastOrder && (
            <div
              className="animate-pop"
              style={{
                marginTop: 16,
                padding: 14,
                borderRadius: 12,
                background: '#eefbf3',
                border: '1px solid #b7e4c7',
              }}
            >
              <strong>Pedido enviado, {lastOrder.guestName}!</strong> Assim que o organizador
              confirmar o Pix no painel, suas <strong>{lastOrder.qty} chaves</strong> aparecerão abaixo.
            </div>
          )}

          {/* Lista de chaves recentes */}
          <div style={{ marginTop: 22 }}>
            <h3 style={{ fontSize: '1rem', marginBottom: 10 }}>Chaves na disputa</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {state.keyOrders.map((ord) => (
                <div
                  key={ord.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong>{ord.guestName}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      ({ord.qty} {ord.qty === 1 ? 'chave' : 'chaves'})
                    </span>
                    {ord.status === 'approved' && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 700, marginTop: 2 }}>
                        Chaves: {ord.keys.map((k) => `#${k}`).join(', ')}
                      </div>
                    )}
                  </div>
                  <span className={`pill ${ord.status === 'approved' ? 'pill-approved' : 'pill-pending'}`}>
                    {ord.status === 'approved' ? 'Confirmada' : 'Aguardando Pix'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h2 style={{ fontSize: '1.35rem' }}>Adivinhe os Macarrões no Pote</h2>
            <span className="pill pill-approved">100% Grátis</span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 0 }}>
            Olhe bem para o pote físico aqui na festa! Participação gratuita — ganha quem{' '}
            <strong>chegar mais perto</strong> da quantidade exata (se empatar, vai para a roleta na TV!).
          </p>

          {state.submissionsClosed ? (
            <div
              style={{
                padding: 18,
                borderRadius: 14,
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
                textAlign: 'center',
                marginBottom: 16,
              }}
            >
              <strong>Palpites encerrados!</strong>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Acompanhe o ranking e a revelação ao vivo na TV!
              </div>
            </div>
          ) : (
            <form onSubmit={handlePastaSubmit}>
            <div className="field">
              <label>Seu nome</label>
              <input
                type="text"
                placeholder="Ex: Primo Gabriel"
                value={pastaName}
                onChange={(e) => setPastaName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Seu palpite (quantidade de filetes)</label>
              <input
                type="number"
                min={1}
                placeholder="Ex: 735"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <Utensils size={18} /> Registrar Meu Palpite
            </button>
          </form>
          )}

          {lastGuess && (
            <div
              className="animate-pop"
              style={{
                marginTop: 16,
                padding: 14,
                borderRadius: 12,
                background: '#eefbf3',
                border: '1px solid #b7e4c7',
              }}
            >
              Palpite de <strong>{lastGuess.guess} macarrões</strong> registrado para{' '}
              <strong>{lastGuess.guestName}</strong>! Boa sorte na revelação na TV!
            </div>
          )}

          <div style={{ marginTop: 22 }}>
            <h3 style={{ fontSize: '1rem', marginBottom: 10 }}>
              Palpites já enviados ({state.pastaGuesses.length})
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {state.pastaGuesses.map((g) => (
                <div
                  key={g.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 10,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    fontSize: '0.88rem',
                  }}
                >
                  <strong>{g.guestName}</strong>: {g.guess}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
