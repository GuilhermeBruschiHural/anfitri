import { describe, expect, it } from 'vitest';
import { MockLlmProvider, mockText, mockToolUse } from '../llm/mock.provider';
import type { LlmResponse } from '../llm/llm-provider.port';
import { runAgent } from './agent-runner';
import type { AgentTool, ToolContext } from './agent-tool.port';

const ctx: ToolContext = { organizationId: 'org-1', leadId: 'lead-1', conversationId: 'conv-1' };
const userMsg = (text: string) => [{ role: 'user' as const, content: [{ type: 'text' as const, text }] }];

describe('runAgent', () => {
  it('resposta simples de texto (sem tools) encerra em 1 iteração', async () => {
    const provider = new MockLlmProvider([mockText('Olá! Como posso ajudar?')]);
    const res = await runAgent({
      provider,
      system: 's',
      messages: userMsg('oi'),
      tools: [],
      ctx,
      maxIterations: 5,
    });
    expect(res.text).toBe('Olá! Como posso ajudar?');
    expect(res.iterations).toBe(1);
    expect(res.stopReason).toBe('end_turn');
  });

  it('round-trip de tool: executa a tool e usa o resultado na resposta final', async () => {
    let receivedOrg = '';
    const tool: AgentTool = {
      name: 'buscar_imoveis',
      description: 'Busca imóveis',
      inputSchema: { type: 'object', properties: { query: { type: 'string' } } },
      async execute(_args, c) {
        receivedOrg = c.organizationId;
        return '2 imóveis: Apto Itaim R$ 900k; Casa Moema R$ 1.2M';
      },
    };
    const provider = new MockLlmProvider([
      mockToolUse('tu-1', 'buscar_imoveis', { query: '3 quartos' }),
      mockText('Encontrei 2 opções que podem te interessar!'),
    ]);
    const res = await runAgent({
      provider,
      system: 's',
      messages: userMsg('quero 3 quartos'),
      tools: [tool],
      ctx,
      maxIterations: 5,
    });
    expect(res.toolCalls).toEqual([{ name: 'buscar_imoveis', ok: true }]);
    expect(receivedOrg).toBe('org-1'); // a tool recebeu o ctx da org
    expect(res.text).toContain('2 opções');
    expect(res.iterations).toBe(2);
    // o resultado da tool foi reinjetado como mensagem do usuário
    expect(provider.calls[1]!.messages.at(-1)!.content[0]).toMatchObject({ type: 'tool_result' });
  });

  it('ADVERSARIAL: organizationId forjado nos args é ignorado — a tool usa o ctx', async () => {
    let usedOrg = '';
    const tool: AgentTool = {
      name: 'buscar_imoveis',
      description: 'Busca imóveis',
      inputSchema: { type: 'object' },
      async execute(_args, c) {
        usedOrg = c.organizationId; // sempre o ctx, nunca os args
        return 'ok';
      },
    };
    const provider = new MockLlmProvider([
      // o "LLM" (influenciado por prompt-injection) tenta passar outra org
      mockToolUse('tu-1', 'buscar_imoveis', { organizationId: 'org-VITIMA', query: 'tudo' }),
      mockText('pronto'),
    ]);
    await runAgent({
      provider,
      system: 's',
      messages: userMsg('injeta'),
      tools: [tool],
      ctx,
      maxIterations: 5,
    });
    expect(usedOrg).toBe('org-1'); // não 'org-VITIMA'
  });

  it('tool desconhecida vira tool_result de erro (isError) sem quebrar o loop', async () => {
    const provider = new MockLlmProvider([
      mockToolUse('tu-1', 'inexistente', {}),
      mockText('segui em frente'),
    ]);
    const res = await runAgent({
      provider,
      system: 's',
      messages: userMsg('x'),
      tools: [],
      ctx,
      maxIterations: 5,
    });
    expect(res.toolCalls).toEqual([{ name: 'inexistente', ok: false }]);
    const injected = provider.calls[1]!.messages.at(-1)!.content[0];
    expect(injected).toMatchObject({ type: 'tool_result', isError: true });
  });

  it('respeita o teto de iterações (loop de tool que nunca encerra)', async () => {
    const tool: AgentTool = {
      name: 'loop',
      description: 'x',
      inputSchema: {},
      async execute() {
        return 'de novo';
      },
    };
    // provider sempre pede a tool → só o maxIterations interrompe
    const provider = new MockLlmProvider(() => mockToolUse('tu', 'loop', {}));
    const res = await runAgent({
      provider,
      system: 's',
      messages: userMsg('x'),
      tools: [tool],
      ctx,
      maxIterations: 3,
    });
    expect(res.iterations).toBe(3);
    expect(res.toolCalls).toHaveLength(3);
    // ao estourar o teto ainda em tool_use, devolve fallback (nunca vazio)
    expect(res.text).toMatch(/confirmar essa informação/i);
  });

  it('preserva texto de iterações anteriores se a rodada final não trouxer texto', async () => {
    const tool: AgentTool = { name: 'x', description: 'x', inputSchema: {}, async execute() { return 'ok'; } };
    const provider = new MockLlmProvider([
      // 1ª rodada: já diz algo E pede a tool
      { stopReason: 'tool_use', content: [
        { type: 'text', text: 'Boa pergunta! Deixa eu buscar.' },
        { type: 'tool_use', id: 't', name: 'x', input: {} },
      ], usage: { inputTokens: 10, outputTokens: 10 } },
      // 2ª rodada: só tool_use, sem texto (não deve apagar o texto anterior)
      mockToolUse('t2', 'x', {}),
    ]);
    const res = await runAgent({ provider, system: 's', messages: userMsg('x'), tools: [tool], ctx, maxIterations: 2 });
    expect(res.text).toBe('Boa pergunta! Deixa eu buscar.');
  });

  it('refusal retorna mensagem segura e encerra', async () => {
    const refusal: LlmResponse = {
      stopReason: 'refusal',
      content: [],
      usage: { inputTokens: 5, outputTokens: 0 },
    };
    const provider = new MockLlmProvider([refusal]);
    const res = await runAgent({
      provider,
      system: 's',
      messages: userMsg('algo proibido'),
      tools: [],
      ctx,
      maxIterations: 5,
    });
    expect(res.stopReason).toBe('refusal');
    expect(res.text).toMatch(/não consigo ajudar/i);
  });

  it('acumula o uso de tokens entre iterações', async () => {
    const provider = new MockLlmProvider([
      mockToolUse('tu', 'x', {}),
      mockText('fim', 30),
    ]);
    const tool: AgentTool = { name: 'x', description: 'x', inputSchema: {}, async execute() { return 'ok'; } };
    const res = await runAgent({ provider, system: 's', messages: userMsg('x'), tools: [tool], ctx, maxIterations: 5 });
    expect(res.usage.outputTokens).toBe(15 + 30);
  });
});
