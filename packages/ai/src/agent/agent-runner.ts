import type {
  LlmContentBlock,
  LlmMessage,
  LlmProvider,
  LlmStopReason,
  LlmTextBlock,
  LlmToolUseBlock,
  ToolSpec,
} from '../llm/llm-provider.port';
import type { AgentTool, ToolContext } from './agent-tool.port';

export type AgentRunResult = {
  text: string;
  iterations: number;
  toolCalls: { name: string; ok: boolean }[];
  usage: { inputTokens: number; outputTokens: number };
  stopReason: LlmStopReason;
};

export type RunAgentOptions = {
  provider: LlmProvider;
  system: string;
  messages: LlmMessage[];
  tools: AgentTool[];
  ctx: ToolContext;
  /** Teto de iterações do loop de tool-use (anti-loop / custo). */
  maxIterations: number;
  maxTokens?: number;
};

const textOf = (content: LlmContentBlock[]): string =>
  content
    .filter((b): b is LlmTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();

/**
 * Loop de tool-use do agente: chama o provider, executa as tools solicitadas
 * (escopadas por `ctx`), reinjeta os resultados e repete até `end_turn`,
 * `refusal`, `max_tokens` ou o teto de iterações. As tools recebem apenas os
 * args do modelo + o `ctx` confiável — qualquer organizationId nos args é
 * ignorado pela própria tool.
 */
export async function runAgent(opts: RunAgentOptions): Promise<AgentRunResult> {
  const toolSpecs: ToolSpec[] = opts.tools.map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  }));
  const convo: LlmMessage[] = [...opts.messages];
  const usage = { inputTokens: 0, outputTokens: 0 };
  const toolCalls: { name: string; ok: boolean }[] = [];
  let iterations = 0;
  let text = '';
  let stopReason: LlmStopReason = 'end_turn';

  while (iterations < opts.maxIterations) {
    iterations += 1;
    const res = await opts.provider.generate({
      system: opts.system,
      messages: [...convo], // snapshot: o provider não deve ver mutações futuras
      tools: toolSpecs,
      maxTokens: opts.maxTokens ?? 1024,
    });
    usage.inputTokens += res.usage.inputTokens;
    usage.outputTokens += res.usage.outputTokens;
    stopReason = res.stopReason;
    // Só sobrescreve com texto não-vazio: um turno de tool_use costuma vir sem
    // texto, e não queremos descartar o que já foi dito em iterações anteriores.
    const turnText = textOf(res.content);
    if (turnText) text = turnText;

    if (res.stopReason === 'refusal') {
      text = text || 'Desculpe, não consigo ajudar com isso.';
      break;
    }

    convo.push({ role: 'assistant', content: res.content });

    const toolUses = res.content.filter((b): b is LlmToolUseBlock => b.type === 'tool_use');
    if (res.stopReason !== 'tool_use' || toolUses.length === 0) break;

    const results: LlmContentBlock[] = [];
    for (const call of toolUses) {
      const tool = opts.tools.find((t) => t.name === call.name);
      if (!tool) {
        results.push({
          type: 'tool_result',
          toolUseId: call.id,
          content: 'Ferramenta desconhecida.',
          isError: true,
        });
        toolCalls.push({ name: call.name, ok: false });
        continue;
      }
      try {
        // ctx é a fonte de verdade da org/lead; args do modelo NÃO podem sobrepô-la.
        const out = await tool.execute(call.input, opts.ctx);
        results.push({ type: 'tool_result', toolUseId: call.id, content: out });
        toolCalls.push({ name: call.name, ok: true });
      } catch {
        results.push({
          type: 'tool_result',
          toolUseId: call.id,
          content: 'Não foi possível executar a ação agora.',
          isError: true,
        });
        toolCalls.push({ name: call.name, ok: false });
      }
    }
    convo.push({ role: 'user', content: results });
  }

  // Se estourou o teto ainda pedindo tools (ou nunca produziu texto), devolve um
  // fallback seguro em vez de uma resposta vazia.
  if (!text) {
    text = 'Deixa eu confirmar essa informação e já te respondo.';
  }

  return { text, iterations, toolCalls, usage, stopReason };
}
