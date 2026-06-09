'use client';

import { useEffect, useRef } from 'react';

type Node = { x: number; y: number; vx: number; vy: number };

/**
 * Fundo tecnológico (estilo HUD/Jarvis) em branco + verde:
 * - grade de perspectiva sutil
 * - anéis de HUD girando
 * - "blobs" de brilho flutuando
 * - rede neural de partículas desenhada em canvas
 *
 * Tudo decorativo (pointer-events-none) e respeitando prefers-reduced-motion.
 */
export function TechBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    let frame = 0;
    const LINK_DIST = 130;

    const seed = () => {
      const target = Math.min(80, Math.max(28, Math.floor((width * height) / 22000)));
      nodes = Array.from({ length: target }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      }

      // Linhas entre nós próximos
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]!;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK_DIST) {
            const alpha = (1 - dist / LINK_DIST) * 0.32;
            ctx.strokeStyle = `rgba(18, 184, 134, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Nós
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(15, 110, 86, 0.55)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduceMotion) frame = requestAnimationFrame(draw);
    };

    resize();
    draw();

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Lavagem de gradiente claro -> verde muito suave */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(18,184,134,0.10),transparent_60%),radial-gradient(ellipse_60%_50%_at_85%_20%,rgba(15,110,86,0.08),transparent_55%)]" />

      {/* Grade de perspectiva */}
      <div className="tech-grid absolute inset-0" />

      {/* Anéis de HUD */}
      <div className="absolute left-1/2 top-[24%] h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2">
        <div className="hud-ring animate-spin-slow absolute inset-0" />
        <div className="hud-ring-soft absolute inset-10" />
        <div className="hud-ring animate-spin-slow-reverse absolute inset-24 opacity-70" />
        <div className="hud-ring-soft absolute inset-40" />
        <div className="animate-pulse-glow absolute inset-[42%] rounded-full bg-[radial-gradient(circle,rgba(61,245,192,0.6),transparent_70%)] blur-md" />
      </div>

      {/* Blobs de brilho */}
      <div className="animate-float absolute -left-10 top-40 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(18,184,134,0.16),transparent_70%)] blur-2xl" />
      <div
        className="animate-float absolute right-0 top-10 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(15,110,86,0.14),transparent_70%)] blur-2xl"
        style={{ animationDelay: '1.6s' }}
      />

      {/* Rede neural */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Scanline */}
      <div className="scanline absolute inset-x-0 top-0 h-24 bg-[linear-gradient(to_bottom,transparent,rgba(61,245,192,0.10),transparent)]" />

      {/* Vinheta branca pra manter legibilidade do conteúdo */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_40%,transparent_40%,rgba(255,255,255,0.55)_100%)]" />
    </div>
  );
}
