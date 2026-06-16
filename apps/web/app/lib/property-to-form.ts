import type { PropertyFormInitial } from '../_components/property-form';

/** Imóvel cru retornado por GET /api/properties/:id (centavos como number). */
export type RawProperty = {
  title: string;
  internalCode: string | null;
  altReference: string | null;
  branch: string | null;
  description: string | null;
  type: string;
  purpose: string;
  status: string;
  category: string | null;
  standard: string | null;
  locationStandard: string | null;
  condition: string | null;
  iptuPaymentMode: string | null;
  ownerReportFreq: string | null;
  publishValueMode: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhone: string | null;
  ownerMediaSource: string | null;
  address: string;
  number: string | null;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  zoning: string | null;
  solarPosition: string | null;
  ceilingHeight: string | null;
  portalTitle: string | null;
  commercialCondition: string | null;
  yearBuilt: number | null;
  yearRenovated: number | null;
  floorsCount: number | null;
  floorNumber: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  suites: number | null;
  livingRooms: number | null;
  parkingSpots: number | null;
  parkingCovered: number | null;
  parkingUncovered: number | null;
  totalAreaM2: number | null;
  usableAreaM2: number | null;
  commonAreaM2: number | null;
  privateAreaM2: number | null;
  salePriceCents: number | null;
  rentPriceCents: number | null;
  condoFeeCents: number | null;
  iptuYearCents: number | null;
  insuranceFireCents: number | null;
  insuranceTenancyCents: number | null;
  appraisedSaleCents: number | null;
  appraisedRentCents: number | null;
  infrastructure: string[];
  services: string[];
  leisure: string[];
  closets: string[];
  flooring: string[];
  portals: string[];
  isRented: boolean;
  authorizedToSell: boolean;
  isExclusive: boolean;
  usedFgtsLast3y: boolean;
  acceptsFinancing: boolean;
  hasPool: boolean;
  hasGym: boolean;
  hasElevator: boolean;
  hasBalcony: boolean;
  hasSacada: boolean;
  hasBarbecue: boolean;
  hasOffice: boolean;
  hasJacuzzi: boolean;
  hasLavabo: boolean;
  reversibleBedroom: boolean;
  isFurnished: boolean;
  isSemiFurnished: boolean;
  acceptsPets: boolean;
  published: boolean;
  notifyOwner: boolean;
  featured: boolean;
  superFeatured: boolean;
  useTitleOnSite: boolean;
  publishOnSite: boolean;
};

const s = (v: string | null) => v ?? '';
const n = (v: number | null) => (v != null ? String(v) : '');
// Centavos -> string em formato BR que o brlToCents reconverte (ex.: 18500000 -> "185000,00").
const money = (v: number | null) => (v != null ? (v / 100).toFixed(2).replace('.', ',') : '');

/** Converte um imóvel existente no estado inicial do PropertyForm (modo edição). */
export function propertyToFormInitial(p: RawProperty): PropertyFormInitial {
  return {
    text: {
      title: p.title,
      internalCode: s(p.internalCode),
      altReference: s(p.altReference),
      branch: s(p.branch),
      description: s(p.description),
      type: p.type,
      purpose: p.purpose,
      status: p.status,
      category: s(p.category),
      standard: s(p.standard),
      locationStandard: s(p.locationStandard),
      condition: s(p.condition),
      iptuPaymentMode: s(p.iptuPaymentMode),
      ownerReportFreq: s(p.ownerReportFreq),
      publishValueMode: s(p.publishValueMode),
      ownerName: s(p.ownerName),
      ownerEmail: s(p.ownerEmail),
      ownerPhone: s(p.ownerPhone),
      ownerMediaSource: s(p.ownerMediaSource),
      address: p.address,
      number: s(p.number),
      complement: s(p.complement),
      neighborhood: p.neighborhood,
      city: p.city,
      state: p.state,
      zipCode: p.zipCode,
      zoning: s(p.zoning),
      solarPosition: s(p.solarPosition),
      ceilingHeight: s(p.ceilingHeight),
      portalTitle: s(p.portalTitle),
      commercialCondition: s(p.commercialCondition),
      yearBuilt: n(p.yearBuilt),
      yearRenovated: n(p.yearRenovated),
      floorsCount: n(p.floorsCount),
      floorNumber: n(p.floorNumber),
      bedrooms: n(p.bedrooms),
      bathrooms: n(p.bathrooms),
      suites: n(p.suites),
      livingRooms: n(p.livingRooms),
      parkingSpots: n(p.parkingSpots),
      parkingCovered: n(p.parkingCovered),
      parkingUncovered: n(p.parkingUncovered),
      totalArea: n(p.totalAreaM2),
      usableArea: n(p.usableAreaM2),
      commonArea: n(p.commonAreaM2),
      privateArea: n(p.privateAreaM2),
      salePrice: money(p.salePriceCents),
      rentPrice: money(p.rentPriceCents),
      condoFee: money(p.condoFeeCents),
      iptuYear: money(p.iptuYearCents),
      insuranceFire: money(p.insuranceFireCents),
      insuranceTenancy: money(p.insuranceTenancyCents),
      appraisedSale: money(p.appraisedSaleCents),
      appraisedRent: money(p.appraisedRentCents),
    },
    flags: {
      isRented: p.isRented,
      authorizedToSell: p.authorizedToSell,
      isExclusive: p.isExclusive,
      usedFgtsLast3y: p.usedFgtsLast3y,
      acceptsFinancing: p.acceptsFinancing,
      hasPool: p.hasPool,
      hasGym: p.hasGym,
      hasElevator: p.hasElevator,
      hasBalcony: p.hasBalcony,
      hasSacada: p.hasSacada,
      hasBarbecue: p.hasBarbecue,
      hasOffice: p.hasOffice,
      hasJacuzzi: p.hasJacuzzi,
      hasLavabo: p.hasLavabo,
      reversibleBedroom: p.reversibleBedroom,
      isFurnished: p.isFurnished,
      isSemiFurnished: p.isSemiFurnished,
      acceptsPets: p.acceptsPets,
      published: p.published,
      notifyOwner: p.notifyOwner,
      featured: p.featured,
      superFeatured: p.superFeatured,
      useTitleOnSite: p.useTitleOnSite,
      publishOnSite: p.publishOnSite,
    },
    groups: {
      infrastructure: p.infrastructure ?? [],
      services: p.services ?? [],
      leisure: p.leisure ?? [],
      closets: p.closets ?? [],
      flooring: p.flooring ?? [],
      portals: p.portals ?? [],
    },
  };
}
