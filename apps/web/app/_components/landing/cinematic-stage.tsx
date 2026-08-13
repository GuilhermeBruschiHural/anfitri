'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';

/**
 * Palco cinematográfico da landing: uma cena 3D (apartamento em wireframe verde,
 * traços tipo Matrix) que o visitante "atravessa" conforme rola o scroll, dissolvendo
 * numa chuva de código Matrix por onde emergem as informações da ImobIA.
 *
 * Dirigido por GSAP ScrollTrigger (pin + scrub): o scroll vira um `progress` 0→1;
 * um loop de render lê esse progresso e desenha a cena + o Matrix. Respeita
 * prefers-reduced-motion e telas pequenas / sem WebGL (fallback estático). §2.1.
 */

const BRAND_GLOW = 0x3df5c0;
const BRAND = 0x12b886;
const KATAKANA = 'アカサタナハマヤラワ0123456789ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ<>[]/\\=+*';

// Suaviza um trecho [a,b] do progresso global para 0→1.
const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function CinematicStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const matrixRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const glCanvas = glRef.current;
    const matrixCanvas = matrixRef.current;
    if (!stage || !glCanvas || !matrixCanvas) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia('(max-width: 767px)').matches;
    // Estado compartilhado — o ScrollTrigger escreve `progress`; o loop lê e desenha.
    const state = { progress: 0 };

    // ---- Three.js (apartamento wireframe) ----
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true });
    } catch {
      renderer = null; // sem WebGL → cai no fallback (só Matrix/estático)
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02120d, 0.03);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 200);

    const room = new THREE.Group();
    scene.add(room);

    const lineMat = new THREE.LineBasicMaterial({ color: BRAND_GLOW, transparent: true, opacity: 0.9 });
    const dimMat = new THREE.LineBasicMaterial({ color: BRAND, transparent: true, opacity: 0.5 });

    const addWire = (geo: THREE.BufferGeometry, mat: THREE.LineBasicMaterial, x = 0, y = 0, z = 0) => {
      const seg2 = new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat);
      seg2.position.set(x, y, z);
      room.add(seg2);
      geo.dispose();
      return seg2;
    };

    // Casca do apartamento + móveis, tudo em wireframe.
    addWire(new THREE.BoxGeometry(16, 9, 26), lineMat, 0, 0.5, 0); // paredes
    addWire(new THREE.BoxGeometry(3, 6, 0.2), lineMat, 0, -1, 13); // vão da porta (frente)
    addWire(new THREE.BoxGeometry(6, 2, 2.4), dimMat, -4, -3, 2); // sofá
    addWire(new THREE.BoxGeometry(2.4, 1, 1.4), dimMat, -4, -3.6, -1); // mesa de centro
    addWire(new THREE.BoxGeometry(5, 1.4, 3.4), dimMat, 4.5, -3.3, -7); // cama
    addWire(new THREE.BoxGeometry(3, 4, 0.3), dimMat, 5.5, -1.5, -12.8); // janela ao fundo
    const grid = new THREE.GridHelper(60, 60, BRAND_GLOW, BRAND);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.28;
    grid.position.y = -4.5;
    room.add(grid);

    const mats: THREE.LineBasicMaterial[] = [lineMat, dimMat];
    let mouseX = 0;
    let mouseY = 0;
    const onMouse = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    // ---- Matrix rain (2D) ----
    const mctx = matrixCanvas.getContext('2d');
    let drops: number[] = [];
    const fontSize = small ? 14 : 18;
    const setupMatrix = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      matrixCanvas.width = w;
      matrixCanvas.height = h;
      drops = new Array(Math.ceil(w / fontSize)).fill(0).map(() => Math.random() * -50);
    };

    // ---- resize ----
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (renderer) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      setupMatrix();
    };
    resize();
    window.addEventListener('resize', resize);
    if (!reduce && !small) window.addEventListener('mousemove', onMouse);

    // ---- overlays (texto) ----
    const setStyle = (el: HTMLElement | null, opacity: number, y: number, scale = 1) => {
      if (!el) return;
      el.style.opacity = String(opacity);
      el.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
      el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    };

    // ---- loop de render ----
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e?.isIntersecting ?? true), {
      rootMargin: '100px',
    });
    io.observe(stage);

    const render = () => {
      const p = state.progress;

      // Câmera: fora → entra pela porta (0→0.55), avança no Matrix (0.55→1).
      const enter = easeInOut(seg(p, 0, 0.55));
      const deep = easeInOut(seg(p, 0.55, 1));
      camera.position.z = 34 - enter * 33 - deep * 8;
      camera.position.y = 0.6 + deep * 2.2;
      camera.position.x = (reduce ? 0 : mouseX * 1.6) * (1 - deep);
      camera.lookAt(0, deep * 1.5, -6);
      room.rotation.y = (reduce ? 0 : mouseX * 0.05) + p * 0.12;
      room.rotation.x = reduce ? 0 : mouseY * 0.03;

      // Wireframe some conforme entra no Matrix; Matrix aparece.
      const wire = 1 - easeInOut(seg(p, 0.5, 0.85));
      const matrixOpacity = easeInOut(seg(p, 0.52, 0.8));
      for (const mm of mats) mm.opacity = mm === lineMat ? 0.9 * wire : 0.5 * wire;
      (grid.material as THREE.Material).opacity = 0.28 * wire;

      if (renderer) renderer.render(scene, camera);

      // Matrix rain
      if (mctx) {
        if (matrixOpacity < 0.01) {
          mctx.clearRect(0, 0, matrixCanvas.width, matrixCanvas.height);
        } else {
          mctx.fillStyle = 'rgba(2, 12, 9, 0.12)';
          mctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
          mctx.globalAlpha = matrixOpacity;
          mctx.font = `${fontSize}px monospace`;
          for (let i = 0; i < drops.length; i++) {
            const ch = KATAKANA[Math.floor(Math.random() * KATAKANA.length)]!;
            const x = i * fontSize;
            const y = drops[i]! * fontSize;
            mctx.fillStyle = Math.random() > 0.975 ? '#eafff7' : '#3df5c0';
            mctx.fillText(ch, x, y);
            if (y > matrixCanvas.height && Math.random() > 0.975) drops[i] = 0;
            drops[i] = drops[i]! + 1;
          }
          mctx.globalAlpha = 1;
        }
      }

      // Overlays de texto
      setStyle(heroRef.current, 1 - easeInOut(seg(p, 0.02, 0.16)), -easeInOut(seg(p, 0.02, 0.16)) * 40);
      setStyle(hintRef.current, (1 - easeInOut(seg(p, 0.02, 0.12))) * (1 - deep), 0);
      setStyle(
        revealRef.current,
        easeInOut(seg(p, 0.66, 0.82)),
        (1 - easeInOut(seg(p, 0.66, 0.82))) * 30,
      );
    };

    // ---- fallback estático (reduced-motion / mobile / sem WebGL) ----
    if (reduce || !renderer) {
      // Mostra herói e a revelação sem o loop pesado.
      setStyle(heroRef.current, 1, 0);
      setStyle(revealRef.current, 1, 0);
      setStyle(hintRef.current, 0, 0);
      if (renderer) {
        state.progress = 0.25;
        renderer.render(scene, camera);
      }
      return () => {
        window.removeEventListener('resize', resize);
        io.disconnect();
        renderer?.dispose();
      };
    }

    // ---- ScrollTrigger (pin + scrub) ----
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: '+=420%',
      pin: true,
      scrub: 1,
      onUpdate: (self) => {
        state.progress = self.progress;
      },
      onToggle: (self) => {
        visible = self.isActive;
      },
    });

    const loop = () => {
      if (visible) render();
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
      io.disconnect();
      st.kill();
      renderer?.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.LineSegments) {
          o.geometry.dispose();
        }
      });
      lineMat.dispose();
      dimMat.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={stageRef} className="relative h-screen w-full overflow-hidden bg-[#02120d]">
      {/* Camadas de canvas (3D + matrix) */}
      <canvas ref={glRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={matrixRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_40%,transparent,rgba(2,12,9,0.65))]" />

      {/* Herói */}
      <div
        ref={heroRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center will-change-transform"
      >
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-glow/30 bg-white/5 px-4 py-1.5 text-xs font-medium text-brand-glow backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-glow" />
          Atende • Qualifica • Agenda — 24/7
        </span>
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl md:text-7xl">
          A visita do corretor,
          <br />
          <span className="text-gradient-brand">reinventada por IA.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base text-slate-300 sm:text-lg">
          Role para entrar. A ImobIA conversa no WhatsApp, qualifica em escala e agenda visitas —
          enquanto você fecha negócio.
        </p>
      </div>

      {/* Dica de scroll */}
      <div
        ref={hintRef}
        className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 text-center text-xs text-brand-glow/70"
      >
        <span className="mx-auto mb-2 block h-8 w-5 rounded-full border border-brand-glow/40">
          <span className="mx-auto mt-1.5 block h-1.5 w-1 animate-bounce rounded-full bg-brand-glow" />
        </span>
        role para entrar
      </div>

      {/* Revelação (emerge do Matrix) */}
      <div
        ref={revealRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center opacity-0 will-change-transform"
      >
        <span className="mb-4 font-mono text-xs tracking-widest text-brand-glow/80">
          &gt; INICIANDO_IMOBIA…
        </span>
        <h2 className="font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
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
              className="flex items-start gap-2 rounded-lg border border-brand-glow/15 bg-white/[0.03] px-3 py-2 font-mono text-sm text-slate-200 backdrop-blur"
            >
              <span className="text-brand-glow">▹</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
