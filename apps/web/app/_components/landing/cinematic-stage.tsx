'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Palco cinematográfico da landing (tema CLARO): carrega um MODELO 3D REAL de
 * apartamento (GLB) e, conforme o scroll, a câmera "anda" pela porta até a sala.
 * Ao chegar, emerge uma REDE NEURAL (tons claros) por onde aparecem as infos da
 * ImobIA.
 *
 * O modelo deve ficar em: apps/web/public/models/apartment.glb
 * Se não existir, o palco não quebra — mostra o herói sobre fundo claro (a câmera
 * 3D entra assim que o arquivo for adicionado). O trajeto da câmera é derivado do
 * bounding box do modelo e depois afinado (constantes PATH_* abaixo). §2.1 / ADR-0005.
 */

const MODEL_URL = '/models/apartment.glb';

// Trajeto da câmera como fração do tamanho do modelo (afinável com o modelo real).
const PATH = {
  eyeY: 1.6, // altura dos olhos (m) — ajustar à escala do modelo
  startZ: 0.8, // início (fora/porta): fração da profundidade
  endZ: -0.12, // fim (dentro/sala)
  lookZ: -0.55, // ponto pra onde olha
};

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
    let cancelled = false;

    // ---- Three.js ----
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
    } catch {
      renderer = null;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f6f5);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 500);
    camera.position.set(0, PATH.eyeY, 8);

    // Iluminação PBR agradável (sem precisar de HDRI): RoomEnvironment.
    if (renderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    }
    scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe7e3, 0.9));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(5, 12, 8);
    scene.add(dir);

    // Estado da cena (preenchido ao carregar o modelo).
    const startPos = new THREE.Vector3(0, PATH.eyeY, 8);
    const endPos = new THREE.Vector3(0, PATH.eyeY, 0);
    const lookAt = new THREE.Vector3(0, PATH.eyeY, -4);
    let modelReady = false;

    const loader = new GLTFLoader();
    loader.load(
      MODEL_URL,
      (gltf) => {
        if (cancelled) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        // Centraliza no plano XZ e apoia no piso (y=0).
        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= box.min.y;
        scene.add(model);

        const depth = size.z || 8;
        startPos.set(0, PATH.eyeY, depth * PATH.startZ);
        endPos.set(0, PATH.eyeY, depth * PATH.endZ);
        lookAt.set(0, PATH.eyeY, depth * PATH.lookZ);
        camera.far = Math.max(200, depth * 6);
        camera.updateProjectionMatrix();
        modelReady = true;
      },
      undefined,
      () => {
        // Modelo ausente/erro — segue sem 3D (herói sobre fundo claro).
        modelReady = false;
      },
    );

    let mouseX = 0;
    let mouseY = 0;
    const onMouse = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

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

    const tmp = new THREE.Vector3();
    const render = () => {
      const p = state.progress;
      const move = easeInOut(seg(p, 0.08, 0.8));
      const arrived = easeInOut(seg(p, 0.6, 0.88));

      if (renderer && modelReady) {
        tmp.copy(startPos).lerp(endPos, move);
        camera.position.copy(tmp);
        camera.position.x += (reduce ? 0 : mouseX * 0.4) * (1 - arrived);
        const ly = lookAt.y + (reduce ? 0 : mouseY * 0.3);
        camera.lookAt(lookAt.x, ly, lookAt.z);
        renderer.render(scene, camera);
      } else if (renderer) {
        renderer.render(scene, camera); // fundo claro
      }

      // rede neural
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
      state.progress = 0.72;
      render();
      setStyle(heroRef.current, 1, 0);
      setStyle(revealRef.current, 1, 0);
      setStyle(hintRef.current, 0, 0);
      return () => {
        cancelled = true;
        window.removeEventListener('resize', resize);
        io.disconnect();
        renderer?.dispose();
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
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
      io.disconnect();
      st.kill();
      renderer?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={stageRef} className="relative h-screen w-full overflow-hidden bg-[#f3f6f5]">
      <canvas ref={glRef} className="absolute inset-0 h-full w-full" />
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
