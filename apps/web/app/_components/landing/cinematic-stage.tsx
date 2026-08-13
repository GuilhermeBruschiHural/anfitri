'use client';

import { type Ref, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Palco cinematográfico da landing (tema CLARO): uma PLANTA ARQUITETÔNICA real do
 * apartamento (desenho técnico minimalista — paredes, portas, mobília, legendas).
 * Conforme o scroll, a "câmera" faz zoom/pan da porta de entrada até a SALA (um
 * ponto percorre o trajeto), e ao chegar surge uma REDE NEURAL (tons claros) por
 * onde aparecem as informações da ImobIA.
 *
 * Dirigido por GSAP ScrollTrigger (pin + scrub) → progress 0→1; um loop lê o
 * progresso e anima o viewBox do SVG + o ponto + a rede neural. Sem WebGL (leve,
 * determinístico). Respeita prefers-reduced-motion / mobile. §2.1.
 */

const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Node = { x: number; y: number; vx: number; vy: number };
type Pt = { x: number; y: number };

// Trajeto do "andar": porta de entrada → hall → centro da sala.
const WALK: Pt[] = [
  { x: 480, y: 636 },
  { x: 480, y: 520 },
  { x: 480, y: 300 },
];
const posAlong = (t: number): Pt => {
  const total = WALK.length - 1;
  const f = Math.min(0.9999, Math.max(0, t)) * total;
  const i = Math.floor(f);
  const a = WALK[i]!;
  const b = WALK[i + 1] ?? a;
  const k = f - i;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
};

const FULL_VB: [number, number, number, number] = [0, 0, 960, 660];
const SALA_VB: [number, number, number, number] = [250, 120, 470, 323];

export function CinematicStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const salaHiRef = useRef<SVGRectElement>(null);
  const avatarRef = useRef<SVGGElement>(null);
  const neuralRef = useRef<HTMLCanvasElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    const neuralCanvas = neuralRef.current;
    if (!stage || !svg || !neuralCanvas) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia('(max-width: 767px)').matches;
    const state = { progress: 0 };

    // ---- rede neural (2D, tons claros) ----
    const nctx = neuralCanvas.getContext('2d');
    let nodes: Node[] = [];
    const NODE_COUNT = small ? 24 : 44;
    const setupNeural = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      neuralCanvas.width = w;
      neuralCanvas.height = h;
      nodes = new Array(NODE_COUNT).fill(0).map(() => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
      }));
    };
    const resize = () => setupNeural();
    resize();
    window.addEventListener('resize', resize);

    const setStyle = (el: HTMLElement | null, opacity: number, y: number) => {
      if (!el) return;
      el.style.opacity = String(opacity);
      el.style.transform = `translate3d(0, ${y}px, 0)`;
      el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    };

    const render = () => {
      const p = state.progress;
      const move = easeInOut(seg(p, 0.1, 0.78));
      const arrived = easeInOut(seg(p, 0.6, 0.88));

      // Zoom/pan da planta (anima o viewBox) da visão geral até a sala.
      const vb = FULL_VB.map((v, i) => lerp(v, SALA_VB[i]!, move));
      svg.setAttribute('viewBox', `${vb[0]} ${vb[1]} ${vb[2]} ${vb[3]}`);

      // Ponto "andando" pelo trajeto.
      const pos = posAlong(easeInOut(seg(p, 0.14, 0.78)));
      if (avatarRef.current) avatarRef.current.setAttribute('transform', `translate(${pos.x} ${pos.y})`);

      // Destaque da sala.
      if (salaHiRef.current) salaHiRef.current.setAttribute('opacity', String(arrived * 0.14));

      // Rede neural
      const neural = easeInOut(seg(p, 0.62, 0.85));
      if (nctx) {
        nctx.clearRect(0, 0, neuralCanvas.width, neuralCanvas.height);
        if (neural > 0.01) {
          const w = neuralCanvas.width;
          const h = neuralCanvas.height;
          const maxDist = small ? 150 : 200;
          for (const n of nodes) {
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > w) n.vx *= -1;
            if (n.y < 0 || n.y > h) n.vy *= -1;
          }
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              const a = nodes[i]!;
              const b = nodes[j]!;
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              if (d < maxDist) {
                nctx.strokeStyle = `rgba(18, 184, 134, ${(1 - d / maxDist) * 0.45 * neural})`;
                nctx.lineWidth = 1;
                nctx.beginPath();
                nctx.moveTo(a.x, a.y);
                nctx.lineTo(b.x, b.y);
                nctx.stroke();
              }
            }
          }
          for (const n of nodes) {
            nctx.fillStyle = `rgba(15, 110, 86, ${0.7 * neural})`;
            nctx.beginPath();
            nctx.arc(n.x, n.y, 2.4, 0, Math.PI * 2);
            nctx.fill();
          }
        }
      }

      setStyle(washRef.current, neural * 0.85, 0);
      setStyle(heroRef.current, 1 - easeInOut(seg(p, 0.02, 0.14)), -easeInOut(seg(p, 0.02, 0.14)) * 34);
      setStyle(hintRef.current, (1 - easeInOut(seg(p, 0.02, 0.12))) * (1 - arrived), 0);
      setStyle(revealRef.current, easeInOut(seg(p, 0.68, 0.9)), (1 - easeInOut(seg(p, 0.68, 0.9))) * 26);
    };

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e?.isIntersecting ?? true), {
      rootMargin: '120px',
    });
    io.observe(stage);

    if (reduce) {
      state.progress = 0.74;
      render();
      setStyle(heroRef.current, 1, 0);
      setStyle(revealRef.current, 1, 0);
      setStyle(hintRef.current, 0, 0);
      return () => {
        window.removeEventListener('resize', resize);
        io.disconnect();
      };
    }

    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: '+=460%',
      pin: true,
      scrub: 1,
      onUpdate: (self) => (state.progress = self.progress),
      onToggle: (self) => (visible = self.isActive),
    });

    const loop = () => {
      if (visible) render();
      raf = requestAnimationFrame(loop);
    };
    render();
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      io.disconnect();
      st.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={stageRef} className="relative h-screen w-full overflow-hidden bg-[#f3f6f5]">
      {/* Planta arquitetônica (SVG) */}
      <svg
        ref={svgRef}
        viewBox="0 0 960 660"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <FloorPlan salaHiRef={salaHiRef} avatarRef={avatarRef} />
      </svg>

      {/* Rede neural + wash */}
      <canvas ref={neuralRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div
        ref={washRef}
        className="pointer-events-none absolute inset-0 opacity-0 [background:radial-gradient(ellipse_72%_62%_at_50%_50%,rgba(243,246,245,0.94),rgba(243,246,245,0.6))]"
      />

      {/* Herói */}
      <div
        ref={heroRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center will-change-transform"
      >
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/80 px-4 py-1.5 text-xs font-medium text-brand backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-accent" />
          Atende • Qualifica • Agenda — 24/7
        </span>
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl md:text-7xl">
          Entre no imóvel.
          <br />
          <span className="text-gradient-brand">A IA cuida do resto.</span>
        </h1>
        <p className="mt-6 max-w-xl rounded-2xl bg-white/60 px-4 py-2 text-base text-slate-600 backdrop-blur sm:text-lg">
          Role para percorrer o apartamento. A ImobIA conversa no WhatsApp, qualifica em escala e
          agenda visitas — enquanto você fecha negócio.
        </p>
      </div>

      {/* Dica de scroll */}
      <div
        ref={hintRef}
        className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 text-center text-xs text-brand/70"
      >
        <span className="mx-auto mb-2 block h-8 w-5 rounded-full border border-brand/40">
          <span className="mx-auto mt-1.5 block h-1.5 w-1 animate-bounce rounded-full bg-brand" />
        </span>
        role para entrar
      </div>

      {/* Revelação (na sala, sobre a rede neural) */}
      <div
        ref={revealRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center opacity-0 will-change-transform"
      >
        <span className="mb-4 font-mono text-xs tracking-widest text-brand">
          &gt; a inteligência que atende por você
        </span>
        <h2 className="font-display text-3xl font-bold leading-tight text-slate-900 sm:text-5xl">
          Um SDR incansável,
          <br />
          <span className="text-gradient-brand">dentro do seu WhatsApp.</span>
        </h2>
        <ul className="mt-8 grid max-w-2xl gap-2 text-left sm:grid-cols-2">
          {[
            'Atende 24/7 — texto, áudio e imagem',
            'Qualifica e dá score a cada lead',
            'Recomenda imóveis da sua base',
            'Pré-agenda visitas e reengaja frios',
          ].map((f) => (
            <li
              key={f}
              className="flex items-start gap-2 rounded-lg border border-brand/15 bg-white/80 px-3 py-2 text-sm text-slate-700 backdrop-blur"
            >
              <span className="text-brand">▹</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Planta arquitetônica minimalista (desenho técnico) de um apê de 2 quartos:
 * paredes, vãos de porta com arco de giro, mobília e legendas. Estilo blueprint
 * claro (papel branco, linhas slate, acento verde no trajeto/sala).
 */
function FloorPlan({
  salaHiRef,
  avatarRef,
}: {
  salaHiRef: Ref<SVGRectElement>;
  avatarRef: Ref<SVGGElement>;
}) {
  const rooms: { name: string; x: number; y: number; w: number; h: number }[] = [
    { name: 'VARANDA', x: 300, y: 20, w: 360, h: 90 },
    { name: 'SALA DE ESTAR / JANTAR', x: 300, y: 110, w: 360, h: 330 },
    { name: 'COZINHA', x: 20, y: 110, w: 280, h: 330 },
    { name: 'ÁREA', x: 20, y: 440, w: 280, h: 180 },
    { name: 'HALL', x: 300, y: 440, w: 360, h: 180 },
    { name: 'SUÍTE', x: 660, y: 110, w: 280, h: 220 },
    { name: 'BANHO', x: 660, y: 330, w: 280, h: 110 },
    { name: 'QUARTO', x: 660, y: 440, w: 280, h: 180 },
  ];

  const WALL = '#334155';
  const FURN = '#94a3b8';
  const PAPER = '#ffffff';

  // Vãos de porta: apaga a parede (retângulo cor do papel) + arco de giro.
  const doorErase: { x: number; y: number; w: number; h: number }[] = [
    { x: 440, y: 614, w: 80, h: 12 }, // entrada (parede de baixo do hall)
    { x: 440, y: 434, w: 80, h: 12 }, // hall ↔ sala
    { x: 430, y: 104, w: 100, h: 12 }, // sala ↔ varanda (correr)
    { x: 294, y: 210, w: 12, h: 80 }, // sala ↔ cozinha
    { x: 654, y: 170, w: 12, h: 70 }, // sala ↔ suíte
    { x: 654, y: 470, w: 12, h: 70 }, // sala ↔ quarto
    { x: 740, y: 324, w: 60, h: 12 }, // suíte ↔ banho
    { x: 90, y: 434, w: 80, h: 12 }, // cozinha ↔ área
  ];

  return (
    <>
      {/* papel */}
      <rect x={0} y={0} width={960} height={660} fill="#f3f6f5" />
      <rect x={20} y={20} width={920} height={600} fill={PAPER} />

      {/* destaque da sala (fade-in ao chegar) */}
      <rect ref={salaHiRef} x={300} y={110} width={360} height={330} fill="#12b886" opacity={0} />

      {/* paredes (cômodos) */}
      <g stroke={WALL} strokeWidth={2.5} fill="none" strokeLinejoin="round">
        {rooms.map((r) => (
          <rect key={r.name} x={r.x} y={r.y} width={r.w} height={r.h} />
        ))}
      </g>

      {/* vãos de porta (apaga a parede) */}
      <g>
        {doorErase.map((d, i) => (
          <rect key={i} x={d.x} y={d.y} width={d.w} height={d.h} fill={PAPER} />
        ))}
      </g>
      {/* arcos de giro das portas */}
      <g stroke={FURN} strokeWidth={1.2} fill="none">
        <path d="M440 620 A80 80 0 0 1 520 620" />
        <path d="M440 440 A80 80 0 0 0 520 440" />
        <path d="M300 210 A80 80 0 0 1 300 290" />
        <path d="M660 170 A70 70 0 0 0 660 240" />
        <path d="M660 470 A70 70 0 0 0 660 540" />
      </g>

      {/* mobília (linhas leves) */}
      <g stroke={FURN} strokeWidth={1.6} fill="none" strokeLinejoin="round">
        {/* sofá da sala */}
        <rect x={330} y={340} width={170} height={58} rx={8} />
        <line x1={330} y1={360} x2={500} y2={360} />
        {/* mesa de centro */}
        <rect x={378} y={286} width={74} height={38} rx={4} />
        {/* TV (parede da varanda) */}
        <rect x={396} y={120} width={90} height={8} fill={FURN} />
        {/* mesa de jantar + cadeiras */}
        <rect x={540} y={180} width={92} height={70} rx={4} />
        <circle cx={556} cy={168} r={10} />
        <circle cx={600} cy={168} r={10} />
        <circle cx={556} cy={262} r={10} />
        <circle cx={600} cy={262} r={10} />
        {/* cozinha: bancada em L + fogão */}
        <path d="M34 124 L34 300 L120 300" />
        <line x1={70} y1={150} x2={70} y2={230} />
        <rect x={40} y={150} width={40} height={40} />
        {/* suíte: cama + criados */}
        <rect x={700} y={140} width={140} height={100} rx={4} />
        <line x1={700} y1={170} x2={840} y2={170} />
        <rect x={676} y={140} width={18} height={30} />
        {/* quarto: cama */}
        <rect x={700} y={470} width={130} height={95} rx={4} />
        <line x1={700} y1={498} x2={830} y2={498} />
        {/* banho: box + louças */}
        <circle cx={700} cy={370} r={14} />
        <rect x={860} y={350} width={40} height={70} rx={4} />
      </g>

      {/* legendas dos cômodos */}
      <g fill="#64748b" fontSize={13} fontFamily="ui-sans-serif, system-ui" letterSpacing={1.5} textAnchor="middle">
        {rooms.map((r) => (
          <text key={r.name} x={r.x + r.w / 2} y={r.y + 24}>
            {r.name}
          </text>
        ))}
      </g>

      {/* trajeto (porta → sala) */}
      <polyline
        points="480,636 480,520 480,300"
        fill="none"
        stroke="#12b886"
        strokeWidth={2.5}
        strokeDasharray="6 7"
        strokeLinecap="round"
        opacity={0.7}
      />

      {/* ponto "andando" */}
      <g ref={avatarRef} transform="translate(480 636)">
        <circle r={13} fill="#12b886" opacity={0.18} />
        <circle r={6} fill="#0f6e56" />
      </g>
    </>
  );
}
