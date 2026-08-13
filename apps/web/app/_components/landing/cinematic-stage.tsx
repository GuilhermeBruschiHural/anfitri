'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';

/**
 * Palco cinematográfico da landing (tema CLARO): a câmera, em nível dos olhos,
 * percorre a PLANTA REAL de um apartamento — entra pela porta, anda pelo corredor
 * e chega na sala. Ao chegar na sala, emerge uma malha de REDE NEURAL (tons claros)
 * por onde aparecem as informações da ImobIA.
 *
 * Dirigido por GSAP ScrollTrigger (pin + scrub): o scroll vira `progress` 0→1; um
 * loop lê o progresso e move a câmera pela spline + desenha a rede neural. Respeita
 * prefers-reduced-motion / mobile / sem WebGL (fallback estático). §2.1.
 */

const GREEN = 0x12b886;

const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type Node = { x: number; y: number; vx: number; vy: number };

export function CinematicStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const neuralRef = useRef<HTMLCanvasElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const glCanvas = glRef.current;
    const neuralCanvas = neuralRef.current;
    if (!stage || !glCanvas || !neuralCanvas) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia('(max-width: 767px)').matches;
    const state = { progress: 0 };

    // ---- Three.js: planta do apartamento (tema claro) ----
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true });
    } catch {
      renderer = null;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f6f5);
    scene.fog = new THREE.FogExp2(0xf3f6f5, 0.018);
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 120);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
      disposables.push(x);
      return x;
    };

    const wallMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }));
    const floorMat = track(new THREE.MeshStandardMaterial({ color: 0xece5d8, roughness: 1 }));
    const softMat = track(new THREE.MeshStandardMaterial({ color: 0xd9d3c7, roughness: 1 }));
    const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6 }));
    const greenMat = track(new THREE.MeshStandardMaterial({ color: GREEN, roughness: 0.9 }));

    const WALL_H = 2.7;
    // Segmento de parede entre dois pontos (x,z) — extrudado até WALL_H.
    const wall = (x1: number, z1: number, x2: number, z2: number, thick = 0.18) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const geo = track(new THREE.BoxGeometry(len, WALL_H, thick));
      const m = new THREE.Mesh(geo, wallMat);
      m.position.set((x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2);
      m.rotation.y = -Math.atan2(dz, dx);
      scene.add(m);
    };

    // Piso
    const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(30, 34)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -2);
    scene.add(floor);

    // Perímetro (porta de entrada = vão em x∈[-1,1] na frente z=+6)
    wall(-6, 6, -1, 6); // frente esquerda
    wall(1, 6, 6, 6); // frente direita
    wall(6, 6, 6, -10); // direita
    wall(6, -10, -6, -10); // fundo
    wall(-6, -10, -6, 6); // esquerda

    // Quartos laterais (paredes internas com vão de porta) → dá a sensação de planta real
    wall(2.6, 6, 2.6, 5); // suíte dir (parede + porta em z 3.5..5)
    wall(2.6, 3.5, 2.6, -3);
    wall(-2.6, 6, -2.6, 5); // quarto esq
    wall(-2.6, 3.5, -2.6, -3);
    // Divisória sala (z=-3) com vão central para a sala
    wall(-6, -3, -1.6, -3);
    wall(1.6, -3, 6, -3);

    // Móveis da SALA (z de -3 a -10) — sela o "cheguei na sala"
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(6, 4)), greenMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.02, -7);
    (rug.material as THREE.Material).transparent = true;
    (rug.material as THREE.Material).opacity = 0.18;
    scene.add(rug);
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      scene.add(m);
    };
    box(3.4, 0.8, 1.1, 0, 0.4, -9.2, softMat); // sofá
    box(3.4, 0.5, 0.4, 0, 0.9, -9.75, softMat); // encosto
    box(1.4, 0.45, 0.7, 0, 0.22, -6.4, softMat); // mesa de centro
    box(2.6, 1.4, 0.12, 0, 1.3, -3.05, darkMat); // TV na divisória
    box(0.9, 2.0, 0.12, 4.6, 1.1, -9.9, greenMat); // painel/quadro (acento verde)

    // Luz (clara, suave)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe7e3, 1.15));
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(4, 10, 6);
    scene.add(dir);

    // Caminho da câmera (spline): fora → porta → corredor → sala
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.6, 15),
      new THREE.Vector3(0, 1.6, 6),
      new THREE.Vector3(0, 1.6, 1.5),
      new THREE.Vector3(0, 1.6, -3),
      new THREE.Vector3(0, 1.55, -6.2),
    ]);
    const SALA = new THREE.Vector3(0, 1.1, -9.4);

    let mouseX = 0;
    let mouseY = 0;
    const onMouse = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    // ---- Rede neural (2D, tons claros) ----
    const nctx = neuralCanvas.getContext('2d');
    let nodes: Node[] = [];
    const NODE_COUNT = small ? 26 : 46;
    const setupNeural = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      neuralCanvas.width = w;
      neuralCanvas.height = h;
      nodes = new Array(NODE_COUNT).fill(0).map(() => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
      }));
    };

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (renderer) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      setupNeural();
    };
    resize();
    window.addEventListener('resize', resize);
    if (!reduce && !small) window.addEventListener('mousemove', onMouse);

    const setStyle = (el: HTMLElement | null, opacity: number, y: number) => {
      if (!el) return;
      el.style.opacity = String(opacity);
      el.style.transform = `translate3d(0, ${y}px, 0)`;
      el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    };

    const tmpLook = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();

    const render = () => {
      const p = state.progress;
      const t = easeInOut(seg(p, 0.08, 0.8)); // andando pela planta
      const arrived = easeInOut(seg(p, 0.6, 0.9)); // chegando/na sala

      path.getPoint(t, tmpPos);
      camera.position.copy(tmpPos);
      camera.position.x += (reduce ? 0 : mouseX * 0.5) * (1 - arrived);

      // Olha adiante no caminho; ao chegar, foca a sala.
      path.getPoint(Math.min(t + 0.06, 1), tmpLook);
      tmpLook.lerp(SALA, arrived);
      tmpLook.y += reduce ? 0 : mouseY * 0.3;
      camera.lookAt(tmpLook);

      if (renderer) renderer.render(scene, camera);

      // Rede neural
      const neural = easeInOut(seg(p, 0.6, 0.82));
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
                const alpha = (1 - d / maxDist) * 0.5 * neural;
                nctx.strokeStyle = `rgba(18, 184, 134, ${alpha})`;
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

      // Overlays
      setStyle(washRef.current, neural * 0.82, 0);
      setStyle(heroRef.current, 1 - easeInOut(seg(p, 0.02, 0.14)), -easeInOut(seg(p, 0.02, 0.14)) * 36);
      setStyle(hintRef.current, (1 - easeInOut(seg(p, 0.02, 0.12))) * (1 - arrived), 0);
      setStyle(revealRef.current, easeInOut(seg(p, 0.68, 0.9)), (1 - easeInOut(seg(p, 0.68, 0.9))) * 26);
    };

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e?.isIntersecting ?? true), {
      rootMargin: '120px',
    });
    io.observe(stage);

    // ---- fallback estático ----
    if (reduce || !renderer) {
      state.progress = 0.72;
      render();
      setStyle(heroRef.current, 1, 0);
      setStyle(revealRef.current, 1, 0);
      setStyle(hintRef.current, 0, 0);
      return () => {
        window.removeEventListener('resize', resize);
        io.disconnect();
        renderer?.dispose();
        disposables.forEach((d) => d.dispose());
      };
    }

    // ---- ScrollTrigger ----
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
      window.removeEventListener('mousemove', onMouse);
      io.disconnect();
      st.kill();
      renderer?.dispose();
      disposables.forEach((d) => d.dispose());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={stageRef} className="relative h-screen w-full overflow-hidden bg-[#f3f6f5]">
      <canvas ref={glRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={neuralRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      {/* Clareia o fundo quando a rede neural surge, p/ legibilidade do texto */}
      <div
        ref={washRef}
        className="pointer-events-none absolute inset-0 opacity-0 [background:radial-gradient(ellipse_70%_60%_at_50%_50%,rgba(243,246,245,0.92),rgba(243,246,245,0.55))]"
      />

      {/* Herói */}
      <div
        ref={heroRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center will-change-transform"
      >
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/70 px-4 py-1.5 text-xs font-medium text-brand backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-accent" />
          Atende • Qualifica • Agenda — 24/7
        </span>
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl md:text-7xl">
          Entre no imóvel.
          <br />
          <span className="text-gradient-brand">A IA cuida do resto.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base text-slate-600 sm:text-lg">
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

      {/* Revelação (emerge na sala, sobre a rede neural) */}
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
              className="flex items-start gap-2 rounded-lg border border-brand/15 bg-white/70 px-3 py-2 text-sm text-slate-700 backdrop-blur"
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
