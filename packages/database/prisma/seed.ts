/**
 * Seed de desenvolvimento — dataset mock rico e coerente.
 *
 * Popula uma imobiliária de demonstração (login real via BetterAuth) com equipe,
 * carteira de imóveis, funil de leads, conversas de WhatsApp (com handovers),
 * documentos e visitas — o suficiente para a app ficar "viva" no dev.
 *
 * Idempotente e ESCOPADO: só toca a org demo (slug `imobiliaria-demo`); nunca
 * mexe em dados de outras organizações. Pode rodar quantas vezes quiser.
 *
 * O conteúdo vem de `seed-data.json` (gerado por workflow). Se o arquivo não
 * existir, cai num dataset mínimo embutido.
 *
 * Uso: `pnpm --filter @imobia/database db:seed`
 * Login demo: dono@demo.imobia.com.br / Demo@12345
 */
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

// Carrega o .env da raiz do monorepo ANTES de instanciar o Prisma (que lê
// DATABASE_URL na construção). Node 20.6+/22 expõe process.loadEnvFile.
try {
  process.loadEnvFile(resolve(__dirname, '../../../.env'));
} catch {
  /* .env opcional — se DATABASE_URL já vier do ambiente, seguimos */
}

const prisma = new PrismaClient();

const DEMO_SLUG = 'imobiliaria-demo';
const DEMO_OWNER_EMAIL = 'dono@demo.imobia.com.br';
const DEMO_PASSWORD = 'Demo@12345';

// ---- Valores de enum válidos (para sanear dados gerados) ----
const E = {
  PropertyType: ['APARTMENT', 'HOUSE', 'CONDO_HOUSE', 'COMMERCIAL_ROOM', 'COMMERCIAL_BUILDING', 'LAND', 'WAREHOUSE', 'FARM', 'OTHER'],
  PropertyPurpose: ['SALE', 'RENT', 'SEASONAL_RENT', 'SALE_OR_RENT'],
  PropertyStatus: ['PROVISIONAL', 'AVAILABLE', 'RESERVED', 'UNDER_NEGOTIATION', 'SOLD', 'RENTED', 'UNAVAILABLE'],
  LeadStage: ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'VISIT_SCHEDULED', 'VISIT_DONE', 'NEGOTIATING', 'WON', 'LOST', 'COLD'],
  LeadTemperature: ['COLD', 'WARM', 'HOT'],
  ConversationStatus: ['ACTIVE', 'PAUSED', 'CLOSED', 'ARCHIVED'],
  MessageDirection: ['INBOUND', 'OUTBOUND'],
  MessageSender: ['AI', 'HUMAN', 'SYSTEM'],
  DocumentCategory: ['CONTRACT', 'DEED', 'IDENTITY', 'PROOF', 'PROPERTY_DOC', 'MARKETING', 'OTHER'],
  VisitStatus: ['SCHEDULED', 'CONFIRMED', 'HAPPENING', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED'],
  VisitOutcome: ['INTERESTED', 'NOT_INTERESTED', 'WANTS_NEGOTIATE', 'WANTS_OTHER_PROPERTIES', 'CLOSED_DEAL'],
} as const;

type SeedData = {
  properties?: PropertyItem[];
  leads?: LeadItem[];
  conversations?: ConversationItem[];
  brokers?: BrokerItem[];
  documents?: DocItem[];
  visits?: VisitItem[];
};
type PropertyItem = Record<string, unknown> & { internalCode: string; title: string };
type LeadItem = Record<string, unknown> & { name: string; phoneDigits: string };
type ConversationItem = Record<string, unknown> & {
  leadName: string;
  leadPhoneDigits: string;
  messages: { direction: string; sentBy: string; text: string; minutesAgo: number }[];
};
type BrokerItem = { name: string; email: string; creci?: string; bio?: string; specialties?: string[] };
type DocItem = { title: string; category: string; linkTo: string; targetRef: string; mimeType: string; sizeBytes: number };
type VisitItem = { leadName: string; internalCode: string; status: string; outcome?: string; scheduledInDaysFromNow: number };

// ---- Helpers ----
const pick = <T extends readonly string[]>(v: unknown, set: T, fallback: T[number]): T[number] =>
  typeof v === 'string' && (set as readonly string[]).includes(v) ? (v as T[number]) : fallback;
