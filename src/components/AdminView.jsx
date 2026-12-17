import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Shuffle,
  RotateCcw,
  Trash2,
  Tv,
  KeyRound,
  Utensils,
  Settings,
  Lock,
  Unlock,
} from 'lucide-react';
import { getApprovedKeyList } from '../store/gameStore';

export default function AdminView({ store }) {
  const {
    state,
    updateState,
    approveOrder,
    rejectOrder,
    setWinningKey,
    closeSubmissionsAndDrawKey,
    reopenSubmissions,
    drawRandomWinningKey,
    resetLockReveal,
    updateConfig,
    setPastaActualCount,
    deletePastaGuess,
    resetPastaReveal,
    resetAllDemo,
  } = store;

  const [manualKey, setManualKey] = useState(state.lockGame.winningKey || '');
  const [actualPastaInput, setActualPastaInput] = useState(state.pastaGame.actualCount || '');
  const [eventNameInput, setEventNameInput] = useState(state.config.eventName || '');
  const [pixKeyInput, setPixKeyInput] = useState(state.config.pixKey || '');
  const [configSaved, setConfigSaved] = useState(false);

  const approvedKeys = getApprovedKeyList(state);
  const pendingOrders = state.keyOrders.filter((o) => o.status === 'pending');
  const approvedOrders = state.keyOrders.filter((o) => o.status === 'approved');
  const totalRaised = approvedKeys.length * state.config.keyPrice;

  const handleSaveManualKey = (e) => {
    e.preventDefault();
    setWinningKey(manualKey);
  };

  const handleSavePastaCount = (e) => {
    e.preventDefault();
    setPastaActualCount(actualPastaInput);
  };

  const handleSaveConfig = (e) => {
    e.preventDefault();
    updateConfig({
      eventName: eventNameInput.trim() || state.config.eventName,
      pixKey: pixKeyInput.trim(),
    });
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2000);
  };

  return (
    <div className="page-container">
      {/* Resumo & Controle da TV */}
      <div
        className="card"
        style={{
          marginBottom: 18,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 4 }}>Painel do Organizador</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {approvedKeys.length} chaves confirmadas (R$ {totalRaised},00) •{' '}
            {state.pastaGuesses.length} palpites de macarrão
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!state.submissionsClosed ? (
            <button
              className="btn btn-danger btn-sm"
              onClick={closeSubmissionsAndDrawKey}
              disabled={approvedKeys.length === 0}
              title="Encerra novas chaves/palpites e sorteia obrigatoriamente uma chave aleatória"
            >
              <Lock size={16} /> Encerrar Participação & Sortear Chave
            </button>
          ) : (
            <button className="btn btn-success btn-sm" onClick={reopenSubmissions}>
              <Unlock size={16} /> Reabrir Participações
            </button>
          )}
          <button
            className={`btn btn-sm ${state.tvActiveGame === 'lock' ? 'btn-primary' : 'btn-soft'}`}
            onClick={() => updateState((p) => ({ ...p, tvActiveGame: 'lock' }))}
          >
            <Tv size={16} /> Mostrar Cadeado na TV
          </button>
          <button
            className={`btn btn-sm ${state.tvActiveGame === 'pasta' ? 'btn-primary' : 'btn-soft'}`}
            onClick={() => updateState((p) => ({ ...p, tvActiveGame: 'pasta' }))}
          >
            <Tv size={16} /> Mostrar Macarrão na TV
          </button>
          <button className="btn btn-sm btn-soft" onClick={resetAllDemo} title="Restaurar dados iniciais">
            <RotateCcw size={16} /> Resetar Demo
          </button>
        </div>
      </div>

      <div className="grid-2">
        {/* Coluna 1: Chave & Cadeado */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <KeyRound size={20} color="var(--primary)" />
            <h2 style={{ fontSize: '1.25rem' }}>Chave & Cadeado</h2>
          </div>

          {/* Aprovação de Pix */}
          <h3 style={{ fontSize: '0.98rem', marginBottom: 8 }}>
            Pedidos Aguardando Pix ({pendingOrders.length})
          </h3>
          {pendingOrders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 0 }}>
              Nenhum pedido pendente no momento.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {pendingOrders.map((ord) => (
                <div
                  key={ord.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 10,
                    borderRadius: 12,
                    background: '#fff9e6',
                    border: '1px solid #f5d982',
                    gap: 8,
                  }}
                >
                  <div>
                    <strong>{ord.guestName}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {ord.qty} {ord.qty === 1 ? 'chave' : 'chaves'} — R${' '}
                      {(ord.qty * state.config.keyPrice).toFixed(2).replace('.', ',')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => approveOrder(ord.id)}
                    >
                      <CheckCircle2 size={15} /> Aprovar
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => rejectOrder(ord.id)}
                    >
                      <XCircle size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Chave Premiada */}
          <div
            style={{
              background: 'var(--surface-soft)',
              padding: 14,
              borderRadius: 14,
              marginBottom: 16,
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 6 }}>
              Chave Premiada (secreta até abrir na TV):{' '}
              <span style={{ color: 'var(--primary)', fontSize: '1.05rem' }}>
                #{state.lockGame.winningKey ?? 'Não definida'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <button className="btn btn-primary btn-sm" onClick={drawRandomWinningKey}>
                <Shuffle size={15} /> Sortear Chave Aleatória
              </button>
              <button className="btn btn-soft btn-sm" onClick={resetLockReveal}>
                <RotateCcw size={15} /> Reiniciar Animação TV
              </button>
            </div>
            <form onSubmit={handleSaveManualKey} style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                min={1}
                placeholder="Ou digite nº da chave"
                value={manualKey}
                onChange={(e) => setManualKey(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 9,
                  border: '1px solid var(--border)',
                }}
              />
              <button type="submit" className="btn btn-soft btn-sm">
                Definir
              </button>
            </form>
          </div>

          <h3 style={{ fontSize: '0.98rem', marginBottom: 8 }}>
            Chaves Aprovadas ({approvedKeys.length})
          </h3>
          <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {approvedOrders.map((ord) => (
              <div
                key={ord.id}
                style={{
                  fontSize: '0.85rem',
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                }}
              >
                <strong>{ord.guestName}:</strong> {ord.keys.map((k) => `#${k}`).join(', ')}
              </div>
            ))}
          </div>
        </div>

        {/* Coluna 2: Pote de Macarrão + Configs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Utensils size={20} color="var(--primary)" />
              <h2 style={{ fontSize: '1.25rem' }}>Pote de Macarrão</h2>
            </div>

            <form onSubmit={handleSavePastaCount} style={{ marginBottom: 14 }}>
              <div className="field" style={{ marginBottom: 8 }}>
                <label>Quantidade Real de Macarrões no Pote Físico</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="number"
                    min={1}
                    value={actualPastaInput}
                    onChange={(e) => setActualPastaInput(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Salvar
                  </button>
                </div>
              </div>
            </form>

            <button
              className="btn btn-soft btn-sm"
              onClick={resetPastaReveal}
              style={{ marginBottom: 14 }}
            >
              <RotateCcw size={15} /> Reiniciar Revelação na TV
            </button>

            <h3 style={{ fontSize: '0.98rem', marginBottom: 8 }}>
              Palpites Recebidos ({state.pastaGuesses.length})
            </h3>
            <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {state.pastaGuesses.map((g) => (
                <div
                  key={g.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    fontSize: '0.88rem',
                  }}
                >
                  <span>
                    <strong>{g.guestName}</strong> — {g.guess} macarrões
                  </span>
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => deletePastaGuess(g.id)}
                    title="Remover palpite"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Settings size={18} color="var(--primary)" />
              <h2 style={{ fontSize: '1.1rem' }}>Configurações do Evento</h2>
            </div>
            <form onSubmit={handleSaveConfig}>
              <div className="field">
                <label>Nome do Evento</label>
                <input
                  type="text"
                  value={eventNameInput}
                  onChange={(e) => setEventNameInput(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Sua Chave Pix (exibida no QR Code dos convidados)</label>
                <input
                  type="text"
                  value={pixKeyInput}
                  onChange={(e) => setPixKeyInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                {configSaved ? 'Configurações Salvas!' : 'Salvar Configurações'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
