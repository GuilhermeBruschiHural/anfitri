import {
  PropertyCategory,
  PropertyCondition,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
  StandardLevel,
} from '@imobia/database';
import { z } from 'zod';

const optionalString = z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  z.string().trim().optional(),
);
const cents = z.number().int().min(0).optional();
const count = z.number().int().min(0).optional();
const area = z.number().min(0).optional();
const stringArray = z.array(z.string()).default([]);
const bool = z.boolean().default(false);

export const commissionSchema = z.object({
  type: z.string(), // Captador | Vendedor | Compartilhada
  brokerId: z.string().optional(),
  purpose: z.string().optional(), // venda | locação | ambos
  percentage: z.number().min(0).max(100).optional(),
  date: z.string().optional(),
});

/**
 * Contrato de criação de imóvel (docs/functions.md §2). Valores monetários em
 * centavos. Strings vazias são tratadas como ausentes.
 */
export const createPropertySchema = z
  .object({
    // Identificação (§2.4)
    internalCode: optionalString,
    altReference: optionalString,
    title: z.string().trim().min(3, 'Informe um título com ao menos 3 caracteres'),
    description: optionalString,
    branch: optionalString,

    // Estrutura / pretensão (§2.2 / §2.4)
    category: z.nativeEnum(PropertyCategory).optional(),
    type: z.nativeEnum(PropertyType),
    purpose: z.nativeEnum(PropertyPurpose),
    status: z.nativeEnum(PropertyStatus).default(PropertyStatus.PROVISIONAL),

    // Proprietário (§2.1)
    ownerName: optionalString,
    ownerEmail: optionalString,
    ownerPhone: optionalString,
    ownerMediaSource: optionalString,
    ownerReportFreq: optionalString,

    // Localização (§2.3)
    address: z.string().trim().min(1, 'Informe o logradouro'),
    number: optionalString,
    complement: optionalString,
    neighborhood: z.string().trim().min(1, 'Informe o bairro'),
    city: z.string().trim().min(1, 'Informe a cidade'),
    state: z.string().trim().min(2, 'Informe o estado').max(2),
    zipCode: z.string().trim().min(1, 'Informe o CEP'),
    latitude: z.number().optional(),
    longitude: z.number().optional(),

    // Características (§2.4)
    iptuPaymentMode: optionalString,
    iptuYearCents: cents,
    insuranceFireCents: cents,
    insuranceTenancyCents: cents,
    standard: z.nativeEnum(StandardLevel).optional(),
    locationStandard: z.nativeEnum(StandardLevel).optional(),
    condition: z.nativeEnum(PropertyCondition).optional(),
    isRented: bool,
    authorizedToSell: bool,
    isExclusive: bool,
    yearBuilt: count,
    yearRenovated: count,
    usedFgtsLast3y: bool,
    acceptsFinancing: bool,
    zoning: optionalString,
    appraisedSaleCents: cents,
    appraisedRentCents: cents,

    // Detalhes / metragem (§2.5)
    totalAreaM2: area,
    usableAreaM2: area,
    commonAreaM2: area,
    privateAreaM2: area,
    solarPosition: optionalString,
    position: optionalString,
    ceilingHeight: optionalString,
    floorsCount: count,
    floorNumber: count,

    // Cômodos (§2.6)
    bedrooms: count,
    bathrooms: count,
    suites: count,
    livingRooms: count,
    parkingSpots: count,
    parkingCovered: count,
    parkingUncovered: count,

    // Grupos de checkboxes
    infrastructure: stringArray,
    services: stringArray,
    leisure: stringArray,
    closets: stringArray,
    flooring: stringArray,

    // Booleans rápidos
    hasPool: bool,
    hasGym: bool,
    hasElevator: bool,
    hasBalcony: bool,
    hasSacada: bool,
    hasBarbecue: bool,
    hasOffice: bool,
    hasJacuzzi: bool,
    hasLavabo: bool,
    reversibleBedroom: bool,
    isFurnished: bool,
    isSemiFurnished: bool,
    acceptsPets: bool,

    tags: stringArray,

    // Valores (§2.4)
    salePriceCents: cents,
    rentPriceCents: cents,
    condoFeeCents: cents,

    // Mídia (§2.7 / §2.8)
    videoUrl: optionalString,
    virtualTourUrl: optionalString,
    floorPlanUrl: optionalString,

    // Publicação (§2.8)
    published: bool,
    notifyOwner: bool,
    featured: bool,
    superFeatured: bool,
    portalTitle: optionalString,
    useTitleOnSite: z.boolean().default(true),
    publishOnSite: bool,
    publishValueMode: optionalString,
    portals: stringArray,

    // Comissões (§2.9)
    commissions: z.array(commissionSchema).optional(),
    commercialCondition: optionalString,
  })
  .refine((data) => !data.published || data.authorizedToSell, {
    message: 'Só é possível anunciar imóveis autorizados para comercialização (§2.8)',
    path: ['published'],
  });

export type CreatePropertyInput = z.input<typeof createPropertySchema>;
export type CreatePropertyData = z.output<typeof createPropertySchema>;

const emptyToUndefined = (v: unknown) => (v === '' || v == null ? undefined : v);

/** Filtros da listagem de imóveis (query string). Strings vazias = sem filtro. */
export const propertyQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  status: z.preprocess(emptyToUndefined, z.nativeEnum(PropertyStatus).optional()),
  type: z.preprocess(emptyToUndefined, z.nativeEnum(PropertyType).optional()),
  purpose: z.preprocess(emptyToUndefined, z.nativeEnum(PropertyPurpose).optional()),
});

export type PropertyQuery = z.output<typeof propertyQuerySchema>;
