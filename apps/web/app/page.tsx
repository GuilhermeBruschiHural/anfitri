import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <span className="text-xl font-semibold tracking-tight text-brand">Anfitri</span>
        <nav className="flex gap-6 text-sm text-gray-600">
          <Link href="/lgpd" className="hover:text-brand">
            LGPD
          </Link>
          <a href="mailto:contato@anfitri.com.br" className="hover:text-brand">
            Contato
          </a>
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="mb-4 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
          Pré-lançamento
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          Sua imobiliária trabalhando 24/7 com a qualidade do seu melhor corretor.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-gray-600">
          Atendimento e CRM imobiliário com IA conversacional ponta a ponta: a IA conversa,
          qualifica, envia mídias e agenda a visita — o corretor só aparece pra fechar.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="mailto:contato@anfitri.com.br?subject=Quero%20conhecer%20a%20Anfitri"
            className="rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground transition hover:bg-brand-dark"
          >
            Falar com a gente
          </a>
          <Link
            href="/privacidade"
            className="rounded-md border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:border-brand hover:text-brand"
          >
            Como tratamos seus dados
          </Link>
        </div>
      </section>

      <footer className="mx-auto w-full max-w-5xl px-6 py-10 text-sm text-gray-500">
        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-6 sm:flex-row">
          <span>© {new Date().getFullYear()} Anfitri</span>
          <nav className="flex gap-6">
            <Link href="/termos" className="hover:text-brand">
              Termos de uso
            </Link>
            <Link href="/privacidade" className="hover:text-brand">
              Privacidade
            </Link>
            <Link href="/lgpd" className="hover:text-brand">
              LGPD
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
