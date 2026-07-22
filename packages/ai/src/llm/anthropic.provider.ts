import Anthropic from '@anthropic-ai/sdk';
import type {
  LlmContentBlock,
  LlmMessage,
  LlmProvider,
  LlmRequest,
  LlmResponse,
  LlmStopReason,
} from './llm-provider.port';

/**
 * Adaptador real do LLM (Anthropic, Opus 4.8). Só é usado quando há
 * `ANTHROPIC_API_KEY` (a factory seleciona o Mock caso contrário).
 *
 * NOTA: por depender de credencial, este adaptador NÃO é exercitado nos testes
 * (que rodam contra o Mock). Validar ao vivo quando a chave chegar.
 *
 * Params conforme a API do Opus 4.8: `output_config.effort`, SEM temperature/top_p
 * (retornam 400). Thinking DESLIGADO de propósito neste loop de tool-use:
 *   1) Com thinking LIGADO + tool_use, a API exige devolver os thinking blocks
 *      intactos no turno seguinte; o agent-runner descarta thinking ao reinjetar
 *      `res.content`, o que geraria 400 na 2ª iteração de qualquer conversa com
 *      tool. Desligar evita 100% esse requisito.
 *   2) `max_tokens` (1024) é o teto de thinking+texto somados — thinking adaptativo
 *      comeria o orçamento da resposta curta do SDR (risco de truncar).
 *   3) O fluxo já ignora thinking (fromAnthropicBlock → null): não agrega nada aqui.
 * `{type:'disabled'}` é aceito no Opus 4.8 (só a Fable 5 rejeita com 400).
 */
type Effort = 'low' | 'medium' | 'high';

export class AnthropicLlmProvider implements LlmProvider {
  readonly name = 'anthropic';
  private readonly client: Anthropic;

  constructor(
    private readonly opts: { apiKey: string; model: string; effort?: Effort },
  ) {
    this.client = new Anthropic({ apiKey: opts.apiKey });
  }

  async generate(req: LlmRequest): Promise<LlmResponse> {
    // `thinking` e `output_config.effort` são da API do Opus 4.8; os tipos do SDK
    // instalado ainda não os cobrem, então montamos o payload e convertemos via
    // `unknown` (a API aceita — os tipos é que estão atrás).
    const params = {
      model: this.opts.model,
      max_tokens: req.maxTokens,
      system: req.system,
      thinking: { type: 'disabled' },
      output_config: { effort: this.opts.effort ?? 'low' },
      tools: req.tools.map((t) => ({
        name: t.name,
        description: t.description,
        input_schema: t.inputSchema,
      })),
      messages: req.messages.map(toAnthropicMessage),
    };
    const res = await this.client.messages.create(
      params as unknown as Anthropic.MessageCreateParamsNonStreaming,
    );

    return {
      stopReason: mapStopReason(res.stop_reason),
      content: res.content
        .map(fromAnthropicBlock)
        .filter((b): b is LlmContentBlock => b !== null),
      usage: { inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens },
    };
  }
}

function toAnthropicMessage(m: LlmMessage): Anthropic.MessageParam {
  return {
    role: m.role,
    content: m.content.map((b) => {
      if (b.type === 'text') return { type: 'text', text: b.text };
      if (b.type === 'tool_use') return { type: 'tool_use', id: b.id, name: b.name, input: b.input };
      return { type: 'tool_result', tool_use_id: b.toolUseId, content: b.content, is_error: b.isError };
    }) as Anthropic.ContentBlockParam[],
  };
}

function fromAnthropicBlock(block: Anthropic.ContentBlock): LlmContentBlock | null {
  if (block.type === 'text') return { type: 'text', text: block.text };
  if (block.type === 'tool_use') {
    return { type: 'tool_use', id: block.id, name: block.name, input: block.input };
  }
  return null; // thinking/other blocks: ignorados no fluxo do SDR
}

function mapStopReason(reason: string | null): LlmStopReason {
  switch (reason) {
    case 'tool_use':
      return 'tool_use';
    case 'max_tokens':
      return 'max_tokens';
    case 'refusal':
      return 'refusal';
    default:
      return 'end_turn';
  }
}
