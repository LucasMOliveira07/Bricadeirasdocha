export default function LockStage({ phase, keyNumber }) {
  // phase: 'idle' | 'testing' | 'fail' | 'win'
  const isTesting = phase === 'testing';
  const isWin = phase === 'win';
  const isFail = phase === 'fail';

  return (
    <div className={`lock-stage lock-stage--${phase}`}>
      {/* Halo e ondas de impacto */}
      <div className="lock-halo" />
      {(isWin || isFail) && <div className="lock-ring" />}

      {/* Estrelinhas quando abre */}
      {isWin && (
        <div className="lock-sparkles" aria-hidden="true">
          <span className="sparkle s1">✦</span>
          <span className="sparkle s2">✦</span>
          <span className="sparkle s3">★</span>
          <span className="sparkle s4">✦</span>
        </div>
      )}

      <svg
        viewBox="0 0 240 270"
        className={`padlock-svg ${isTesting ? 'padlock-testing' : ''} ${
          isFail ? 'padlock-fail' : ''
        } ${isWin ? 'padlock-win' : ''}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="shackleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8f9fa" />
            <stop offset="45%" stopColor="#ced4da" />
            <stop offset="100%" stopColor="#6c757d" />
          </linearGradient>

          <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isWin ? '#74c69d' : '#95a864'} />
            <stop offset="55%" stopColor={isWin ? '#2d6a4f' : '#556b2f'} />
            <stop offset="100%" stopColor={isWin ? '#1b4332' : '#35441c'} />
          </linearGradient>

          <linearGradient id="plateGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#495057" />
            <stop offset="100%" stopColor="#212529" />
          </linearGradient>

          <linearGradient id="keyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff3bf" />
            <stop offset="45%" stopColor="#fcc419" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Recorte para a haste da chave entrar "dentro" da fechadura */}
          <clipPath id="keyholeClip">
            <rect x="60" y="136" width="120" height="140" />
          </clipPath>
        </defs>

        {/* Arco metálico (Shackle) */}
        <path
          className="padlock-shackle"
          d="M 76 102 V 64 C 76 34, 164 34, 164 64 V 102"
          fill="none"
          stroke="url(#shackleGrad)"
          strokeWidth="20"
          strokeLinecap="round"
        />

        {/* Sombra interna do arco no topo do corpo */}
        <rect x="64" y="96" width="24" height="10" rx="5" fill="rgba(0,0,0,0.28)" />
        <rect x="152" y="96" width="24" height="10" rx="5" fill="rgba(0,0,0,0.28)" />

        {/* Corpo do Cadeado */}
        <rect
          x="52"
          y="96"
          width="136"
          height="108"
          rx="26"
          fill="url(#bodyGrad)"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="3"
        />

        {/* Reflexo superior no corpo */}
        <rect
          x="64"
          y="104"
          width="112"
          height="16"
          rx="8"
          fill="rgba(255,255,255,0.16)"
        />

        {/* Placa metálica da fechadura */}
        <circle
          cx="120"
          cy="148"
          r="24"
          fill="url(#plateGrad)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2"
        />

        {/* Miolo escuro */}
        <circle cx="120" cy="143" r="8.5" fill="#0d1107" />
        <path d="M 114.5 145 L 125.5 145 L 127 166 L 113 166 Z" fill="#0d1107" />

        {/* Chave vertical entrando de baixo para cima no miolo */}
        {(isTesting || isWin || isFail) && (
          <g clipPath="url(#keyholeClip)">
            <g className="key-vertical-wrap">
              <g className="key-turn-wrap" style={{ transformOrigin: '120px 195px' }}>
                {/* Haste e dentes entrando no miolo */}
                <rect x="115" y="138" width="10" height="58" rx="3" fill="url(#keyGrad)" />
                <rect x="125" y="143" width="8" height="7" rx="1.5" fill="url(#keyGrad)" />
                <rect x="125" y="155" width="6" height="6" rx="1.5" fill="url(#keyGrad)" />

                {/* Colarinho da chave */}
                <rect x="108" y="188" width="24" height="8" rx="4" fill="#f59f00" />

                {/* Cabeça da chave (Bow) com o número */}
                <circle
                  cx="120"
                  cy="220"
                  r="25"
                  fill="url(#keyGrad)"
                  stroke="#fff9db"
                  strokeWidth="3"
                />
                <circle cx="120" cy="236" r="3.5" fill="#35441c" opacity="0.45" />
                {keyNumber && (
                  <text
                    x="120"
                    y="224"
                    textAnchor="middle"
                    fill="#1f2414"
                    fontSize="14"
                    fontWeight="800"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    #{keyNumber}
                  </text>
                )}
              </g>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
