import Link from 'next/link';
import { BackgroundSwitcher } from './_components/background-switcher';
import { Logo } from './_components/logo';

const MODULES = [
  {
    tag: 'Módulo 1',
    title: 'Captação de imóveis',
    desc: 'Cadastro completo — proprietário, estrutura, características, fotos e publicação em +28 portais — com aprovação do analista antes de ir ao ar.',
  },
  {
    tag: 'Módulo 2',
    title: 'Pipeline CRM + SDR',
    desc: 'Funil de 5 estágios, do "Aguardando" ao "Negócio Fechado". A IA faz o 1º contato, follow-ups e confirmação de visita automaticamente.',
  },
  {
    tag: 'Módulo 3',
    title: 'Documentos centralizados',
    desc: 'Acervo único por imóvel e cliente — contratos, matrículas, comprovantes — com permissões por perfil (RBAC).',
  },
  {
    tag: 'Camada de IA',
    title: 'Inteligência & BI',
    desc: 'Dashboards de funil, performance por canal, gargalos e lacunas de portfólio. Captação e marketing guiados por dados.',
  },
];

const AGENT_FEATURES = [
  'Atende no WhatsApp (API oficial Meta) 24/7 — texto, áudio e imagem',
  'Qualifica e dá score; repassa ao corretor só o lead pronto, com resumo',
  'Recomenda imóveis da base por orçamento, bairro, tipo e operação',
  'Pré-agenda visitas no horário da imobiliária e reengaja leads frios',
];

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      {/* Cabeçalho */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo className="text-2xl" />
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 sm:flex">
          <a href="#recursos" className="transition hover:text-brand">
            Recursos
          </a>
          <a href="#imobia" className="transition hover:text-brand">
            A IA
          </a>
          <Link href="/login" className="transition hover:text-brand">
            Entrar
          </Link>
          <a
            href="mailto:contato@imobia.com.br?subject=Quero%20uma%20demonstração%20da%20ImobIA"
            className="btn-glow rounded-lg bg-brand px-4 py-2 text-brand-foreground"
          >
            Demonstração
          </a>
        </nav>
        <Link
          href="/login"
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 sm:hidden"
        >
          Entrar
        </Link>
      </header>

      {/* Hero */}
      <section className="relative">
        <BackgroundSwitcher />
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pb-24 pt-16 text-center sm:pt-24">
          <span className="reveal reveal-1 mb-6 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/70 px-4 py-1.5 text-xs font-medium text-brand backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-accent" />
            Atende • Qualifica • Agenda — 24 horas por dia
          </span>

          <h1 className="reveal reveal-2 font-display text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-6xl">
            Da captação ao fechamento,
            <br />
            com uma <span className="text-gradient-brand">IA</span> atendendo cada lead.
          </h1>

          <p className="reveal reveal-3 mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            ImobIA é o CRM imobiliário com inteligência artificial integrada: a IA conversa no
            WhatsApp, qualifica em escala e agenda visitas — o corretor entra com o lead pronto para
            fechar.
          </p>

          <div className="reveal reveal-4 mt-9 flex flex-col items-center gap-3 sm:flex-row">
            <a
              href="mailto:contato@imobia.com.br?subject=Quero%20uma%20demonstração%20da%20ImobIA"
              className="btn-glow w-full rounded-xl bg-brand px-7 py-3.5 text-sm font-semibold text-brand-foreground sm:w-auto"
            >
              Agendar demonstração
            </a>
            <a
              href="#recursos"
              className="w-full rounded-xl border border-slate-200 bg-white/70 px-7 py-3.5 text-sm font-semibold text-slate-700 backdrop-blur transition hover:border-brand/40 hover:text-brand sm:w-auto"
            >
              Ver recursos
            </a>
          </div>

          <dl className="reveal reveal-4 mt-14 grid w-full max-w-lg grid-cols-3 gap-6 border-t border-slate-100 pt-8">
            {[
              ['24/7', 'atendimento por IA'],
              ['+28', 'portais de anúncio'],
              ['5', 'estágios de pipeline'],
            ].map(([n, label]) => (
              <div key={label}>
                <dt className="font-display text-2xl font-bold text-brand sm:text-3xl">{n}</dt>
                <dd className="mt-1 text-xs text-slate-500">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Recursos / Módulos */}
      <section id="recursos" className="relative z-10 mx-auto w-full max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Uma plataforma, a jornada inteira
          </h2>
          <p className="mt-3 text-slate-600">
            Da prateleira de imóveis ao fechamento — com a IA trabalhando em toda a operação.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <div key={m.title} className="glass-card rounded-2xl p-6">
              <span className="text-xs font-medium uppercase tracking-wider text-brand-accent">
                {m.tag}
              </span>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">{m.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Destaque ImobIA (o agente) */}
      <section id="imobia" className="relative overflow-hidden bg-slate-950 py-20 text-white">
        <div className="absolute inset-0 -z-0 opacity-60 [background:radial-gradient(ellipse_50%_50%_at_20%_20%,rgba(18,184,134,0.25),transparent_60%),radial-gradient(ellipse_50%_50%_at_85%_80%,rgba(15,110,86,0.3),transparent_55%)]" />
        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-glow/30 bg-white/5 px-4 py-1.5 text-xs font-medium text-brand-glow">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-glow" />
              Conheça a ImobIA
            </span>
            <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Um SDR incansável,
              <br />
              <span className="text-gradient-brand">treinado pra sua imobiliária.</span>
            </h2>
            <p className="mt-4 max-w-md text-slate-300">
              Configurável no seu tom de voz, com suas perguntas de qualificação e seu horário de
              atendimento. Nenhum lead interessado fica sem resposta.
            </p>
          </div>

          <ul className="space-y-3">
            {AGENT_FEATURES.map((f) => (
              <li
                key={f}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur"
              >
                <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-brand-accent/20 text-brand-glow">
                  ✓
                </span>
                <span className="text-sm text-slate-200">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA final */}
      <section className="relative z-10 mx-auto w-full max-w-4xl px-6 py-20 text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Pronto pra colocar a IA pra trabalhar?
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-slate-600">
          Agende uma demonstração e veja a ImobIA atendendo um lead do primeiro “oi” à visita
          agendada.
        </p>
        <a
          href="mailto:contato@imobia.com.br?subject=Quero%20uma%20demonstração%20da%20ImobIA"
          className="btn-glow mt-8 inline-block rounded-xl bg-brand px-8 py-4 text-sm font-semibold text-brand-foreground"
        >
          Falar com a gente
        </a>
      </section>

      {/* Rodapé */}
      <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 py-10 text-sm text-slate-500">
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <Logo className="text-lg" />
            <span className="text-slate-300">·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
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
    </div>
  );
}