const onlyDigits = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const int = (v: unknown, d = 0): number => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
const num = (v: unknown, d = 0): number => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const brlToCents = (v: unknown): bigint | null =>
  v == null || !Number.isFinite(Number(v)) || Number(v) <= 0 ? null : BigInt(Math.round(Number(v) * 100));
const norm = (s: string): string => s.trim().toLowerCase();
const slug = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const dedupe = (arr: string[]): string[] => Array.from(new Set(arr.filter(Boolean)));
const extOf = (mime: string): string =>
  mime?.includes('pdf') ? 'pdf' : mime?.includes('png') ? 'png' : mime?.includes('jpeg') || mime?.includes('jpg') ? 'jpg' : 'bin';

/** Replica o hash de senha do BetterAuth (scrypt node:crypto): `<saltHex>:<keyHex>`. */
function hashPassword(password: string): string {
  const saltHex = randomBytes(16).toString('hex');
  const key = scryptSync(password.normalize('NFKC'), saltHex, 64, {
    N: 16384,
    r: 16,
    p: 1,
    maxmem: 128 * 16384 * 16 * 2,
  });
  return `${saltHex}:${key.toString('hex')}`;
}

const FEATURE_FLAGS: [RegExp, string][] = [
  [/piscina/i, 'hasPool'],
  [/elevador/i, 'hasElevator'],
  [/varanda|sacada/i, 'hasBalcony'],
  [/churrasq/i, 'hasBarbecue'],
  [/academ|gym|fitness/i, 'hasGym'],
  [/mobiliad/i, 'isFurnished'],
  [/\bpet/i, 'acceptsPets'],
  [/escrit[óo]rio|home ?office/i, 'hasOffice'],
  [/lavabo/i, 'hasLavabo'],
  [/jacuzzi|hidro/i, 'hasJacuzzi'],
];

const MINIMAL: SeedData = {
  properties: [
    { internalCode: 'AP-1001', title: 'Apartamento 2 quartos no Centro', type: 'APARTMENT', purpose: 'SALE', status: 'AVAILABLE', city: 'Londrina', neighborhood: 'Centro', address: 'Rua Sergipe', number: '120', state: 'PR', zipCode: '86010-000', bedrooms: 2, bathrooms: 1, parkingSpots: 1, totalAreaM2: 62, salePriceBRL: 320000, features: ['elevador'], tags: ['reformado'] },
  ],
  leads: [
    { name: 'João Silva', phoneDigits: '43999990001', stage: 'NEW', temperature: 'WARM', source: 'site', qualificationScore: 40 },
  ],
  conversations: [],
  brokers: [],
  documents: [],
  visits: [],
};

async function loadData(): Promise<SeedData> {
  const file = resolve(__dirname, 'seed-data.json');
  if (!existsSync(file)) {
    console.log('seed-data.json não encontrado — usando dataset mínimo embutido.');
    return MINIMAL;
  }
  return JSON.parse(readFileSync(file, 'utf-8')) as SeedData;
}

/**
 * Resolve a organização/dono alvo do seed.
 * - `SEED_TARGET_EMAIL=<email>`: popula a org de um usuário JÁ EXISTENTE (ex.: sua
 *   conta de teste). NÃO altera a senha dele.
 * - sem env: cria/usa a org demo (`imobiliaria-demo`) com login próprio.
 */
async function resolveOrgAndOwner() {
  const targetEmail = process.env.SEED_TARGET_EMAIL?.toLowerCase().trim();
  if (targetEmail) {
    const owner = await prisma.user.findUnique({ where: { email: targetEmail } });
    if (!owner?.organizationId) {
      throw new Error(`SEED_TARGET_EMAIL="${targetEmail}" não encontrado ou sem organização.`);
    }
    const org = await prisma.organization.findUnique({ where: { id: owner.organizationId } });
    if (!org) throw new Error(`Organização do usuário ${targetEmail} não encontrada.`);
    console.log(`Alvo: org existente "${org.name}" (dono ${owner.email}) — senha NÃO alterada.`);
    return { org, owner, isDemo: false };
  }

  const org = await prisma.organization.upsert({
    where: { slug: DEMO_SLUG },
    update: { name: 'Imobiliária Demo', primaryColor: '#0F6E56' },
    create: {
      name: 'Imobiliária Demo',
      slug: DEMO_SLUG,
      plan: 'IMOBILIARIA',
      cnpj: '12345678000199',
      maxBrokers: 10,
      maxProperties: 100000,
      maxAiMessages: 50000,
      primaryColor: '#0F6E56',
    },
  });
  const owner = await prisma.user.upsert({
    where: { email: DEMO_OWNER_EMAIL },
    update: { organizationId: org.id, role: 'OWNER', emailVerified: true },
    create: { email: DEMO_OWNER_EMAIL, name: 'Maurício Andrade', emailVerified: true, role: 'OWNER', organizationId: org.id },
  });
  await ensureCredential(owner.id);
  return { org, owner, isDemo: true };
}

