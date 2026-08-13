import type { Metadata } from 'next';
import Link from 'next/link';
import { CinematicStage } from '../_components/landing/cinematic-stage';
import { ScrollReveals } from '../_components/landing/scroll-reveals';

export const metadata: Metadata = {
  title: 'ImobIA — entre no imóvel, a IA cuida do resto',
  description:
    'CRM imobiliário com IA que atende no WhatsApp, qualifica em escala e agenda visitas.',
};

const MODULES = [
  {
    tag: 'Módulo 1',
    title: 'Captação de imóveis',
    desc: 'Cadastro completo — proprietário, estrutura, fotos e publicação em +28 portais — com aprovação antes de ir ao ar.',
  },
  {
    tag: 'Módulo 2',
    title: 'Pipeline CRM + SDR',
    desc: 'Funil de 5 estágios, do primeiro "oi" ao fechamento. A IA faz o contato, os follow-ups e a confirmação de visita.',
  },
  {
    tag: 'Módulo 3',
    title: 'Documentos centralizados',
    desc: 'Acervo único por imóvel e cliente — contratos, matrículas, comprovantes — com permissões por perfil (RBAC).',
  },
  {
    tag: 'Camada de IA',
    title: 'Inteligência & BI',
    desc: 'Dashboards de funil, performance por canal e lacunas de portfólio. Captação e marketing guiados por dados.',
  },
];

const STATS: [string, string][] = [
  ['24/7', 'atendimento por IA'],
  ['+28', 'portais de anúncio'],
  ['5', 'estágios de pipeline'],
  ['<8s', 'resposta ao lead'],
];

export default function PreviewLanding() {
  return (
    <div className="min-h-screen bg-[#f3f6f5] text-slate-800 antialiased">
      {/* Header fixo */}
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="font-display text-2xl font-bold tracking-tight">
            <span className="text-slate-900">Imob</span>
            <span className="text-brand">IA</span>
          </span>
          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#plataforma" className="hidden transition hover:text-brand sm:block">
              Plataforma
            </a>
            <Link href="/login" className="transition hover:text-brand">
              Entrar
            </Link>
            <a
              href="mailto:contato@imobia.com.br?subject=Quero%20uma%20demonstração%20da%20ImobIA"
              className="rounded-lg bg-brand px-4 py-2 font-semibold text-brand-foreground transition hover:brightness-110"
            >
              Demonstração
            </a>
          </nav>
        </div>
      </header>

      {/* Palco cinematográfico (planta 3D + rede neural, dirigido pelo scroll) */}
      <CinematicStage />

      {/* Plataforma */}
      <section id="plataforma" className="relative mx-auto max-w-6xl px-6 py-28">
        <div className="mx-auto max-w-2xl text-center">
          <span className="reveal-up font-mono text-xs uppercase tracking-[0.3em] text-brand-accent">
            a plataforma
          </span>
          <h2 className="reveal-up mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Uma plataforma, a jornada inteira
          </h2>
          <p className="reveal-up mt-3 text-slate-600">
            Da prateleira de imóveis ao fechamento — com a IA trabalhando em toda a operação.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <div
              key={m.title}
              className="reveal-up rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand/40 hover:shadow-md"
            >
              <span className="font-mono text-xs uppercase tracking-wider text-brand-accent">
                {m.tag}
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">{m.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.desc}</p>
            </div>
          ))}
        </div>

        <dl className="mt-16 grid grid-cols-2 gap-6 border-t border-slate-200 pt-10 sm:grid-cols-4">
          {STATS.map(([n, label]) => (
            <div key={label} className="reveal-up text-center">
              <dt className="font-display text-3xl font-bold text-brand sm:text-4xl">{n}</dt>
              <dd className="mt-1 text-xs text-slate-500">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Faixa de destaque do agente */}
      <section className="relative overflow-hidden border-y border-slate-200 bg-[radial-gradient(ellipse_50%_60%_at_30%_20%,rgba(18,184,134,0.10),transparent_60%)] py-28">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="reveal-up font-display text-3xl font-bold leading-tight text-slate-900 sm:text-5xl">
            Nenhum lead interessado
            <br />
            <span className="text-gradient-brand">fica sem resposta.</span>
          </h2>
          <p className="reveal-up mx-auto mt-5 max-w-xl text-slate-600">
            Configurável no seu tom de voz, com suas perguntas de qualificação e seu horário — a
            ImobIA atende cada lead como o seu melhor corretor faria.
          </p>
          <div className="reveal-up mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="mailto:contato@imobia.com.br?subject=Quero%20uma%20demonstração%20da%20ImobIA"
              className="w-full rounded-xl bg-brand px-7 py-3.5 text-sm font-semibold text-brand-foreground transition hover:brightness-110 sm:w-auto"
            >
              Agendar demonstração
            </a>
            <Link
              href="/login"
              className="w-full rounded-xl border border-brand/30 px-7 py-3.5 text-sm font-semibold text-brand transition hover:bg-brand/5 sm:w-auto"
            >
              Já sou cliente
            </Link>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="mx-auto max-w-6xl px-6 py-12 text-sm text-slate-500">
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 sm:flex-row">
          <span className="font-display text-lg font-bold">
            <span className="text-slate-900">Imob</span>
            <span className="text-brand">IA</span>
            <span className="ml-2 font-sans text-slate-400">© {new Date().getFullYear()}</span>
          </span>
          <nav className="flex gap-6">
            <Link href="/termos" className="transition hover:text-brand">
              Termos
            </Link>
            <Link href="/privacidade" className="transition hover:text-brand">
              Privacidade
            </Link>
            <Link href="/lgpd" className="transition hover:text-brand">
              LGPD
            </Link>
          </nav>
        </div>
      </footer>

      <ScrollReveals />
    </div>
  );
}
