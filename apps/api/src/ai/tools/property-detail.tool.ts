import { Prisma, prisma } from '@imobia/database';
import { centsToBRL } from '@imobia/shared';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({ query: z.string().trim().min(1) });

const DETAIL_SELECT = {
  internalCode: true,
  title: true,
  description: true,
  neighborhood: true,
  city: true,
  state: true,
  bedrooms: true,
  bathrooms: true,
  parkingSpots: true,
  usableAreaM2: true,
  salePriceCents: true,
  rentPriceCents: true,
  condoFeeCents: true,
  status: true,
} satisfies Prisma.PropertySelect;

type DetailRow = Prisma.PropertyGetPayload<{ select: typeof DETAIL_SELECT }>;

const priceLine = (p: DetailRow): string =>
  [
    p.salePriceCents ? `Venda: ${centsToBRL(Number(p.salePriceCents))}.` : '',
    p.rentPriceCents ? `Locação: ${centsToBRL(Number(p.rentPriceCents))}/mês.` : '',
    p.condoFeeCents ? `Condomínio: ${centsToBRL(Number(p.condoFeeCents))}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

const shortLabel = (p: DetailRow): string => {
  const code = p.internalCode ? ` (cód. ${p.internalCode})` : '';
  const beds = p.bedrooms != null ? `, ${p.bedrooms} dorm.` : '';
  const price = p.salePriceCents
    ? centsToBRL(Number(p.salePriceCents))
    : p.rentPriceCents
      ? `${centsToBRL(Number(p.rentPriceCents))}/mês`
      : 'sob consulta';
  return `${p.title}${code} — ${p.neighborhood}, ${p.city}${beds} — ${price}`;
};

const fullDetail = (p: DetailRow): string => {
  const parts = [
    `${p.title}${p.internalCode ? ` (cód. ${p.internalCode})` : ''} — ${p.neighborhood}, ${p.city}/${p.state}.`,
    p.bedrooms != null ? `${p.bedrooms} dorm.` : '',
    p.bathrooms != null ? `${p.bathrooms} banh.` : '',
    p.parkingSpots != null ? `${p.parkingSpots} vaga(s).` : '',
    p.usableAreaM2 != null ? `${p.usableAreaM2} m².` : '',
    priceLine(p),
  ].filter(Boolean);
  return parts.join(' ');
};

/**
 * Detalhe de um imóvel a partir do CÓDIGO ou do NOME (empreendimento/título) —
 * escopado na org do contexto. Se o nome casar com vários imóveis (ex.: várias
 * unidades no mesmo prédio), devolve a lista pra IA pedir que o cliente escolha.
 */
export const propertyDetailTool: AgentTool = {
  name: 'detalhe_imovel',
  description:
    'Retorna os detalhes de um imóvel pelo código interno OU pelo nome/empreendimento informado pelo cliente. Se houver mais de um imóvel com esse nome (ex.: unidades no mesmo prédio), retorna as opções para o cliente escolher.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['query'],
    properties: {
      query: { type: 'string', description: 'Código interno OU nome/empreendimento do imóvel' },
    },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) return 'Informe o código ou o nome do imóvel.';
    const q = parsed.data.query;

    const base = { organizationId: ctx.organizationId, deletedAt: null } as const; // sempre do contexto

    // 1) Tenta código exato (case-insensitive).
    const byCode = await prisma.property.findFirst({
      where: { ...base, internalCode: { equals: q, mode: 'insensitive' } },
      select: DETAIL_SELECT,
    });
    if (byCode) {
      if (byCode.status !== 'AVAILABLE') return `O imóvel "${byCode.title}" não está mais disponível.`;
      return fullDetail(byCode);
    }

    // 2) Busca por nome (título/portal) entre os DISPONÍVEIS. Limita a desambiguação.
    const matches = await prisma.property.findMany({
      where: {
        ...base,
        status: 'AVAILABLE',
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { portalTitle: { contains: q, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: DETAIL_SELECT,
    });

    if (matches.length === 0) return 'Imóvel não encontrado com esse código ou nome.';
    if (matches.length === 1) return fullDetail(matches[0]!);

    // Vários: devolve as opções (a IA pergunta qual o cliente quer).
    const options = matches.map((p) => `- ${shortLabel(p)}`).join('\n');
    return `Encontrei ${matches.length} imóveis com esse nome. Peça ao cliente para escolher um:\n${options}`;
  },
};
