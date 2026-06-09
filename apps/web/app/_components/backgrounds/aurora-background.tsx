/** Fundo "aurora": mesh de gradientes verdes em movimento + grade sutil. */
export function AuroraBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-white" />

      {/* Blobs de aurora */}
      <div className="aurora-blob absolute -left-20 top-[-10%] h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(18,184,134,0.28),transparent_65%)] blur-3xl" />
      <div
        className="aurora-blob absolute right-[-8%] top-[6%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(15,110,86,0.24),transparent_65%)] blur-3xl"
        style={{ animationDelay: '4s' }}
      />
      <div
        className="aurora-blob absolute left-1/3 top-[24%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(61,245,192,0.22),transparent_65%)] blur-3xl"
        style={{ animationDelay: '8s' }}
      />

      {/* Grade fina */}
      <div className="tech-grid absolute inset-0 opacity-70" />

      {/* Pontos flutuantes */}
      <div className="animate-float absolute left-[18%] top-[28%] h-2 w-2 rounded-full bg-brand-accent/50 blur-[1px]" />
      <div
        className="animate-float absolute right-[24%] top-[20%] h-1.5 w-1.5 rounded-full bg-brand/40 blur-[1px]"
        style={{ animationDelay: '2s' }}
      />
      <div
        className="animate-float absolute left-[60%] top-[40%] h-2.5 w-2.5 rounded-full bg-brand-glow/40 blur-[1px]"
        style={{ animationDelay: '3.5s' }}
      />

      {/* Suaviza o topo para o conteúdo respirar */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_38%,transparent_40%,rgba(255,255,255,0.6)_100%)]" />
    </div>
  );
}
