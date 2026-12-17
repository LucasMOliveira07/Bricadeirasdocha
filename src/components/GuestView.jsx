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

  const totalValue = (Number(qty) || 1) * state.config.keyPrice;
  const pixPayload = buildPixBrCode({
    pixKey: state.config.pixKey,
    merchantName: state.config.pixReceiver || 'Yasmin e Lucas',
    merchantCity: 'BELO HORIZONTE',
    amount: totalValue,
    txid: `CHAVE${Number(qty) || 1}`,
  });

  const handleCopyPix = () => {
    navigator.clipboard?.writeText(pixPayload || state.config.pixKey);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2000);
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

            {/* Bloco do Pix */}
            <div
              style={{
                background: 'var(--surface-soft)',
                border: '1px dashed var(--primary)',
                borderRadius: 14,
                padding: 16,
                marginBottom: 16,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <div style={{ background: '#fff', padding: 8, borderRadius: 10 }}>
                <QRCodeSVG
                  value={pixPayload || state.config.pixKey}
                  size={112}
                />
              </div>
              <div style={{ flex: 1, minWidth: 190 }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Total a pagar via Pix (sem taxas):
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)', margin: '2px 0 6px' }}>
                  R$ {totalValue.toFixed(2).replace('.', ',')}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Chave Pix: <strong>{state.config.pixKey}</strong> ({state.config.pixReceiver})
                </div>
                <button type="button" className="btn btn-soft btn-sm" onClick={handleCopyPix}>
                  {copiedPix ? <Check size={14} /> : <Copy size={14} />}
                  {copiedPix ? 'Pix Copia e Cola copiado!' : 'Copiar Pix Copia e Cola'}
                </button>
              </div>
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
