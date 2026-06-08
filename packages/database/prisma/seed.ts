/**
 * Seed de desenvolvimento.
 *
 * Cria uma imobiliária de demonstração com dono, um corretor e alguns imóveis,
 * suficiente para exercitar o painel e o agente de IA localmente.
 * Idempotente: pode rodar quantas vezes quiser.
 *
 * Uso: `pnpm --filter @anfitri/database db:seed`
 */
import { PropertyPurpose, PropertyType, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_SLUG = 'imobiliaria-demo';

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: DEMO_SLUG },
    update: {},
    create: {
      name: 'Imobiliária Demo',
      slug: DEMO_SLUG,
      plan: 'IMOBILIARIA',
      maxBrokers: 5,
      maxProperties: 100000,
      maxAiMessages: 50000,
      primaryColor: '#0F6E56',
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: 'dono@demo.anfitri.com.br' },
    update: {},
    create: {
      email: 'dono@demo.anfitri.com.br',
      name: 'Maurício (Dono Demo)',
      emailVerified: true,
      role: 'OWNER',
      organizationId: org.id,
    },
  });

  const broker = await prisma.broker.upsert({
    where: { userId: owner.id },
    update: {},
    create: {
      userId: owner.id,
      organizationId: org.id,
      creci: 'CRECI-SP 123456',
      bio: 'Corretor de demonstração.',
      specialties: ['alto-padrão', 'residencial'],
    },
  });

  // Recria os imóveis demo (não há chave natural única para upsert).
  await prisma.property.deleteMany({ where: { organizationId: org.id, source: 'seed' } });

  await prisma.property.createMany({
    data: [
      {
        organizationId: org.id,
        internalCode: 'AP-001',
        title: 'Apartamento 3 quartos no Itaim',
        description: 'Apartamento aconchegante com varanda gourmet e vista para o parque.',
        type: PropertyType.APARTMENT,
        purpose: PropertyPurpose.SALE,
        address: 'Rua Joaquim Floriano',
        number: '100',
        neighborhood: 'Itaim Bibi',
        city: 'São Paulo',
        state: 'SP',
        zipCode: '04534-000',
        bedrooms: 3,
        bathrooms: 2,
        suites: 1,
        parkingSpots: 2,
        totalAreaM2: 110,
        salePriceCents: 1850000_00n,
        hasBalcony: true,
        hasElevator: true,
        tags: ['varanda gourmet', 'vista para o parque'],
        source: 'seed',
      },
      {
        organizationId: org.id,
        internalCode: 'CA-002',
        title: 'Casa em condomínio em Alphaville',
        description: 'Casa espaçosa com piscina e churrasqueira, ideal para famílias.',
        type: PropertyType.CONDO_HOUSE,
        purpose: PropertyPurpose.SALE,
        address: 'Alameda das Acácias',
        number: '50',
        neighborhood: 'Alphaville',
        city: 'Barueri',
        state: 'SP',
        zipCode: '06454-000',
        bedrooms: 4,
        bathrooms: 4,
        suites: 2,
        parkingSpots: 4,
        totalAreaM2: 320,
        salePriceCents: 3200000_00n,
        hasPool: true,
        hasBarbecue: true,
        acceptsPets: true,
        tags: ['piscina', 'aceita pet'],
        source: 'seed',
      },
      {
        organizationId: org.id,
        internalCode: 'AP-003',
        title: 'Studio mobiliado para alugar na Vila Olímpia',
        description: 'Studio compacto e mobiliado, perto do metrô.',
        type: PropertyType.APARTMENT,
        purpose: PropertyPurpose.RENT,
        address: 'Rua Fiandeiras',
        number: '300',
        neighborhood: 'Vila Olímpia',
        city: 'São Paulo',
        state: 'SP',
        zipCode: '04545-005',
        bedrooms: 1,
        bathrooms: 1,
        parkingSpots: 1,
        totalAreaM2: 38,
        rentPriceCents: 3500_00n,
        condoFeeCents: 800_00n,
        isFurnished: true,
        hasElevator: true,
        tags: ['mobiliado', 'perto do metrô'],
        source: 'seed',
      },
    ],
  });

  const lead = await prisma.lead.upsert({
    where: { organizationId_phoneE164: { organizationId: org.id, phoneE164: '+5511999990000' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'João Lead Demo',
      phone: '11999990000',
      phoneE164: '+5511999990000',
      stage: 'NEW',
      source: 'site',
      brokerId: broker.id,
      profile: {
        purpose: 'buy',
        budgetMaxCents: 2000000_00,
        regionsOfInterest: ['Itaim Bibi', 'Vila Olímpia'],
        minBedrooms: 2,
        urgency: 'medium',
      },
    },
  });

  const count = await prisma.property.count({ where: { organizationId: org.id } });
  console.log(`Seed concluído: org=${org.slug} owner=${owner.email} imóveis=${count} lead=${lead.name}`);
}

main()
  .catch((err) => {
    console.error('Seed falhou:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
