import type { LlmProvider, LlmRequest, LlmResponse } from './llm-provider.port';

/**
 * Provider de LLM roteirizado para dev/test (sem credenciais). Aceita uma lista
 * de respostas (consumidas em ordem) ou um handler que inspeciona a request.
 * Registra as requests em `calls` para asserção.
 */
export class MockLlmProvider implements LlmProvider {
  readonly name = 'mock';
  readonly calls: LlmRequest[] = [];
  private index = 0;

  constructor(
    private readonly responder: LlmResponse[] | ((req: LlmRequest, callIndex: number) => LlmResponse),
  ) {}

  async generate(req: LlmRequest): Promise<LlmResponse> {
    this.calls.push(req);
    const res = Array.isArray(this.responder)
      ? this.responder[this.index]
      : this.responder(req, this.index);
    this.index += 1;
    if (!res) throw new Error('MockLlmProvider: nenhuma resposta programada para esta chamada');
    return res;
  }
}

/** Helpers para montar respostas do mock de forma legível nos testes. */
export const mockText = (text: string, outputTokens = 10): LlmResponse => ({
  stopReason: 'end_turn',
  content: [{ type: 'text', text }],
  usage: { inputTokens: 20, outputTokens },
});

export const mockToolUse = (id: string, name: string, input: unknown): LlmResponse => ({
  stopReason: 'tool_use',
  content: [{ type: 'tool_use', id, name, input }],
  usage: { inputTokens: 20, outputTokens: 15 },
});
