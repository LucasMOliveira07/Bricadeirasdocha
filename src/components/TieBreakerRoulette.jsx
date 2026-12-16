import { useEffect, useRef, useState } from 'react';
import { RotateCw, X, Sparkles, Volume2, VolumeX } from 'lucide-react';
import confetti from 'canvas-confetti';

function playTone(freq, duration = 0.06, type = 'triangle', gainVal = 0.08) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close(), (duration + 0.05) * 1000);
  } catch {
    // Ignora se o navegador bloquear áudio automático
  }
}

const SLICE_COLORS = [
  '#556b2f',
  '#8a9a5b',
  '#d97706',
  '#2d6a4f',
  '#b45309',
  '#415322',
  '#0f766e',
  '#65a30d',
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function getSpinProfile(remainingCount, totalCount) {
  const baseDuration = 4000;
  const baseTurns = 6;
  const roundIndex = Math.max(0, totalCount - remainingCount);

  if (remainingCount === 2) {
    if (totalCount <= 2) {
      return { durationMs: 12000, turns: 16 };
    }
    const prevIndex = roundIndex - 1;
    return {
      durationMs: (baseDuration + prevIndex * 1000) * 2,
      turns: (baseTurns + prevIndex * 2) * 2,
    };
  }

  return {
    durationMs: baseDuration + roundIndex * 1000,
    turns: baseTurns + roundIndex * 2,
  };
}

export default function TieBreakerRoulette({
  isOpen,
  onClose,
  actualCount,
  rankedGuesses,
  tiedWinners,
}) {
  const [step, setStep] = useState('ranking'); // 'ranking' | 'roulette'
  const [remaining, setRemaining] = useState(() => tiedWinners);
  const [eliminated, setEliminated] = useState([]);
  const [rotation, setRotation] = useState(0);
  const [spinDurationMs, setSpinDurationMs] = useState(4000);
  const [spinning, setSpinning] = useState(false);
  const [lastEliminated, setLastEliminated] = useState(null);
  const [champion, setChampion] = useState(tiedWinners.length === 1 ? tiedWinners[0] : null);
  const [soundOn, setSoundOn] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);
  const tickTimerRef = useRef(null);

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  useEffect(() => {
    return () => {
      if (tickTimerRef.current) clearTimeout(tickTimerRef.current);
    };
  }, []);

  const scheduleTicks = function tick(elapsed, total) {
    if (elapsed >= total - 150) return;
    const progress = elapsed / total;
    // Começa rápido (70ms) e vai desacelerando até 420ms no finalzinho
    const interval = Math.round(70 + Math.pow(progress, 2.4) * 380);
    if (soundOn) playTone(520 + (1 - progress) * 260, 0.04, 'triangle', 0.06);
    tickTimerRef.current = setTimeout(() => tick(elapsed + interval, total), interval);
  };

  const spinToEliminate = () => {
    if (spinning || remaining.length <= 1) return;
    const { durationMs, turns } = getSpinProfile(remaining.length, tiedWinners.length);
    setSpinDurationMs(durationMs);
    setSpinning(true);
    setLastEliminated(null);

    const count = remaining.length;
    const sliceAngle = 360 / count;
    const pickedIdx = Math.floor(Math.random() * count);
    const picked = remaining[pickedIdx];

    // Voltas progressivas (dobrando no duelo final) + parada no centro da fatia sorteada
    const sliceCenter = pickedIdx * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - sliceCenter) % 360;
    const currentMod = rotation % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * turns + delta;

    setRotation(nextRotation);
    scheduleTicks(0, durationMs);

    setTimeout(() => {
      if (tickTimerRef.current) clearTimeout(tickTimerRef.current);
      setSpinning(false);

      // No Duelo Final (2 pessoas), quem a roleta marcar VENCE!
      if (count === 2) {
        const winner = picked;
        const runnerUp = remaining.find((c) => c.id !== winner.id);
        setRemaining([winner]);
        if (runnerUp) {
          setEliminated((prev) => [...prev, runnerUp]);
          setLastEliminated(runnerUp);
        }
        setChampion(winner);
        if (soundOn) {
          playTone(523, 0.14, 'sine', 0.12);
          setTimeout(() => playTone(659, 0.14, 'sine', 0.12), 140);
          setTimeout(() => playTone(784, 0.28, 'sine', 0.14), 280);
        }
        confetti({ particleCount: 160, spread: 105, origin: { y: 0.5 } });
        return;
      }

      // Nas rodadas anteriores, quem a roleta marcar é eliminado
      const nextRemaining = remaining.filter((c) => c.id !== picked.id);
      setRemaining(nextRemaining);
      setEliminated((prev) => [...prev, picked]);
      setLastEliminated(picked);

      if (soundOn) {
        playTone(210, 0.22, 'sawtooth', 0.07);
      }
    }, durationMs + 100);
  };

  useEffect(() => {
    if (!isOpen || !autoSpin || spinning || champion || remaining.length <= 1) return;
    const t = setTimeout(spinToEliminate, 650);
    return () => clearTimeout(t);
  });

  if (!isOpen) return null;

  const startRoulette = () => {
    if (tickTimerRef.current) clearTimeout(tickTimerRef.current);
    setAutoSpin(false);
    setRemaining(tiedWinners);
    setEliminated([]);
    setLastEliminated(null);
    setChampion(tiedWinners.length === 1 ? tiedWinners[0] : null);
    setRotation(0);
    setStep('roulette');
  };

  const hasTie = tiedWinners.length > 1;
  const minDiff = rankedGuesses[0]?.diff ?? 0;

  // Monta o pódio final (1º, 2º e 3º) após o desempate na roleta
  const finalPodium = (() => {
    if (!champion) return [];
    const reversedEliminated = [...eliminated].reverse(); // último eliminado = 2º lugar, penúltimo = 3º
    const nonTied = rankedGuesses.filter(
      (g) => !tiedWinners.some((t) => t.id === g.id)
    );
    return [champion, ...reversedEliminated, ...nonTied].slice(0, 3);
  })();

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(12, 16, 7, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        className="animate-pop"
        style={{
          width: '100%',
          maxWidth: 780,
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#1e2712',
          border: '1px solid rgba(197, 216, 157, 0.28)',
          borderRadius: 24,
          padding: 28,
          color: '#f7f9f2',
          position: 'relative',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
        }}
      >
        <button
          onClick={onClose}
          className="btn btn-soft btn-sm"
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'rgba(255,255,255,0.1)',
            color: '#fff',
            border: 'none',
          }}
          aria-label="Fechar"
        >
          <X size={18} />
        </button>

        {step === 'ranking' ? (
          <div>
            <div style={{ fontSize: '0.9rem', color: '#c5d89d', fontWeight: 700, marginBottom: 4 }}>
              RESULTADO DO POTE FÍSICO
            </div>
            <h2 style={{ fontSize: '2.2rem', marginBottom: 6 }}>
              O pote tinha <span style={{ color: '#8ce99a' }}>{actualCount}</span> macarrões!
            </h2>

            {hasTie ? (
              <div
                style={{
                  background: 'rgba(252, 196, 25, 0.14)',
                  border: '1px solid #fcc419',
                  borderRadius: 16,
                  padding: 18,
                  margin: '14px auto 20px',
                  maxWidth: 660,
                }}
              >
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffe066', marginBottom: 10 }}>
                  Empate! ({tiedWinners.length} pessoas empataram a {minDiff} de distância)
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  {tiedWinners.map((w) => (
                    <span
                      key={w.id}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 999,
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255, 224, 102, 0.45)',
                        fontWeight: 700,
                        fontSize: '0.98rem',
                      }}
                    >
                      {w.guestName}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {rankedGuesses[0] && (
                  <div
                    style={{
                      background: 'rgba(46, 125, 50, 0.4)',
                      border: '2px solid #8ce99a',
                      borderRadius: 16,
                      padding: 16,
                      margin: '14px auto 18px',
                      maxWidth: 520,
                    }}
                  >
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#8ce99a' }}>
                      🏆 Campeão(ã): {rankedGuesses[0].guestName}
                    </div>
                    <div style={{ fontSize: '1rem', marginTop: 4 }}>
                      Palpite: <strong>{rankedGuesses[0].guess}</strong> —{' '}
                      {rankedGuesses[0].diff === 0
                        ? 'Cravou na mosca!'
                        : `Diferença de ${rankedGuesses[0].diff}`}
                    </div>
                  </div>
                )}

                {/* Pódio 1º, 2º, 3º (exibido apenas quando não há empate no 1º lugar) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  {rankedGuesses.slice(0, 3).map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        background: 'rgba(255,255,255,0.07)',
                        border: '1px solid rgba(255,255,255,0.16)',
                      }}
                    >
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 4 }}>
                        {idx === 0 ? '🥇 1º Lugar' : idx === 1 ? '🥈 2º Lugar' : '🥉 3º Lugar'}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{item.guestName}</div>
                      <div style={{ fontSize: '0.88rem', color: '#c5d89d' }}>
                        Palpite: {item.guess} —{' '}
                        {item.diff === 0
                          ? 'Cravou na mosca!'
                          : `Diferença de ${item.diff}`}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {hasTie ? (
              <button
                className="btn btn-primary"
                onClick={startRoulette}
                style={{ fontSize: '1.1rem', padding: '14px 26px' }}
              >
                <RotateCw size={20} /> Seguir para a Roleta de Desempate ({tiedWinners.length} empatados)
              </button>
            ) : (
              <button className="btn btn-soft" onClick={onClose}>
                Fechar Ranking
              </button>
            )}
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span style={{ fontSize: '0.92rem', color: '#ffe066', fontWeight: 800 }}>
                {remaining.length === 2 && !champion
                  ? '⚔️ DUELO FINAL — SÓ PODE HAVER UM! (QUEM MARCAR GANHA!)'
                  : 'ROLETA DE ELIMINAÇÃO — DESEMPATE'}
              </span>
              <button
                type="button"
                onClick={() => setSoundOn((s) => !s)}
                className="btn btn-soft btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  color: '#ffe066',
                  border: 'none',
                  padding: '4px 8px',
                }}
                title={soundOn ? 'Silenciar efeitos' : 'Ativar efeitos'}
              >
                {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
            </div>
            <h2 style={{ fontSize: '1.9rem', marginBottom: 14 }}>
              {champion
                ? `🏆 Grande Campeão: ${champion.guestName}!`
                : spinning
                ? 'Segura a respiração...'
                : `Restam ${remaining.length} na disputa`}
            </h2>

            {!champion ? (
              <div style={{ position: 'relative', width: 320, height: 340, margin: '0 auto 16px' }}>
                {/* Ponteiro fixo no topo que vibra no giro */}
                <div
                  className={spinning ? 'roulette-pointer-spinning' : ''}
                  style={{
                    position: 'absolute',
                    top: -2,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 0,
                    height: 0,
                    borderLeft: '16px solid transparent',
                    borderRight: '16px solid transparent',
                    borderTop: '28px solid #ffe066',
                    zIndex: 5,
                    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.6))',
                  }}
                />

                <svg
                  viewBox="0 0 320 320"
                  style={{
                    width: 320,
                    height: 320,
                    marginTop: 14,
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning
                      ? `transform ${spinDurationMs}ms cubic-bezier(0.08, 0.92, 0.12, 1)`
                      : 'none',
                    filter: spinning
                      ? 'drop-shadow(0 0 26px rgba(255, 224, 102, 0.45))'
                      : 'drop-shadow(0 12px 26px rgba(0,0,0,0.5))',
                  }}
                >
                  {/* Aro externo estilo palco */}
                  <circle cx="160" cy="160" r="154" fill="#141b0c" stroke="#ffe066" strokeWidth="4" />

                  {remaining.map((person, idx) => {
                    const sliceAngle = 360 / remaining.length;
                    const startAngle = idx * sliceAngle;
                    const endAngle = startAngle + sliceAngle;
                    const midAngle = startAngle + sliceAngle / 2;
                    const labelPos = polarToCartesian(160, 160, 88, midAngle);
                    const textAngle = midAngle > 180 ? midAngle + 90 : midAngle - 90;
                    const fontSize =
                      person.guestName.length > 16
                        ? 10
                        : person.guestName.length > 12
                        ? 11.5
                        : 13;
                    return (
                      <g key={person.id}>
                        <path
                          d={describeSlice(160, 160, 144, startAngle, endAngle)}
                          fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                          stroke="#1e2712"
                          strokeWidth="2.5"
                        />
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          fill="#fff"
                          fontSize={fontSize}
                          fontWeight="800"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${textAngle}, ${labelPos.x}, ${labelPos.y})`}
                        >
                          {person.guestName}
                        </text>
                      </g>
                    );
                  })}

                  {/* Luzinhas piscando ao redor do aro */}
                  {Array.from({ length: 16 }).map((_, i) => {
                    const pos = polarToCartesian(160, 160, 149, i * 22.5);
                    return (
                      <circle
                        key={i}
                        cx={pos.x}
                        cy={pos.y}
                        r="3.2"
                        fill={i % 2 === 0 ? '#ffe066' : '#fff'}
                        className={spinning ? 'roulette-bulb' : ''}
                        style={{ animationDelay: `${(i % 2) * 0.25}s` }}
                      />
                    );
                  })}

                  <circle cx="160" cy="160" r="24" fill="#1e2712" stroke="#ffe066" strokeWidth="4" />
                </svg>
              </div>
            ) : (
              <div className="animate-pop" style={{ margin: '12px auto 20px' }}>
                <div
                  style={{
                    background: 'rgba(46, 125, 50, 0.45)',
                    border: '2px solid #8ce99a',
                    borderRadius: 20,
                    padding: 20,
                    maxWidth: 480,
                    margin: '0 auto 18px',
                  }}
                >
                  <Sparkles size={32} color="#ffe066" style={{ marginBottom: 6 }} />
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#8ce99a' }}>
                    🥇 1º Lugar: {champion.guestName}
                  </div>
                  <div style={{ fontSize: '1rem', marginTop: 4 }}>
                    Sobreviveu à roleta de desempate!
                  </div>
                </div>

                {/* Pódio final das 3 posições após o desempate (sem palpites quando houve empate) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: 10,
                  }}
                >
                  {finalPodium.map((person, idx) => (
                    <div
                      key={person.id}
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        background:
                          idx === 0 ? 'rgba(46, 125, 50, 0.35)' : 'rgba(255,255,255,0.08)',
                        border:
                          idx === 0
                            ? '2px solid #8ce99a'
                            : '1px solid rgba(255,255,255,0.16)',
                      }}
                    >
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 4 }}>
                        {idx === 0 ? '🥇 1º Lugar' : idx === 1 ? '🥈 2º Lugar' : '🥉 3º Lugar'}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{person.guestName}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {lastEliminated && !champion && (
              <div
                className="animate-pop"
                style={{
                  marginBottom: 14,
                  padding: '8px 16px',
                  borderRadius: 999,
                  display: 'inline-block',
                  background: 'rgba(201, 59, 59, 0.35)',
                  border: '1px solid #ff8787',
                  fontWeight: 700,
                }}
              >
                Eliminado(a) desta rodada: <strong>{lastEliminated.guestName}</strong>!
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              {!champion && (
                <button
                  className="btn btn-primary"
                  onClick={spinToEliminate}
                  disabled={spinning}
                  style={{ fontSize: '1.05rem', padding: '13px 24px' }}
                >
                  <RotateCw size={18} />{' '}
                  {spinning
                    ? 'Girando...'
                    : remaining.length === 2
                    ? 'Girar Roleta Final (Definir Campeão!)'
                    : 'Girar Roleta (Eliminar 1)'}
                </button>
              )}

              {!champion && isLocalhost && (
                <button
                  className={`btn ${autoSpin ? 'btn-danger' : 'btn-soft'}`}
                  onClick={() => setAutoSpin((v) => !v)}
                >
                  {autoSpin ? 'Parar Auto-Teste' : 'Auto-Testar Roleta (Localhost)'}
                </button>
              )}

              <button className="btn btn-soft" onClick={startRoulette} disabled={spinning}>
                Reiniciar Roleta
              </button>
              <button className="btn btn-soft" onClick={() => setStep('ranking')} disabled={spinning}>
                Voltar ao Ranking
              </button>
            </div>

            {eliminated.length > 0 && (
              <div style={{ marginTop: 14, fontSize: '0.85rem', color: '#c5d89d' }}>
                Já eliminados: {eliminated.map((e) => e.guestName).join(' → ')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
