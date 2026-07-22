'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ApiError, apiPost } from '../lib/api';

type Turn = { role: 'user' | 'assistant'; text: string };
type ToolCall = { name: string; ok: boolean };
type AssistantMeta = { toolCalls: ToolCall[]; mock: boolean };

type PlaygroundReply = {
  reply: string;
  toolCalls: ToolCall[];
  usage: { inputTokens: number; outputTokens: number };
  mock: boolean;
};

const SUGGESTIONS = [
  'Oi! Tem apartamento de 2 quartos disponível?',
  'Quero alugar algo até R$ 2.000 no centro.',
  'Pode me dar mais detalhes do imóvel AP-101?',
  'Consigo agendar uma visita para o fim de semana?',
];

const TOOL_LABEL: Record<string, string> = {
  buscar_imoveis: 'Consultou o catálogo',
  detalhe_imovel: 'Buscou detalhes do imóvel',
};

/**
 * Caixa de conversa da IA (demonstração). Mantém um histórico efêmero em memória e
 * envia a cada turno para `POST /api/ai/playground`, que roda o agente SDR real
 * (tools somente-leitura). Nada é persistido.
 */
export function AiChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [meta, setMeta] = useState<Record<number, AssistantMeta>>({});
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError(null);
    const nextTurns: Turn[] = [...turns, { role: 'user', text: trimmed }];
    setTurns(nextTurns);
    setInput('');
    setLoading(true);
    try {
      const res = await apiPost<PlaygroundReply>('/api/ai/playground', {
        messages: nextTurns.map((t) => ({ role: t.role, text: t.text })),
      });
      setTurns((prev) => {
        const idx = prev.length; // índice do turno do assistente que estamos adicionando
        setMeta((m) => ({ ...m, [idx]: { toolCalls: res.toolCalls, mock: res.mock } }));
        return [...prev, { role: 'assistant', text: res.reply }];
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.status === 429
            ? 'Muitas mensagens em pouco tempo. Aguarde alguns segundos e tente de novo.'
            : err.message
          : 'Não foi possível falar com a IA agora.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  function reset() {
    setTurns([]);
    setMeta({});
    setError(null);
  }

  const empty = turns.length === 0;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand/10 text-brand">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z" />
            </svg>
          </span>
          <span className="text-sm font-medium text-slate-700">SDR virtual</span>
        </div>
        {!empty && (
          <button
            type="button"
            onClick={reset}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            Limpar
          </button>
        )}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm text-slate-500">
              Comece a conversa como se você fosse um cliente. Experimente:
            </p>
            <div className="mt-4 grid w-full max-w-md gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-600 transition hover:border-brand/40 hover:bg-brand/5 hover:text-slate-900"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn, i) => (
            <div
              key={i}
              className={turn.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
            >
              <div className="max-w-[85%]">
                <div
                  className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
                    turn.role === 'user'
                      ? 'rounded-br-sm bg-brand text-white'
                      : 'rounded-bl-sm bg-slate-100 text-slate-800'
                  }`}
                >
                  {turn.text}
                </div>
                {turn.role === 'assistant' && (
                  <AssistantFooter meta={meta[i]} />
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3">
              <Dot /> <Dot delay="150ms" /> <Dot delay="300ms" />
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="shrink-0 border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-600">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="flex shrink-0 items-end gap-2 border-t border-slate-100 p-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          rows={1}
          placeholder="Escreva como um cliente escreveria…"
          className="max-h-32 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-brand/50 focus:ring-2 focus:ring-brand/20"
        />
        <button
          type="submit"
          disabled={loading || input.trim().length === 0}
          className="flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-medium text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}

function AssistantFooter({ meta }: { meta?: AssistantMeta }) {
  if (!meta) return null;
  const usedTools = meta.toolCalls.filter((c) => c.ok);
  if (!meta.mock && usedTools.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 pl-1">
      {meta.mock && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700">
          Modo mock (sem chave da IA)
        </span>
      )}
      {usedTools.map((c, i) => (
        <span
          key={`${c.name}-${i}`}
          className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand"
        >
          {TOOL_LABEL[c.name] ?? c.name}
        </span>
      ))}
    </div>
  );
}

function Dot({ delay = '0ms' }: { delay?: string }) {
  return (
    <span
      className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
      style={{ animationDelay: delay }}
    />
  );
}
