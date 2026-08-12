import { Prisma, PropertyPurpose, PropertyType, prisma } from '@imobia/database';
import { centsToBRL } from '@imobia/shared';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({
  // Busca livre por nome/descrição/localização (ex.: "Residencial Aurora",
  // "cobertura Gleba Palhano"). Casa em título, descrição, título de portal, bairro e cidade.
  query: z.string().trim().min(1).optional(),
  purpose: z.nativeEnum(PropertyPurpose).optional(),
  type: z.nativeEnum(PropertyType).optional(),
  neighborhood: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
  minBedrooms: z.number().int().min(0).optional(),
  maxPriceBRL: z.number().positive().optional(),
});

const priceLabel = (sale: bigint | null, rent: bigint | null): string => {
  if (sale) return centsToBRL(Number(sale));
  if (rent) return `${centsToBRL(Number(rent))}/mês`;
  return 'sob consulta';
};

/**
 * Busca imóveis DISPONÍVEIS da organização por critérios de negócio. O
 * `organizationId` vem SEMPRE do contexto (servidor) — qualquer valor de org nos
 * argumentos do modelo é ignorado. Retorna no máximo 5 resultados como texto.
 */
export const propertySearchTool: AgentTool = {
  name: 'buscar_imoveis',
  description:
    'Busca imóveis disponíveis da imobiliária por nome/texto livre (query) e/ou critérios (pretensão, tipo, bairro, cidade, mínimo de dormitórios, preço). Use quando o cliente descrever o que procura OU citar um imóvel pelo nome/empreendimento.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      query: {
        type: 'string',
        description: 'Texto livre: nome do imóvel/empreendimento, características ou localização',
      },
      purpose: { type: 'string', enum: Object.values(PropertyPurpose), description: 'Pretensão' },
      type: { type: 'string', enum: Object.values(PropertyType), description: 'Tipo do imóvel' },
      neighborhood: { type: 'string', description: 'Bairro' },
      city: { type: 'string', description: 'Cidade' },
      minBedrooms: { type: 'integer', description: 'Mínimo de dormitórios' },
      maxPriceBRL: { type: 'number', description: 'Preço máximo em reais (venda ou locação)' },
    },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    const a = parsed.success ? parsed.data : {};

    const where: Prisma.PropertyWhereInput = {
      organizationId: ctx.organizationId, // sempre do contexto
      deletedAt: null,
      status: 'AVAILABLE',
    };
    if (a.purpose) where.purpose = a.purpose;
    if (a.type) where.type = a.type;
    if (a.neighborhood) where.neighborhood = { contains: a.neighborhood, mode: 'insensitive' };
    if (a.city) where.city = { contains: a.city, mode: 'insensitive' };
    if (a.minBedrooms != null) where.bedrooms = { gte: a.minBedrooms };

    // Vários grupos OR combinam via AND (não podem sobrescrever `where.OR`).
    const and: Prisma.PropertyWhereInput[] = [];
    if (a.query) {
      const q = a.query;
      and.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { portalTitle: { contains: q, mode: 'insensitive' } },
          { neighborhood: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { internalCode: { contains: q, mode: 'insensitive' } },
        ],
      });
    }
    if (a.maxPriceBRL != null) {
      const cents = BigInt(Math.round(a.maxPriceBRL * 100));
      // teto no preço de venda OU de locação (o que existir no imóvel).
      and.push({ OR: [{ salePriceCents: { lte: cents } }, { rentPriceCents: { lte: cents } }] });
    }
    if (and.length > 0) where.AND = and;

    const rows = await prisma.property.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        internalCode: true,
        title: true,
        neighborhood: true,
        city: true,
        bedrooms: true,
        salePriceCents: true,
        rentPriceCents: true,
      },
    });

    if (rows.length === 0) return 'Nenhum imóvel disponível encontrado com esses critérios.';
    return rows
      .map((p) => {
        const code = p.internalCode ? ` (cód. ${p.internalCode})` : '';
        const beds = p.bedrooms != null ? `, ${p.bedrooms} dorm.` : '';
        return `- ${p.title}${code} — ${p.neighborhood}, ${p.city}${beds} — ${priceLabel(p.salePriceCents, p.rentPriceCents)}`;
      })
      .join('\n');
  },
};
