import {
  PropertyCategory,
  PropertyCondition,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
  StandardLevel,
} from '@imobia/database';

/**
 * Listas de opções e rótulos do cadastro de imóvel (docs/functions.md §2).
 * Compartilhadas entre a API (validação) e o front (formulário).
 */

// Grupos de checkboxes (§2.5 / §2.6)
export const PROPERTY_INFRASTRUCTURE = [
  'Alarme',
  'Ar condicionado',
  'Aquecimento de água a gás',
  'Aquecimento de água com energia solar',
  'Depósito',
  'Elevador',
  'Gerador',
  'Imóvel no litoral',
  'Imóvel sem condomínio',
  'Interfone',
  'Internet',
  'Jardim de inverno',
  'Lareira',
  'Mezanino',
  'Mobiliado',
  'Pé direito duplo',
  'Portão eletrônico',
  'Semi-mobiliado',
  'Terraço',
  'TV a cabo',
] as const;

export const PROPERTY_SERVICES = [
  'Área de serviço',
  'Banheiro de empregada',
  'Copa',
  'Cozinha',
  'Despensa',
  'Dormitório de empregada',
  'Lavanderia',
  'Zelador',
] as const;

export const PROPERTY_LEISURE = [
  'Adega',
  'Campo de futebol',
  'Churrasqueira',
  'Ofurô',
  'Piscina',
  'Playground',
  'Quadra de tênis',
  'Quadra poliesportiva',
  'Quintal',
  'Sauna',
  'Solarium',
  'Varanda gourmet',
  'Vestiário',
] as const;

export const PROPERTY_CLOSETS = [
  'Área de serviço',
  'Banheiro',
  'Closet',
  'Corredor',
  'Cozinha',
  'Dormitórios',
  'Dormitório de empregada',
  'Escritório',
  'Home theater/cinema',
  'Sala',
] as const;

export const PROPERTY_FLOORING = [
  'Aquecido',
  'Ardósia',
  'Bloquete',
  'Carpete',
  'Carpete de acrílico',
  'Carpete de madeira',
  'Carpete de nylon',
  'Cerâmica',
  'Cimento queimado',
  'Contrapiso',
  'Emborrachado',
  'Granito',
  'Laminado',
  'Mármore',
  'Porcelanato',
  'Tábua',
  'Taco de madeira',
  'Vinílico',
] as const;

// Portais de anúncio (§2.8)
export const PROPERTY_PORTALS = [
  '321Achei',
  'Attria',
  'BuscaImovel',
  'Casa Mineira',
  'Chaves Na Mão',
  'Classi',
  'Ei Imóvel',
  'EnterImóveis',
  'GaiaWebService',
  'Guia De Imóveis',
  'Homer',
  'Imofox',
  'Imóveis Global',
  'Imóveis SC',
  'Imóvel Web',
  'IMOVOMAP',
  'Martelo Web',
  'Moving',
  'OLX Premium',
  'Permutando.com',
  'Portais Imobiliários',
  'Portal Loft',
  'Properati',
  'Trocalar',
  'Tudo Classificados',
  'UbiPlaces',
  'Viva Real',
  'ZAP',
] as const;

export const IPTU_PAYMENT_MODES = ['Mensal', 'Anual'] as const;

export const OWNER_REPORT_FREQUENCIES = [
  'Semanalmente',
  'Quinzenalmente',
  'Mensalmente',
  'Nunca',
] as const;

export const PUBLISH_VALUE_MODES = [
  'Publicar venda e locação',
  'Só venda',
  'Só locação',
  'Não publicar',
] as const;

// Rótulos PT-BR dos enums do Prisma
export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: 'Apartamento',
  [PropertyType.HOUSE]: 'Casa',
  [PropertyType.CONDO_HOUSE]: 'Casa em condomínio',
  [PropertyType.COMMERCIAL_ROOM]: 'Sala comercial',
  [PropertyType.COMMERCIAL_BUILDING]: 'Prédio comercial',
  [PropertyType.LAND]: 'Terreno',
  [PropertyType.WAREHOUSE]: 'Galpão',
  [PropertyType.FARM]: 'Fazenda/Sítio',
  [PropertyType.OTHER]: 'Outro',
};

export const PROPERTY_PURPOSE_LABELS: Record<PropertyPurpose, string> = {
  [PropertyPurpose.SALE]: 'Venda',
  [PropertyPurpose.RENT]: 'Locação',
  [PropertyPurpose.SEASONAL_RENT]: 'Temporada',
  [PropertyPurpose.SALE_OR_RENT]: 'Venda ou locação',
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  [PropertyStatus.PROVISIONAL]: 'Provisório',
  [PropertyStatus.AVAILABLE]: 'Disponível',
  [PropertyStatus.RESERVED]: 'Reservado',
  [PropertyStatus.UNDER_NEGOTIATION]: 'Em negociação',
  [PropertyStatus.SOLD]: 'Vendido',
  [PropertyStatus.RENTED]: 'Locado',
  [PropertyStatus.UNAVAILABLE]: 'Indisponível',
};

export const PROPERTY_CATEGORY_LABELS: Record<PropertyCategory, string> = {
  [PropertyCategory.RESIDENTIAL]: 'Residencial',
  [PropertyCategory.COMMERCIAL]: 'Comercial',
  [PropertyCategory.INDUSTRIAL]: 'Industrial',
  [PropertyCategory.RURAL]: 'Rural',
  [PropertyCategory.SEASONAL]: 'Temporada',
};

export const STANDARD_LEVEL_LABELS: Record<StandardLevel, string> = {
  [StandardLevel.NOT_INFORMED]: 'Não informado',
  [StandardLevel.LOW]: 'Baixo',
  [StandardLevel.MEDIUM]: 'Médio',
  [StandardLevel.HIGH]: 'Alto',
  [StandardLevel.LUXURY]: 'Luxo',
};

export const PROPERTY_CONDITION_LABELS: Record<PropertyCondition, string> = {
  [PropertyCondition.NOT_INFORMED]: 'Não informado',
  [PropertyCondition.NEW]: 'Novo',
  [PropertyCondition.USED]: 'Usado',
  [PropertyCondition.UNDER_CONSTRUCTION]: 'Em construção',
  [PropertyCondition.OFF_PLAN]: 'Na planta',
};
