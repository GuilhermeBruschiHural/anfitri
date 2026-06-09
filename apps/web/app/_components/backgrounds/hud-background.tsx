/** Fundo estilo HUD/Jarvis: anéis girando, radar sweep, ticks, mira e circuito. */
export function HudBackground() {
  const origin = { transformOrigin: '200px 200px' } as const;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_5%,rgba(18,184,134,0.12),transparent_60%)]" />
      <div className="tech-grid absolute inset-0" />

      {/* Traços de circuito por toda a tela */}
      <svg
        className="absolute inset-0 h-full w-full opacity-50"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
      >
        <g fill="none" stroke="rgba(18,184,134,0.30)" strokeWidth="1.2">
          <polyline className="circuit-flow" points="0,120 250,120 300,170 520,170" />
          <polyline className="circuit-flow" points="1000,220 760,220 720,270 470,270" style={{ animationDelay: '3s' }} />
          <polyline className="circuit-flow" points="0,860 200,860 240,810 460,810" style={{ animationDelay: '6s' }} />
          <polyline className="circuit-flow" points="1000,760 820,760 780,700 560,700" style={{ animationDelay: '1.5s' }} />
        </g>
        <g fill="rgba(61,245,192,0.55)">
          <circle cx="520" cy="170" r="3" />
          <circle cx="470" cy="270" r="3" />
          <circle cx="460" cy="810" r="3" />
          <circle cx="560" cy="700" r="3" />
        </g>
      </svg>

      {/* Conjunto HUD central */}
      <div className="absolute left-1/2 top-[30%] aspect-square w-[760px] max-w-[125vw] -translate-x-1/2 -translate-y-1/2">
        <div className="radar-sweep absolute inset-[15%] opacity-70" />
        <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="hudCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3df5c0" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#3df5c0" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Anel externo de ticks */}
          <g className="animate-spin-44" style={origin}>
            <circle
              cx="200"
              cy="200"
              r="192"
              fill="none"
              stroke="rgba(18,184,134,0.5)"
              strokeWidth="3"
              strokeDasharray="1.5 8"
            />
          </g>
          {/* Segmentos de arco */}
          <g className="animate-spin-24-rev" style={origin}>
            <circle
              cx="200"
              cy="200"
              r="165"
              fill="none"
              stroke="rgba(15,110,86,0.4)"
              strokeWidth="2.5"
              strokeDasharray="150 280"
              strokeLinecap="round"
            />
            <circle
              cx="200"
              cy="200"
              r="165"
              fill="none"
              stroke="rgba(15,110,86,0.4)"
              strokeWidth="2.5"
              strokeDasharray="70 250"
              strokeDashoffset="-190"
              strokeLinecap="round"
            />
          </g>
          {/* Anel tracejado fino */}
          <g className="animate-spin-16" style={origin}>
            <circle
              cx="200"
              cy="200"
              r="135"
              fill="none"
              stroke="rgba(18,184,134,0.32)"
              strokeWidth="1.5"
              strokeDasharray="2 6"
            />
          </g>
          {/* Anéis sólidos suaves */}
          <circle cx="200" cy="200" r="110" fill="none" stroke="rgba(15,110,86,0.12)" />
          <circle cx="200" cy="200" r="78" fill="none" stroke="rgba(15,110,86,0.1)" />
          {/* Mira / crosshair */}
          <g stroke="rgba(18,184,134,0.45)" strokeWidth="1.5">
            <line x1="200" y1="14" x2="200" y2="54" />
            <line x1="200" y1="346" x2="200" y2="386" />
            <line x1="14" y1="200" x2="54" y2="200" />
            <line x1="346" y1="200" x2="386" y2="200" />
          </g>
          {/* Núcleo pulsante */}
          <circle cx="200" cy="200" r="48" fill="url(#hudCore)" className="animate-ring-breathe" />
        </svg>
      </div>

      {/* Vinheta branca para legibilidade */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_40%,transparent_45%,rgba(255,255,255,0.5)_100%)]" />
    </div>
  );
}
