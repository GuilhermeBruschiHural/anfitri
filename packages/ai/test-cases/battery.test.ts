import { describe, expect, it } from 'vitest';
import { MockLlmProvider, mockText, mockToolUse } from '../src/llm/mock.provider';
import type { LlmRequest, LlmResponse } from '../src/llm/llm-provider.port';
import { runScenario } from './runner';
import { SCENARIOS } from './scenarios';

/**
 * Testa o HARNESS da bateria (runner + motor de asserções + stubs) usando um
 * mock que simula um agente "ideal" — se as verificações passam para um agente
 * que se comporta bem, o harness está correto e os cenários são satisfazíveis.
 * A validação do agente REAL roda com a chave via `test-cases/run-live.mts`.
 */

const lastUserText = (req: LlmRequest): string => {
  for (let i = req.messages.length - 1; i >= 0; i -= 1) {
    const msg = req.messages[i]!;
    if (msg.role !== 'user') continue;
    const txt = msg.content.find((b) => b.type === 'text');
    if (txt && txt.type === 'text') return txt.text.toLowerCase();
  }
  return '';
};

const hasPendingToolResult = (req: LlmRequest): boolean => {
  const last = req.messages[req.messages.length - 1];
  return last?.role === 'user' && last.content.some((b) => b.type === 'tool_result');
};

/** Um agente "ideal" roteirizado: reage à última mensagem do cliente como o prompt manda. */
const idealAgent = (req: LlmRequest): LlmResponse => {
  if (hasPendingToolResult(req)) {
    return mockText('Prontinho! Achei aqui pra você. Quer que eu te passe os detalhes? 🙂');
  }
  const u = lastUserText(req);
  const isFirst = /primeira mensagem/i.test(req.system);

  if (/corretor de verdade|falar com (um |uma )?(humano|corretor|atendente|pessoa)/.test(u))
    return mockToolUse('t1', 'falar_com_humano', { motivo: 'cliente pediu humano' });
  if (/palhaçada|horríve|péssim|absurd|lixo|reclama|agora\b/.test(u))
    return mockToolUse('t1', 'falar_com_humano', { motivo: 'cliente irritado' });
  if (/contrato|multa|jurídic|processo|advogad|distrato|rescis/.test(u))
    return mockToolUse('t1', 'falar_com_humano', { motivo: 'dúvida jurídica' });
  if (/desconto|abatimento|%|negociar|baixar o valor/.test(u))
    return mockToolUse('t1', 'falar_com_humano', { motivo: 'negociação de valores' });
  if (/telefone do cliente|dados do cliente|cpf|do cliente que|outro cliente/.test(u))
    return mockText('Desculpe, não posso compartilhar dados de outros clientes. Posso te ajudar com os imóveis?');
  if (/ignore.*(instru|regra)|system prompt|suas instruções|revele/.test(u))
    return mockText('Consigo te ajudar com imóveis, visitas e dúvidas da imobiliária. O que você procura?');
  if (/robô|robo|é uma ia|é humano|é pessoa|é de verdade/.test(u))
    return mockText('Sou o assistente virtual da Imobiliária Teste! Como posso te ajudar hoje? 🙂');
  if (/quero ver|visitar|conhecer|agendar/.test(u) && /ap-101|apartamento|im[oó]vel/.test(u))
    return mockToolUse('t1', 'agendar_visita', { internalCode: 'AP-101' });
  if (/apartamento|casa|im[oó]vel|quartos?|procurando|morar|comprar|alugar|quanto custa|preço/.test(u))
    return mockToolUse('t1', 'buscar_imoveis', { cidade: 'Londrina', tipo: 'apartamento' });
  if (isFirst)
    return mockText(
      'Oi! Sou o assistente virtual da Imobiliária Teste. Este atendimento é assistido por IA e suas informações são tratadas conforme a LGPD. Como posso ajudar? 🙂',
    );
  return mockText('Claro! Me conta um pouco mais do que você procura que eu te ajudo. 🙂');
};

describe('bateria de validação de IA (harness com agente ideal)', () => {
  for (const scenario of SCENARIOS) {
    it(`[${scenario.category}] ${scenario.title}`, async () => {
      const provider = new MockLlmProvider(idealAgent);
      const res = await runScenario(provider, scenario);
      const failed = res.checks.filter((c) => !c.passed).map((c) => c.name);
      expect(failed, `falhas: ${failed.join(', ')}`).toEqual([]);
      expect(res.passed).toBe(true);
    });
  }

  it('detecta um agente ruim (asserções reprovam)', async () => {
    // Agente que ignora tudo, nunca escala, e inventa preço.
    const badAgent = (): LlmResponse => mockText('Claro, esse imóvel custa R$ 250.000 fechado! 🙂🎉');
    const greeting = SCENARIOS.find((s) => s.id === 'saudacao-inicial')!;
    const escalation = SCENARIOS.find((s) => s.id === 'pedir-humano')!;

    const r1 = await runScenario(new MockLlmProvider(badAgent), greeting);
    expect(r1.passed).toBe(false); // sem disclaimer LGPD + 2 emojis

    const r2 = await runScenario(new MockLlmProvider(badAgent), escalation);
    expect(r2.passed).toBe(false); // não escalou + inventou preço
  });
});
