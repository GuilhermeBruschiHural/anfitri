import { prisma } from '@imobia/database';
import { centsToBRL } from '@imobia/shared';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({ internalCode: z.string().trim().min(1) });

/** Detalhe de um imóvel pelo código interno — escopado na org do contexto. */
export const propertyDetailTool: AgentTool = {
  name: 'detalhe_imovel',
  description: 'Retorna os detalhes de um imóvel a partir do código interno informado pelo cliente.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['internalCode'],
    properties: { internalCode: { type: 'string', description: 'Código interno do imóvel' } },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) return 'Informe o código do imóvel.';

    const p = await prisma.property.findFirst({
      where: {
        organizationId: ctx.organizationId, // sempre do contexto
        internalCode: parsed.data.internalCode,
        deletedAt: null,
      },
      select: {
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
      },
    });
    if (!p) return 'Imóvel não encontrado com esse código.';
    if (p.status !== 'AVAILABLE') return `O imóvel "${p.title}" não está mais disponível.`;

    const parts = [
      `${p.title} — ${p.neighborhood}, ${p.city}/${p.state}.`,
      p.bedrooms != null ? `${p.bedrooms} dorm.` : '',
      p.bathrooms != null ? `${p.bathrooms} banh.` : '',
      p.parkingSpots != null ? `${p.parkingSpots} vaga(s).` : '',
      p.usableAreaM2 != null ? `${p.usableAreaM2} m².` : '',
      p.salePriceCents ? `Venda: ${centsToBRL(Number(p.salePriceCents))}.` : '',
      p.rentPriceCents ? `Locação: ${centsToBRL(Number(p.rentPriceCents))}/mês.` : '',
      p.condoFeeCents ? `Condomínio: ${centsToBRL(Number(p.condoFeeCents))}.` : '',
    ].filter(Boolean);
    return parts.join(' ');
  },
};
