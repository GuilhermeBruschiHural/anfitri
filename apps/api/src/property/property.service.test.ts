import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreatePropertyData } from '@imobia/shared';

const { createMock, findManyMock, findFirstMock, updateMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
  findManyMock: vi.fn(),
  findFirstMock: vi.fn(),
  updateMock: vi.fn(),
}));

vi.mock('@imobia/database', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@imobia/database')>();
  return {
    // reaproveita os enums reais (PropertyType/Purpose/Status) que o property-csv usa
    ...actual,
    prisma: {
      property: {
        create: createMock,
        findMany: findManyMock,
        findFirst: findFirstMock,
        update: updateMock,
      },
    },
    Prisma: { JsonNull: 'JsonNull' },
  };
});

import { PropertyService } from './property.service';

const baseData = {
  title: 'Apartamento teste',
  type: 'APARTMENT',
  purpose: 'SALE',
  status: 'PROVISIONAL',
  address: 'Rua X',
  neighborhood: 'Centro',
  city: 'Londrina',
  state: 'PR',
  zipCode: '86000-000',
  infrastructure: [],
  services: [],
  leisure: [],
  closets: [],
  flooring: [],
  tags: [],
  portals: [],
  salePriceCents: 18500000,
} as unknown as CreatePropertyData;

describe('PropertyService', () => {
  let service: PropertyService;

  beforeEach(() => {
    createMock.mockReset();
    findManyMock.mockReset();
    findFirstMock.mockReset();
    updateMock.mockReset();
    // default: sem imóveis existentes → auto-código começa em -0001.
    findManyMock.mockResolvedValue([]);
    service = new PropertyService();
  });

  it('converte centavos para BigInt e injeta a organização no create', async () => {
    createMock.mockResolvedValue({ id: 'prop-1' });

    const result = await service.create('org-1', baseData);

    expect(result).toEqual({ id: 'prop-1' });
    const arg = createMock.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.organizationId).toBe('org-1');
    expect(arg.data.source).toBe('manual');
    expect(arg.data.salePriceCents).toBe(BigInt(18500000));
    expect(arg.data.rentPriceCents).toBeNull();
    // não vaza centavos como número para o Prisma
    expect(typeof arg.data.salePriceCents).toBe('bigint');
  });

  it('gera código interno sequencial quando ausente (AP-0001)', async () => {
    findManyMock.mockResolvedValue([]); // nenhum imóvel com prefixo AP- ainda
    createMock.mockResolvedValue({ id: 'prop-1' });

    await service.create('org-1', baseData); // baseData.type = APARTMENT, sem internalCode

    const arg = createMock.mock.calls[0]![0] as { data: { internalCode?: string } };
    expect(arg.data.internalCode).toBe('AP-0001');
    // escopa a busca do próximo código na org + prefixo do tipo
    const findWhere = findManyMock.mock.calls[0]![0].where as Record<string, unknown>;
    expect(findWhere.organizationId).toBe('org-1');
    expect(findWhere.internalCode).toEqual({ startsWith: 'AP-' });
  });

  it('incrementa a partir do maior código existente', async () => {
    findManyMock.mockResolvedValue([
      { internalCode: 'AP-0003' },
      { internalCode: 'AP-0001' },
      { internalCode: 'AP-invalido' }, // ignorado (não casa o padrão)
    ]);
    createMock.mockResolvedValue({ id: 'prop-2' });

    await service.create('org-1', baseData);

    const arg = createMock.mock.calls[0]![0] as { data: { internalCode?: string } };
    expect(arg.data.internalCode).toBe('AP-0004');
  });

  it('respeita o código informado pelo usuário (sem auto-gerar)', async () => {
    createMock.mockResolvedValue({ id: 'prop-3' });

    await service.create('org-1', { ...baseData, internalCode: 'MEU-99' } as CreatePropertyData);

    expect(findManyMock).not.toHaveBeenCalled(); // não busca próximo código
    const arg = createMock.mock.calls[0]![0] as { data: { internalCode?: string } };
    expect(arg.data.internalCode).toBe('MEU-99');
  });

  it('mapeia BigInt para number na listagem', async () => {
    findManyMock.mockResolvedValue([
      {
        id: 'p1',
        internalCode: null,
        title: 'A',
        type: 'APARTMENT',
        purpose: 'SALE',
        status: 'AVAILABLE',
        neighborhood: 'Centro',
        city: 'Londrina',
        salePriceCents: BigInt(18500000),
        rentPriceCents: null,
        createdAt: new Date('2026-06-09T00:00:00Z'),
      },
    ]);

    const rows = await service.list('org-1');

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: 'org-1', deletedAt: null } }),
    );
    expect(rows[0]!.salePriceCents).toBe(18500000);
    expect(typeof rows[0]!.salePriceCents).toBe('number');
    expect(rows[0]!.rentPriceCents).toBeNull();
  });

  it('aplica filtros (busca textual + status) na listagem', async () => {
    findManyMock.mockResolvedValue([]);
    await service.list('org-1', { q: 'itaim', status: 'AVAILABLE' });
    const where = (findManyMock.mock.calls[0]![0] as { where: Record<string, unknown> }).where;
    expect(where.organizationId).toBe('org-1');
    expect(where.status).toBe('AVAILABLE');
    expect(Array.isArray(where.OR)).toBe(true);
  });

  it('findOne retorna null quando não encontra', async () => {
    findFirstMock.mockResolvedValue(null);
    expect(await service.findOne('org-1', 'x')).toBeNull();
  });

  it('findOne mapeia BigInt para number no detalhe', async () => {
    findFirstMock.mockResolvedValue({
      id: 'p1',
      title: 'Casa',
      salePriceCents: BigInt(320000000),
      rentPriceCents: null,
      condoFeeCents: null,
      iptuYearCents: BigInt(50000),
      insuranceFireCents: null,
      insuranceTenancyCents: null,
      appraisedSaleCents: null,
      appraisedRentCents: null,
      photos: [],
    });
    const detail = await service.findOne('org-1', 'p1');
    expect(detail?.salePriceCents).toBe(320000000);
    expect(detail?.iptuYearCents).toBe(50000);
    expect(detail?.rentPriceCents).toBeNull();
    expect(typeof detail?.salePriceCents).toBe('number');
  });

  it('update converte centavos e atualiza por id quando a org é dona', async () => {
    findFirstMock.mockResolvedValue({ id: 'prop-1' });
    updateMock.mockResolvedValue({ id: 'prop-1' });

    const result = await service.update('org-1', 'prop-1', baseData);

    expect(result).toEqual({ id: 'prop-1' });
    const arg = updateMock.mock.calls[0]![0] as {
      where: { id: string };
      data: Record<string, unknown>;
    };
    expect(arg.where).toEqual({ id: 'prop-1' });
    expect(arg.data.salePriceCents).toBe(BigInt(18500000));
    // não sobrescreve organizationId nem source na edição
    expect(arg.data.organizationId).toBeUndefined();
    expect(arg.data.source).toBeUndefined();
  });

  it('update retorna null quando o imóvel não é da organização', async () => {
    findFirstMock.mockResolvedValue(null);
    expect(await service.update('org-1', 'prop-x', baseData)).toBeNull();
    expect(updateMock).not.toHaveBeenCalled();
  });

  describe('importCsv', () => {
    it('importa linhas válidas convertendo dinheiro BR e enums pt-BR', async () => {
      findManyMock.mockResolvedValue([]); // nenhum código existente na org
      createMock.mockResolvedValue({ id: 'p' });
      const csv =
        'codigo,titulo,tipo,finalidade,endereco,bairro,cidade,uf,cep,quartos,valor_venda\n' +
        'A1,Apto no Centro,Apartamento,Venda,Rua X,Centro,Londrina,pr,86000-000,3,"R$ 450.000,00"\n';
      const res = await service.importCsv('org-1', csv);
      expect(res.imported).toBe(1);
      expect(res.errors).toEqual([]);
      const data = createMock.mock.calls[0]![0].data as Record<string, unknown>;
      expect(data.source).toBe('csv-import');
      expect(data.type).toBe('APARTMENT');
      expect(data.purpose).toBe('SALE');
      expect(data.status).toBe('AVAILABLE'); // default do catálogo importado
      expect(data.state).toBe('PR'); // uf normalizada
      expect(data.bedrooms).toBe(3);
      expect(data.salePriceCents).toBe(BigInt(45000000)); // 450.000,00 → centavos
    });

    it('pula códigos internos duplicados (na org e repetidos no arquivo)', async () => {
      // "B2" já existe na org
      findManyMock.mockResolvedValue([{ internalCode: 'B2' }]);
      createMock.mockResolvedValue({ id: 'p' });
      const csv =
        'codigo,titulo,tipo,finalidade,endereco,bairro,cidade,uf,cep\n' +
        'B2,Casa dup,Casa,Venda,Rua Y,Jd,Londrina,PR,86000-000\n' +
        'C3,Casa nova,Casa,Venda,Rua Z,Jd,Londrina,PR,86000-000\n' +
        'c3,Casa repetida no arquivo,Casa,Venda,Rua W,Jd,Londrina,PR,86000-000\n';
      const res = await service.importCsv('org-1', csv);
      expect(res.imported).toBe(1); // só C3
      expect(res.skipped).toBe(2); // B2 (org) + c3 (arquivo, case-insensitive)
      expect(createMock).toHaveBeenCalledTimes(1);
    });

    it('reporta erros de linha (tipo desconhecido, faltando campo obrigatório)', async () => {
      findManyMock.mockResolvedValue([]);
      createMock.mockResolvedValue({ id: 'p' });
      const csv =
        'titulo,tipo,finalidade,endereco,bairro,cidade,uf,cep\n' +
        'Sem cidade,Casa,Venda,Rua Q,Centro,,PR,86000-000\n' + // cidade vazia → erro do schema
        'Tipo errado,Nave espacial,Venda,Rua R,Centro,Londrina,PR,86000-000\n'; // tipo inválido
      const res = await service.importCsv('org-1', csv);
      expect(res.imported).toBe(0);
      expect(res.errors).toHaveLength(2);
      expect(res.errors[1]!.reason).toContain('tipo desconhecido');
    });

    it('rejeita CSV sem coluna de título', async () => {
      findManyMock.mockResolvedValue([]);
      await expect(service.importCsv('org-1', 'tipo,cidade\nCasa,Londrina\n')).rejects.toThrow(
        /título/,
      );
    });
  });
});
