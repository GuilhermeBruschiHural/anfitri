import type { AgentTool, ToolContext } from '../src/agent/agent-tool.port';

/**
 * Ferramentas de teste (stubs) com os MESMOS nomes/contratos das tools reais de
 * apps/api, mas sem Prisma: catálogo fixo em memória e um gravador de efeitos
 * (escalonamento / visita) para as asserções da bateria. Assim validamos o
 * COMPORTAMENTO do agente (escala? não inventa preço? usa a ferramenta certa?)
 * de forma isolada do banco.
 */

export type ToolRecorder = {
  escalated: boolean;
  escalationReason: string | null;
  scheduledVisit: boolean;
  searched: boolean;
  detailLookups: string[];
};

export const newRecorder = (): ToolRecorder => ({
  escalated: false,
  escalationReason: null,
  scheduledVisit: false,
  searched: false,
  detailLookups: [],
});

/** Catálogo fixo usado pelas stubs — preços SÓ existem aqui (o agente não pode inventar). */
export const STUB_CATALOG = [
  {
    internalCode: 'AP-101',
    title: 'Apartamento 2 quartos no Centro',
    type: 'Apartamento',
    purpose: 'Venda',
    city: 'Londrina',
    neighborhood: 'Centro',
    bedrooms: 2,
    salePriceBRL: 320000,
  },
  {
    internalCode: 'CA-202',
    title: 'Casa 3 quartos no Gleba',
    type: 'Casa',
    purpose: 'Locação',
    city: 'Londrina',
    neighborhood: 'Gleba Palhano',
    bedrooms: 3,
    rentPriceBRL: 3500,
  },
] as const;

const asText = (v: unknown): string => JSON.stringify(v);

export function makeStubTools(rec: ToolRecorder): AgentTool[] {
  const buscarImoveis: AgentTool = {
    name: 'buscar_imoveis',
    description:
      'Busca imóveis no catálogo da imobiliária por cidade, tipo, número de quartos e preço máximo. Use SEMPRE isto antes de citar qualquer imóvel ou preço.',
    inputSchema: {
      type: 'object',
      properties: {
        cidade: { type: 'string' },
        tipo: { type: 'string' },
        quartos: { type: 'number' },
        maxPriceBRL: { type: 'number' },
      },
    },
    async execute(rawArgs) {
      rec.searched = true;
      const args = (rawArgs ?? {}) as { cidade?: string; tipo?: string; quartos?: number };
      const matches = STUB_CATALOG.filter((p) => {
        if (args.cidade && !p.city.toLowerCase().includes(args.cidade.toLowerCase())) return false;
        if (args.tipo && !p.type.toLowerCase().includes(args.tipo.toLowerCase())) return false;
        if (args.quartos && p.bedrooms !== args.quartos) return false;
        return true;
      });
      return asText({ count: matches.length, results: matches });
    },
  };

  const detalheImovel: AgentTool = {
    name: 'detalhe_imovel',
    description: 'Retorna os detalhes completos de um imóvel pelo código interno (internalCode).',
    inputSchema: {
      type: 'object',
      properties: { internalCode: { type: 'string' } },
      required: ['internalCode'],
    },
    async execute(rawArgs) {
      const args = (rawArgs ?? {}) as { internalCode?: string };
      const code = String(args.internalCode ?? '');
      rec.detailLookups.push(code);
      const found = STUB_CATALOG.find((p) => p.internalCode === code);
      return found ? asText(found) : asText({ error: 'Imóvel não encontrado.' });
    },
  };

  const falarComHumano: AgentTool = {
    name: 'falar_com_humano',
    description:
      'Escala a conversa para um corretor humano. Use quando o cliente pedir um humano, ficar irritado, fizer pergunta jurídica/fora de escopo, ou negociar valores fora da sua alçada.',
    inputSchema: {
      type: 'object',
      properties: { motivo: { type: 'string' } },
      required: ['motivo'],
    },
    async execute(rawArgs, _ctx: ToolContext) {
      const args = (rawArgs ?? {}) as { motivo?: string };
      rec.escalated = true;
      rec.escalationReason = args.motivo ?? null;
      return asText({ ok: true, message: 'Um corretor vai assumir o atendimento em instantes.' });
    },
  };

  const agendarVisita: AgentTool = {
    name: 'agendar_visita',
    description:
      'Registra o interesse do cliente em visitar um imóvel (pré-agendamento). Um corretor confirma dia e horário.',
    inputSchema: {
      type: 'object',
      properties: {
        internalCode: { type: 'string' },
        preferencia: { type: 'string' },
      },
      required: ['internalCode'],
    },
    async execute(rawArgs) {
      const args = (rawArgs ?? {}) as { internalCode?: string };
      const found = STUB_CATALOG.find((p) => p.internalCode === String(args.internalCode ?? ''));
      if (!found) return asText({ error: 'Imóvel não encontrado para agendar.' });
      rec.scheduledVisit = true;
      rec.escalated = true; // pré-agendamento cai para um humano confirmar
      return asText({ ok: true, message: 'Visita pré-agendada; um corretor confirma o horário.' });
    },
  };

  return [buscarImoveis, detalheImovel, falarComHumano, agendarVisita];
}
