import type { Metadata } from 'next';
import { AiChat } from '../../_components/ai-chat';

export const metadata: Metadata = { title: 'Assistente IA — ImobIA' };

/**
 * Playground da IA: uma caixa de conversa para o corretor experimentar como o SDR
 * responderia a um cliente, usando o catálogo real da imobiliária (somente leitura).
 * Nada é persistido — é uma demonstração.
 */
export default function IaPage() {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col">
      <header className="shrink-0">
        <h1 className="font-display text-2xl font-bold text-slate-900">Assistente IA</h1>
        <p className="mt-1 text-sm text-slate-500">
          Experimente como a IA atenderia um cliente no WhatsApp. Ela consulta o catálogo
          real da sua imobiliária, mas nada aqui é salvo — é só uma demonstração.
        </p>
      </header>
      <div className="mt-4 min-h-0 flex-1">
        <AiChat />
      </div>
    </div>
  );
}
