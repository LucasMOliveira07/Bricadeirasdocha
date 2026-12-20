import { useEffect, useState } from 'react';
import {
  KeyRound,
  Utensils,
  Play,
  RotateCcw,
  Trophy,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Maximize2,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import { getApprovedKeyList } from '../store/gameStore';
import LockStage from './LockStage';
import TieBreakerRoulette from './TieBreakerRoulette';

function fireConfetti() {
  confetti({
    particleCount: 110,
    spread: 85,
    origin: { y: 0.55 },
  });
}

export default function TvView({ store }) {
  const { state, updateState, resetLockReveal, resetPastaReveal } = store;
  const [isShaking, setIsShaking] = useState(false);
  const [autoPlayLock, setAutoPlayLock] = useState(false);
  const [showRankingModal, setShowRankingModal] = useState(false);
  const [qrFullscreen, setQrFullscreen] = useState(false);

  useEffect(() => {
    if (!qrFullscreen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setQrFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [qrFullscreen]);

  const approvedKeys = getApprovedKeyList(state);
  const { lockGame, pastaGame, pastaGuesses, tvActiveGame } = state;

  const untestedKeys = approvedKeys.filter(
    (k) => !lockGame.testedKeys.includes(k.keyNumber)
  );

  const currentTestingObj = approvedKeys.find(
    (k) => k.keyNumber === lockGame.currentTestingKey
  );

  // Alterna entre a primeira e a última chave disponível (1, 20, 2, 19...)
  const nextCandidate =
    untestedKeys.length === 0
      ? null
      : lockGame.testedKeys.length % 2 === 0
      ? untestedKeys[0]
      : untestedKeys[untestedKeys.length - 1];

  const testNextKey = () => {
    if (lockGame.winnerRevealed || isShaking || !nextCandidate) {
      setAutoPlayLock(false);
      return;
    }

    const next = nextCandidate;
    setIsShaking(true);

    updateState((prev) => ({
      ...prev,
      lockGame: {
        ...prev.lockGame,
        currentTestingKey: next.keyNumber,
        lastResult: null,
      },
    }));

    setTimeout(() => {
      setIsShaking(false);
      const isWin = next.keyNumber === lockGame.winningKey;
      if (isWin) {
        fireConfetti();
        setAutoPlayLock(false);
      }
      updateState((prev) => ({
        ...prev,
        lockGame: {
          ...prev.lockGame,
          testedKeys: [...prev.lockGame.testedKeys, next.keyNumber],
          lastResult: isWin ? 'win' : 'fail',
          winnerRevealed: isWin,
        },
      }));
    }, 1600);
  };

  useEffect(() => {
    if (!autoPlayLock || lockGame.winnerRevealed || isShaking) return;
    const timer = setTimeout(() => {
      testNextKey();
    }, 1500);
    return () => clearTimeout(timer);
  });

  // Lógica Pote de Macarrão na TV
  const unrevealedGuesses = pastaGuesses.filter(
    (g) => !pastaGame.revealedIds.includes(g.id)
  );
  const activeGuess = pastaGuesses.find((g) => g.id === pastaGame.activeGuessId);

  const revealNextGuess = () => {
    if (unrevealedGuesses.length === 0) return;
    const next = unrevealedGuesses[unrevealedGuesses.length - 1]; // ordem de envio
    updateState((prev) => ({
      ...prev,
      pastaGame: {
        ...prev.pastaGame,
        revealedIds: [...prev.pastaGame.revealedIds, next.id],
        activeGuessId: next.id,
      },
    }));
  };

  const revealFinalPasta = () => {
    fireConfetti();
    updateState((prev) => ({
      ...prev,
      pastaGame: {
        ...prev.pastaGame,
        revealedIds: prev.pastaGuesses.map((g) => g.id),
        finalRevealed: true,
      },
    }));
    setShowRankingModal(true);
  };

  const rankedGuesses = [...pastaGuesses]
    .map((g) => ({
      ...g,
      diff: Math.abs(g.guess - pastaGame.actualCount),
    }))
    .sort((a, b) => a.diff - b.diff || a.createdAt - b.createdAt);

  const minDiff = rankedGuesses[0]?.diff ?? 0;
  const tiedWinners = rankedGuesses.filter((g) => g.diff === minDiff);

  const guestUrl = typeof window !== 'undefined' ? `${window.location.origin}/#convidado` : '';

  return (
    <div className="tv-stage">
      <div className="tv-inner">
        {/* Topo da TV */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div>
            <div style={{ fontSize: '0.85rem', color: '#c5d89d', fontWeight: 700, letterSpacing: 1 }}>
              AO VIVO NA TV
            </div>
            <h1 style={{ fontSize: '2.1rem', color: '#fff' }}>{state.config.eventName}</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className={`btn btn-sm ${tvActiveGame === 'lock' ? 'btn-primary' : 'btn-soft'}`}
                onClick={() => updateState((p) => ({ ...p, tvActiveGame: 'lock' }))}
              >
                <KeyRound size={16} /> Chave & Cadeado
              </button>
              <button
                className={`btn btn-sm ${tvActiveGame === 'pasta' ? 'btn-primary' : 'btn-soft'}`}
                onClick={() => updateState((p) => ({ ...p, tvActiveGame: 'pasta' }))}
              >
                <Utensils size={16} /> Pote de Macarrão
              </button>
            </div>

            <button
              type="button"
              onClick={() => setQrFullscreen(true)}
              title="Abrir QR Code em tela cheia"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'rgba(255,255,255,0.12)',
                color: '#fff',
                padding: '6px 12px',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.2)',
                textAlign: 'left',
              }}
            >
              <div style={{ background: '#fff', padding: 4, borderRadius: 8 }}>
                <QRCodeSVG value={guestUrl} size={46} level="M" />
              </div>
              <div style={{ fontSize: '0.78rem', lineHeight: 1.3 }}>
                <strong>Escaneie</strong>
                <br />
                para participar!
              </div>
              <Maximize2 size={16} color="#c5d89d" style={{ marginLeft: 2 }} />
            </button>
          </div>
        </div>

        {/* MODO 1: CHAVE & CADEADO */}
        {tvActiveGame === 'lock' ? (
          <div className="tv-card" style={{ textAlign: 'center' }}>
            <LockStage
              phase={
                isShaking
                  ? 'testing'
                  : lockGame.winnerRevealed
                  ? 'win'
                  : lockGame.lastResult === 'fail'
                  ? 'fail'
                  : 'idle'
              }
              keyNumber={lockGame.currentTestingKey}
            />

            {/* Mensagem Principal de Suspense */}
            {!lockGame.winningKey ? (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: '1.9rem', color: '#ffe066', marginBottom: 8 }}>
                  Participações ainda abertas!
                </h2>
                <p style={{ color: '#e0cfc3', fontSize: '1.08rem', margin: 0 }}>
                  Temos <strong>{approvedKeys.length} chaves</strong> confirmadas. Clique em{' '}
                  <strong>Encerrar Participação & Sortear Chave</strong> no Painel Admin para sortear
                  a chave secreta e começar!
                </p>
              </div>
            ) : !currentTestingObj ? (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: '2rem', marginBottom: 8 }}>
                  Qual chave vai abrir o cadeado?
                </h2>
                <p style={{ color: '#e0cfc3', fontSize: '1.1rem', margin: 0 }}>
                  Temos <strong>{approvedKeys.length} chaves</strong> na disputa! Clique abaixo para começar a testar.
                </p>
              </div>
            ) : isShaking ? (
              <div className="animate-pop" style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: '2.2rem', color: '#f0a202', marginBottom: 6 }}>
                  Será que a Chave #{currentTestingObj.keyNumber} vai abrir?!
                </h2>
                <p style={{ fontSize: '1.25rem', color: '#fff', margin: 0 }}>
                  Dono(a): <strong>{currentTestingObj.guestName}</strong>
                </p>
              </div>
            ) : lockGame.lastResult === 'win' ? (
              <div className="animate-pop" style={{ marginBottom: 24 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    background: '#1f8a5b',
                    padding: '6px 16px',
                    borderRadius: 999,
                    fontWeight: 700,
                    marginBottom: 10,
                  }}
                >
                  <Sparkles size={18} /> ABRIU O CADEADO!!
                </div>
                <h2 style={{ fontSize: '2.6rem', color: '#70e000', marginBottom: 6 }}>
                  Parabéns, {currentTestingObj.guestName}!
                </h2>
                <p style={{ fontSize: '1.25rem', color: '#fff', margin: 0 }}>
                  A <strong>Chave #{currentTestingObj.keyNumber}</strong> era a premiada!
                </p>
              </div>
            ) : (
              <div className="animate-pop" style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: '2rem', color: '#ff7b7b', marginBottom: 6 }}>
                  Que pena! A Chave #{currentTestingObj.keyNumber} não abriu...
                </h2>
                <p style={{ fontSize: '1.1rem', color: '#e0cfc3', margin: 0 }}>
                  ({currentTestingObj.guestName}) — Vamos para a próxima!
                </p>
              </div>
            )}

            {/* Controles do Apresentador */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
              <button
                className="btn btn-primary"
                onClick={testNextKey}
                disabled={
                  !lockGame.winningKey ||
                  lockGame.winnerRevealed ||
                  isShaking ||
                  untestedKeys.length === 0
                }
                style={{ fontSize: '1.1rem', padding: '14px 26px' }}
              >
                <KeyRound size={20} />
                {!lockGame.winningKey
                  ? 'Aguardando Encerrar Participações'
                  : lockGame.winnerRevealed
                  ? 'Cadeado Aberto!'
                  : !nextCandidate
                  ? 'Todas as chaves testadas'
                  : `Testar Chave #${nextCandidate.keyNumber}`}
              </button>

              {lockGame.winningKey && !lockGame.winnerRevealed && untestedKeys.length > 0 && (
                <button
                  className="btn btn-soft"
                  onClick={() => setAutoPlayLock((v) => !v)}
                >
                  <Play size={18} /> {autoPlayLock ? 'Pausar Automático' : 'Modo Automático'}
                </button>
              )}

              <button className="btn btn-soft" onClick={resetLockReveal}>
                <RotateCcw size={18} /> Reiniciar
              </button>
            </div>

            {/* Grade visual das chaves */}
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.9rem', color: '#e0cfc3', marginBottom: 10 }}>
                Chaves na disputa ({lockGame.testedKeys.length}/{approvedKeys.length} testadas):
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                  gap: 8,
                }}
              >
                {approvedKeys.map((k) => {
                  const isTested = lockGame.testedKeys.includes(k.keyNumber);
                  const isWin = isTested && k.keyNumber === lockGame.winningKey;
                  const isCurrent = k.keyNumber === lockGame.currentTestingKey && isShaking;

                  let bg = 'rgba(255,255,255,0.08)';
                  let border = 'rgba(255,255,255,0.15)';
                  if (isCurrent) {
                    bg = 'rgba(240, 162, 2, 0.35)';
                    border = '#f0a202';
                  } else if (isWin) {
                    bg = 'rgba(31, 138, 91, 0.65)';
                    border = '#70e000';
                  } else if (isTested) {
                    bg = 'rgba(201, 59, 59, 0.25)';
                    border = 'rgba(255, 123, 123, 0.35)';
                  }

                  return (
                    <div
                      key={k.keyNumber}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: bg,
                        border: `1px solid ${border}`,
                        opacity: isTested && !isWin ? 0.6 : 1,
                        fontSize: '0.82rem',
                      }}
                    >
                      <div style={{ fontWeight: 800 }}>
                        #{k.keyNumber} {isWin ? '🏆' : isTested ? '✕' : ''}
                      </div>
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {k.guestName}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* MODO 2: POTE DE MACARRÃO */
          <div className="tv-card" style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: 18 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(240, 162, 2, 0.2)',
                  color: '#ffd166',
                  padding: '6px 14px',
                  borderRadius: 999,
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  marginBottom: 10,
                }}
              >
                <Utensils size={16} /> Pote Físico na Mesa
              </span>
              <h2 style={{ fontSize: '2.1rem' }}>Quantos macarrões têm no pote?</h2>
            </div>

            {/* Resultado Final Revelado */}
            {pastaGame.finalRevealed ? (
              <div className="animate-pop" style={{ marginBottom: 26 }}>
                <div style={{ fontSize: '1.1rem', color: '#e0cfc3', marginBottom: 6 }}>
                  A quantidade exata no pote é:
                </div>
                <div
                  style={{
                    fontSize: '4rem',
                    fontWeight: 800,
                    color: '#70e000',
                    lineHeight: 1.1,
                    marginBottom: 18,
                  }}
                >
                  {pastaGame.actualCount} macarrões!
                </div>

                {tiedWinners.length > 1 ? (
                  <div
                    style={{
                      background: 'rgba(252, 196, 25, 0.16)',
                      border: '1px solid #fcc419',
                      borderRadius: 16,
                      padding: 16,
                      maxWidth: 640,
                      margin: '0 auto 18px',
                    }}
                  >
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffe066' }}>
                      Empate no 1º lugar ({tiedWinners.length} pessoas)!
                    </div>
                    <div style={{ fontSize: '1rem', color: '#fff', marginTop: 4 }}>
                      {tiedWinners.map((w) => w.guestName).join(', ')} empataram — clique abaixo para
                      ir à roleta de desempate!
                    </div>
                  </div>
                ) : tiedWinners.length === 1 ? (
                  <div
                    style={{
                      background: 'rgba(46, 125, 50, 0.5)',
                      border: '2px solid #8bc34a',
                      borderRadius: 16,
                      padding: 18,
                      maxWidth: 460,
                      margin: '0 auto 18px',
                    }}
                  >
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 4 }}>
                      🏆 1º LUGAR (MAIS PRÓXIMO)!
                    </div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{tiedWinners[0].guestName}</div>
                    <div style={{ color: '#dcedc8', fontWeight: 700 }}>
                      Palpite: {tiedWinners[0].guess} —{' '}
                      {tiedWinners[0].diff === 0
                        ? 'Cravou na mosca!'
                        : `Diferença de ${tiedWinners[0].diff}`}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : activeGuess ? (
              /* Revelação Palpite por Palpite */
              <div
                key={activeGuess.id}
                className="animate-pop"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: 20,
                  padding: 24,
                  maxWidth: 640,
                  margin: '0 auto 24px',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <div style={{ fontSize: '1.2rem', color: '#e0cfc3', marginBottom: 6 }}>
                  <strong>{activeGuess.guestName}</strong> chutou:
                </div>
                <div style={{ fontSize: '3.4rem', fontWeight: 800, color: '#ffd166', marginBottom: 12 }}>
                  {activeGuess.guess}
                </div>

                {activeGuess.guess === pastaGame.actualCount ? (
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#70e000' }}>
                    🎯 ACERTOU NA MOSCA!!
                  </div>
                ) : activeGuess.guess < pastaGame.actualCount ? (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      background: '#d95d39',
                      padding: '8px 20px',
                      borderRadius: 999,
                      fontSize: '1.3rem',
                      fontWeight: 800,
                    }}
                  >
                    <ArrowUp size={24} /> Não! Tem MAIS no pote!
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      background: '#3b82f6',
                      padding: '8px 20px',
                      borderRadius: 999,
                      fontSize: '1.3rem',
                      fontWeight: 800,
                    }}
                  >
                    <ArrowDown size={24} /> Passou! Tem MENOS no pote!
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: '#e0cfc3', fontSize: '1.15rem', marginBottom: 24 }}>
                Temos <strong>{pastaGuesses.length} palpites</strong> registrados. Vamos ver quem
                chegou mais perto!
              </p>
            )}

            {/* Controles do Apresentador */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
              {!pastaGame.finalRevealed && (
                <button
                  className="btn btn-primary"
                  onClick={revealNextGuess}
                  disabled={unrevealedGuesses.length === 0}
                  style={{ fontSize: '1.05rem', padding: '13px 24px' }}
                >
                  <Play size={18} />
                  {unrevealedGuesses.length === 0
                    ? 'Todos os palpites mostrados'
                    : `Mostrar Próximo Palpite (${unrevealedGuesses.length} restantes)`}
                </button>
              )}

              {!pastaGame.finalRevealed ? (
                <button
                  className="btn btn-success"
                  onClick={revealFinalPasta}
                  style={{ fontSize: '1.05rem', padding: '13px 24px' }}
                >
                  <Trophy size={18} /> Revelar Ranking & Desempate
                </button>
              ) : (
                <button
                  className="btn btn-success"
                  onClick={() => setShowRankingModal(true)}
                  style={{ fontSize: '1.05rem', padding: '13px 24px' }}
                >
                  <Trophy size={18} /> Ver Pódio / Roleta
                </button>
              )}

              <button className="btn btn-soft" onClick={resetPastaReveal}>
                <RotateCcw size={18} /> Reiniciar
              </button>
            </div>

            {/* Histórico dos palpites já mostrados */}
            {pastaGame.revealedIds.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {pastaGuesses
                  .filter((g) => pastaGame.revealedIds.includes(g.id))
                  .map((g) => {
                    const isMore = g.guess < pastaGame.actualCount;
                    const isExact = g.guess === pastaGame.actualCount;
                    return (
                      <div
                        key={g.id}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 12,
                          background: 'rgba(255,255,255,0.08)',
                          border: '1px solid rgba(255,255,255,0.16)',
                          fontSize: '0.9rem',
                        }}
                      >
                        <strong>{g.guestName}</strong>: {g.guess}{' '}
                        <span style={{ color: isExact ? '#70e000' : isMore ? '#ff9f68' : '#7dd3fc' }}>
                          ({isExact ? 'Exato!' : isMore ? 'Tem mais ▲' : 'Tem menos ▼'})
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </div>

      <TieBreakerRoulette
        key={`${pastaGame.actualCount}-${tiedWinners.map((w) => w.id).join(',')}`}
        isOpen={showRankingModal}
        onClose={() => setShowRankingModal(false)}
        actualCount={pastaGame.actualCount}
        rankedGuesses={rankedGuesses}
        tiedWinners={tiedWinners}
      />

      {qrFullscreen && (
        <div
          onClick={() => setQrFullscreen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="QR Code para participantes em tela cheia"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(15, 23, 10, 0.94)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setQrFullscreen(false)}
            style={{
              position: 'fixed',
              top: 20,
              right: 20,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <X size={18} /> Fechar tela cheia
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18,
              maxWidth: 520,
            }}
          >
            <div style={{ fontSize: '0.95rem', color: '#c5d89d', fontWeight: 700, letterSpacing: 1 }}>
              {state.config.eventName}
            </div>
            <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', color: '#fff', margin: 0 }}>
              Aponte a câmera do celular para participar!
            </h2>
            <div
              style={{
                background: '#fff',
                padding: 18,
                borderRadius: 24,
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
              }}
            >
              <QRCodeSVG
                value={guestUrl}
                size={360}
                level="M"
                includeMargin={true}
                bgColor="#ffffff"
                fgColor="#000000"
                style={{ width: 'min(360px, 72vw)', height: 'auto', display: 'block' }}
              />
            </div>
            <div
              style={{
                fontSize: '0.95rem',
                color: '#e6efd4',
                background: 'rgba(255,255,255,0.1)',
                padding: '8px 16px',
                borderRadius: 999,
                wordBreak: 'break-all',
              }}
            >
              {guestUrl}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
