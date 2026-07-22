import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgentTool, LlmProvider, LlmRequest, LlmResponse, ToolContext } from '@imobia/ai';

const m = vi.hoisted(() => ({ orgFindUnique: vi.fn() }));

vi.mock('@imobia/database', () => ({
  prisma: { organization: { findUnique: m.orgFindUnique } },
}));

import { AiPlaygroundService } from './playground.service';

const config = { env: { AI_MAX_TOOL_ITERATIONS: 5 } } as never;

/** Provider roteirizado: devolve as respostas na ordem, uma por chamada. */
function scriptedProvider(name: string, script: LlmResponse[]): LlmProvider {
  let i = 0;
  return {
    name,
    generate: vi.fn(async (_req: LlmRequest) => script[Math.min(i++, script.length - 1)]!),
  };
}

const endTurn = (text: string): LlmResponse => ({
  stopReason: 'end_turn',
  content: [{ type: 'text', text }],
  usage: { inputTokens: 10, outputTokens: 5 },
});

const searchTool: AgentTool = {
  name: 'buscar_imoveis',
  description: 'busca',
  inputSchema: { type: 'object' },
  execute: vi.fn(async (_a: unknown, _c: ToolContext) => 'AP-101 — 2 dorm.'),
};

beforeEach(() => {
  vi.clearAllMocks();
  m.orgFindUnique.mockResolvedValue({ name: 'Imobiliária Demo' });
});

describe('AiPlaygroundService', () => {
  it('roda o agente e devolve a resposta (mock=false para o provider real)', async () => {
    const provider = scriptedProvider('anthropic', [endTurn('Olá! Como posso ajudar?')]);
    const service = new AiPlaygroundService(config, provider, [searchTool]);

    const out = await service.reply('org-1', [{ role: 'user', text: 'oi' }]);

    expect(out.reply).toBe('Olá! Como posso ajudar?');
    expect(out.mock).toBe(false);
    expect(out.usage.outputTokens).toBe(5);
    // A org é buscada pelo id do contexto (server-side), não pelos args do modelo.
    expect(m.orgFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'org-1' } }),
    );
    // O system prompt e o histórico chegam ao provider.
    const req = (provider.generate as ReturnType<typeof vi.fn>).mock.calls[0]![0] as LlmRequest;
    expect(req.system).toContain('Imobiliária Demo');
    expect(req.messages[0]).toEqual({ role: 'user', content: [{ type: 'text', text: 'oi' }] });
  });

  it('sinaliza mock=true quando o provider não é o real', async () => {
    const provider = scriptedProvider('mock', [endTurn('resposta mock')]);
    const service = new AiPlaygroundService(config, provider, []);

    const out = await service.reply('org-1', [{ role: 'user', text: 'oi' }]);

    expect(out.mock).toBe(true);
  });

  it('faz o round-trip de tool_use e reporta a tool chamada', async () => {
    const provider = scriptedProvider('anthropic', [
      {
        stopReason: 'tool_use',
        content: [{ type: 'tool_use', id: 't1', name: 'buscar_imoveis', input: {} }],
        usage: { inputTokens: 8, outputTokens: 3 },
      },
      endTurn('Encontrei o AP-101.'),
    ]);
    const service = new AiPlaygroundService(config, provider, [searchTool]);

    const out = await service.reply('org-1', [{ role: 'user', text: 'tem apto de 2q?' }]);

    expect(searchTool.execute).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ organizationId: 'org-1' }),
    );
    expect(out.reply).toBe('Encontrei o AP-101.');
    expect(out.toolCalls).toEqual([{ name: 'buscar_imoveis', ok: true }]);
  });

  it('lança NotFound quando a organização não existe', async () => {
    m.orgFindUnique.mockResolvedValue(null);
    const provider = scriptedProvider('anthropic', [endTurn('x')]);
    const service = new AiPlaygroundService(config, provider, []);

    await expect(service.reply('org-x', [{ role: 'user', text: 'oi' }])).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