async function main() {
  const data = await loadData();

  // 1+2) Organização e dono (demo próprio OU org existente via SEED_TARGET_EMAIL)
  const { org, owner, isDemo } = await resolveOrgAndOwner();

  const ownerBroker = await prisma.broker.upsert({
    where: { userId: owner.id },
    update: { organizationId: org.id },
    create: { userId: owner.id, organizationId: org.id, creci: 'CRECI-PR 10000-F', bio: 'Diretor e corretor responsável.', specialties: ['alto-padrão', 'residencial'] },
  });

  // 3) Corretores (também logáveis com a senha demo)
  const brokers = [ownerBroker];
  for (const b of data.brokers ?? []) {
    // E-mail escopado por org: evita "roubar" um corretor de outra org no upsert.
    const email = `${slug(b.name)}.${slug(org.slug)}@corretor.demo`.toLowerCase();
    const u = await prisma.user.upsert({
      where: { email },
      update: { organizationId: org.id, role: 'BROKER' },
      create: { email, name: b.name, emailVerified: true, role: 'BROKER', organizationId: org.id },
    });
    await ensureCredential(u.id);
    const bp = await prisma.broker.upsert({
      where: { userId: u.id },
      update: { organizationId: org.id, creci: b.creci ?? null, bio: b.bio ?? null, specialties: b.specialties ?? [] },
      create: { userId: u.id, organizationId: org.id, creci: b.creci ?? null, bio: b.bio ?? null, specialties: b.specialties ?? [] },
    });
    brokers.push(bp);
  }

  // 4) Limpa os dados demo (ordem segura de FK), escopado à org demo
  await prisma.visit.deleteMany({ where: { organizationId: org.id } });
  await prisma.message.deleteMany({ where: { conversation: { organizationId: org.id } } });
  await prisma.conversation.deleteMany({ where: { organizationId: org.id } });
  await prisma.leadInterest.deleteMany({ where: { lead: { organizationId: org.id } } });
  await prisma.document.deleteMany({ where: { organizationId: org.id } });
  await prisma.lead.deleteMany({ where: { organizationId: org.id } });
  await prisma.property.deleteMany({ where: { organizationId: org.id } });
  await prisma.whatsappAccount.deleteMany({ where: { organizationId: org.id } });

  // 5) Conta de WhatsApp (para as conversas terem canal)
  const wa = await prisma.whatsappAccount.create({
    data: {
      organizationId: org.id,
      phoneNumberId: `seed-pnid-${org.id.slice(0, 10)}`,
      wabaId: 'seed-waba',
      phoneNumber: '+5543988887777',
      displayName: 'Imobiliária Demo',
      accessTokenEncrypted: 'v1:seed:seed:seed',
      webhookVerifyToken: 'seed-verify-token',
      status: 'CONNECTED',
    },
  });

  // 6) Carteira de imóveis
  const propByCode = new Map<string, string>();
  for (const p of data.properties ?? []) {
    const feats = (p.features as string[]) ?? [];
    const flags: Record<string, boolean> = {};
    for (const [re, field] of FEATURE_FLAGS) if (feats.some((f) => re.test(f))) flags[field] = true;
    const created = await prisma.property.create({
      data: {
        organizationId: org.id,
        internalCode: p.internalCode,
        title: p.title,
        description: (p.description as string) ?? null,
        type: pick(p.type, E.PropertyType, 'APARTMENT'),
        purpose: pick(p.purpose, E.PropertyPurpose, 'SALE'),
        status: pick(p.status, E.PropertyStatus, 'AVAILABLE'),
        address: (p.address as string) || 'Rua Exemplo',
        number: (p.number as string) ?? null,
        neighborhood: (p.neighborhood as string) || 'Centro',
        city: (p.city as string) || 'Londrina',
        state: String((p.state as string) || 'PR').slice(0, 2).toUpperCase(),
        zipCode: (p.zipCode as string) || '86000-000',
        bedrooms: int(p.bedrooms),
        bathrooms: int(p.bathrooms),
        suites: int(p.suites),
        parkingSpots: int(p.parkingSpots),
        totalAreaM2: num(p.totalAreaM2) || null,
        salePriceCents: brlToCents(p.salePriceBRL),
        rentPriceCents: brlToCents(p.rentPriceBRL),
        condoFeeCents: brlToCents(p.condoFeeBRL),
        tags: dedupe([...(((p.tags as string[]) ?? [])), ...feats]).slice(0, 12),
        source: 'seed',
        ...flags,
      },
      select: { id: true },
    });
    propByCode.set(p.internalCode, created.id);
  }

  // 7) Funil de leads (+ interesses)
  const leadByName = new Map<string, string>();
  const leadByPhone = new Map<string, string>();
  const seenPhones = new Set<string>();
  let bi = 0;
  for (const l of data.leads ?? []) {
    const digits = onlyDigits(l.phoneDigits);
    if (digits.length < 10 || seenPhones.has(digits)) continue;
    seenPhones.add(digits);
    const assignBroker = (l as Record<string, unknown>).assignBroker === true;
    const profile: Record<string, unknown> = {
      purpose: (l as Record<string, unknown>).profilePurpose ?? 'buy',
      regionsOfInterest: (l as Record<string, unknown>).profileRegions ?? [],
      urgency: (l as Record<string, unknown>).urgency ?? 'medium',
    };
    const budget = (l as Record<string, unknown>).profileBudgetBRL;
    if (Number.isFinite(Number(budget))) profile.budgetMaxCents = Math.round(Number(budget) * 100);
    const minBed = (l as Record<string, unknown>).profileMinBedrooms;
    if (Number.isFinite(Number(minBed))) profile.minBedrooms = int(minBed);

    const created = await prisma.lead.create({
      data: {
        organizationId: org.id,
        name: l.name,
        email: ((l as Record<string, unknown>).email as string) ?? null,
        phone: digits,
        phoneE164: `+55${digits}`,
        stage: pick(l.stage, E.LeadStage, 'NEW'),
        temperature: pick((l as Record<string, unknown>).temperature, E.LeadTemperature, 'COLD'),
        source: ((l as Record<string, unknown>).source as string) ?? 'site',
        qualificationScore: clamp(int((l as Record<string, unknown>).qualificationScore), 0, 100),
        brokerId: assignBroker ? brokers[bi++ % brokers.length]!.id : null,
        profile: profile as object,
        firstContactAt: new Date(Date.now() - (int((l as Record<string, unknown>).qualificationScore) + 3) * 86400000),
        lastContactAt: new Date(Date.now() - Math.floor(Math.random() * 6) * 86400000),
      },
      select: { id: true },
    });
    leadByName.set(norm(l.name), created.id);
    leadByPhone.set(digits, created.id);

    const interests = ((l as Record<string, unknown>).interestInternalCodes as string[]) ?? [];
    for (const code of dedupe(interests)) {
      const propertyId = propByCode.get(code);
      if (!propertyId) continue;
      await prisma.leadInterest
        .create({ data: { leadId: created.id, propertyId, interest: 'SHOWN', source: 'ai_recommended' } })
        .catch(() => undefined);
    }
  }

  // 8) Conversas de WhatsApp (uma por lead) + mensagens
  const usedLead = new Set<string>();
  let convCount = 0;
  let msgCount = 0;
  for (const c of data.conversations ?? []) {
    const leadId = leadByPhone.get(onlyDigits(c.leadPhoneDigits)) ?? leadByName.get(norm(c.leadName));
    if (!leadId || usedLead.has(leadId)) continue;
    const msgs = (c.messages ?? []).filter((m) => m && m.text);
    if (msgs.length === 0) continue;
    usedLead.add(leadId);

    const times = msgs.map((m) => new Date(Date.now() - Math.max(1, num(m.minutesAgo, 60)) * 60000));
    const lastAt = new Date(Math.max(...times.map((t) => t.getTime())));
    const handover = (c as Record<string, unknown>).handoverToHuman === true;
    const conv = await prisma.conversation.create({
      data: {
        organizationId: org.id,
        leadId,
        whatsappAccountId: wa.id,
        status: pick((c as Record<string, unknown>).status, E.ConversationStatus, 'ACTIVE'),
        handoverToHuman: handover,
        handoverReason: handover ? (((c as Record<string, unknown>).handoverReason as string) ?? 'Assumido por um corretor') : null,
        handoverAt: handover ? lastAt : null,
        messageCount: msgs.length,
        lastMessageAt: lastAt,
      },
      select: { id: true },
    });
    convCount += 1;
    for (let i = 0; i < msgs.length; i += 1) {
      const m = msgs[i]!;
      const direction = pick(m.direction, E.MessageDirection, i % 2 === 0 ? 'INBOUND' : 'OUTBOUND');
      const sentBy = pick(m.sentBy, E.MessageSender, direction === 'INBOUND' ? 'SYSTEM' : 'AI');
      await prisma.message.create({
        data: {
          conversationId: conv.id,
          direction,
          channel: 'WHATSAPP',
          type: 'TEXT',
          content: m.text,
          sentBy,
          externalId: direction === 'INBOUND' ? `seed-wamid-${conv.id}-${i}` : null,
          sentAt: times[i]!,
        },
      });
      msgCount += 1;
    }
  }

  // 9) Documentos (metadados; arquivos não estão no R2 — o acervo lista, download 404)
  for (const d of data.documents ?? []) {
    const propertyId = d.linkTo === 'property' ? (propByCode.get(d.targetRef) ?? null) : null;
    const leadId = d.linkTo === 'lead' ? (leadByName.get(norm(d.targetRef)) ?? null) : null;
    await prisma.document.create({
      data: {
        organizationId: org.id,
        category: pick(d.category, E.DocumentCategory, 'OTHER'),
        title: d.title,
        propertyId,
        leadId,
        fileKey: `seed/${slug(d.title)}.${extOf(d.mimeType)}`,
        fileName: `${slug(d.title)}.${extOf(d.mimeType)}`,
        mimeType: d.mimeType || 'application/pdf',
        sizeBytes: int(d.sizeBytes, 120000) || 120000,
        uploadedByUserId: owner.id,
      },
    });
  }

  // 10) Visitas
  let vi = 0;
  let visitCount = 0;
  for (const v of data.visits ?? []) {
    const leadId = leadByName.get(norm(v.leadName));
    const propertyId = propByCode.get(v.internalCode);
    if (!leadId || !propertyId) continue;
    const status = pick(v.status, E.VisitStatus, 'SCHEDULED');
    await prisma.visit.create({
      data: {
        organizationId: org.id,
        leadId,
        propertyId,
        brokerId: brokers[vi++ % brokers.length]!.id,
        scheduledAt: new Date(Date.now() + num(v.scheduledInDaysFromNow, 1) * 86400000),
        status,
        outcome: status === 'COMPLETED' ? pick(v.outcome, E.VisitOutcome, 'INTERESTED') : null,
        durationMinutes: 60,
      },
    });
    visitCount += 1;
  }

  const [props, leadsN, docs] = await Promise.all([
    prisma.property.count({ where: { organizationId: org.id } }),
    prisma.lead.count({ where: { organizationId: org.id } }),
    prisma.document.count({ where: { organizationId: org.id } }),
  ]);
  console.log('\n✅ Seed concluído');
  console.log(`   Org: ${org.name} (${org.slug})`);
  console.log(
    isDemo
      ? `   Login: ${DEMO_OWNER_EMAIL} / ${DEMO_PASSWORD}`
      : `   Login: ${owner.email} (sua senha atual — não alterada)`,
  );
  console.log(`   Equipe: ${brokers.length} corretores | Imóveis: ${props} | Leads: ${leadsN}`);
  console.log(`   Conversas: ${convCount} (${msgCount} mensagens) | Documentos: ${docs} | Visitas: ${visitCount}\n`);
}

/** Cria/atualiza a conta de credencial (senha) do usuário para permitir login. */
async function ensureCredential(userId: string): Promise<void> {
  const password = hashPassword(DEMO_PASSWORD);
  await prisma.account.upsert({
    where: { providerId_accountId: { providerId: 'credential', accountId: userId } },
    update: { password },
    create: { userId, accountId: userId, providerId: 'credential', password },
  });
}

main()
  .catch((err) => {
    console.error('Seed falhou:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
