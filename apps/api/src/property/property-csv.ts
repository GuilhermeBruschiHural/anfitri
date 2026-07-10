import { PropertyPurpose, PropertyStatus, PropertyType } from '@imobia/database';
import {
  PROPERTY_PURPOSE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from '@imobia/shared';

/**
 * Parsing de CSV de imóveis para importação em massa. Aceita cabeçalhos amigáveis
 * (pt-BR), valores monetários em real (ex.: "R$ 450.000,00") e rótulos de enum em
 * português. Funções puras — testadas isoladamente do banco.
 */

/** Campos do imóvel que a importação por CSV aceita preencher. */
export type PropertyCsvField =
  | 'internalCode'
  | 'title'
  | 'description'
  | 'type'
  | 'purpose'
  | 'status'
  | 'address'
  | 'number'
  | 'complement'
  | 'neighborhood'
  | 'city'
  | 'state'
  | 'zipCode'
  | 'bedrooms'
  | 'bathrooms'
  | 'suites'
  | 'parkingSpots'
  | 'totalAreaM2'
  | 'usableAreaM2'
  | 'salePriceCents'
  | 'rentPriceCents'
  | 'condoFeeCents';

/** Mapeia cabeçalhos amigáveis (pt-BR) do CSV para os campos do imóvel. */
export const PROPERTY_CSV_HEADER_MAP: Record<string, PropertyCsvField> = {
  codigo: 'internalCode',
  cod: 'internalCode',
  referencia: 'internalCode',
  internalcode: 'internalCode',
  titulo: 'title',
  title: 'title',
  descricao: 'description',
  description: 'description',
  tipo: 'type',
  type: 'type',
  finalidade: 'purpose',
  pretensao: 'purpose',
  purpose: 'purpose',
  situacao: 'status',
  status: 'status',
  endereco: 'address',
  logradouro: 'address',
  rua: 'address',
  address: 'address',
  numero: 'number',
  num: 'number',
  number: 'number',
  complemento: 'complement',
  complement: 'complement',
  bairro: 'neighborhood',
  neighborhood: 'neighborhood',
  cidade: 'city',
  municipio: 'city',
  city: 'city',
  estado: 'state',
  uf: 'state',
  state: 'state',
  cep: 'zipCode',
  zipcode: 'zipCode',
  quartos: 'bedrooms',
  dormitorios: 'bedrooms',
  bedrooms: 'bedrooms',
  banheiros: 'bathrooms',
  bathrooms: 'bathrooms',
  suites: 'suites',
  vagas: 'parkingSpots',
  garagem: 'parkingSpots',
  parkingspots: 'parkingSpots',
  area: 'totalAreaM2',
  areatotal: 'totalAreaM2',
  totalaream2: 'totalAreaM2',
  areautil: 'usableAreaM2',
  usableaream2: 'usableAreaM2',
  valorvenda: 'salePriceCents',
  precovenda: 'salePriceCents',
  valor: 'salePriceCents',
  saleprice: 'salePriceCents',
  valoraluguel: 'rentPriceCents',
  precoaluguel: 'rentPriceCents',
  aluguel: 'rentPriceCents',
  rentprice: 'rentPriceCents',
  condominio: 'condoFeeCents',
  condo: 'condoFeeCents',
  condofee: 'condoFeeCents',
};

/** Nomes de campo-alvo (valores do mapa) — usados para tornar o parse idempotente. */
export const PROPERTY_CSV_FIELDS: ReadonlySet<string> = new Set(
  Object.values(PROPERTY_CSV_HEADER_MAP),
);

/** Remove acentos e baixa a caixa — usado para casar cabeçalhos e rótulos. */
export const normalizeText = (h: string): string =>
  h
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Normaliza um cabeçalho de coluna para casar com `PROPERTY_CSV_HEADER_MAP`:
 * além de acentos/caixa, remove espaços, underscores e hífens — de modo que
 * "valor_venda", "valor venda" e "valor-venda" caiam todos em "valorvenda".
 */
export const normalizeHeader = (h: string): string => normalizeText(h).replace(/[^a-z0-9]/g, '');

const buildLabelIndex = <T extends string>(labels: Record<T, string>): Map<string, T> => {
  const idx = new Map<string, T>();
  for (const [value, label] of Object.entries(labels) as [T, string][]) {
    idx.set(normalizeText(label), value);
    idx.set(normalizeText(value), value); // aceita também o nome do enum (ex.: "APARTMENT")
    idx.set(normalizeText(label).replace(/\s+/g, ''), value);
  }
  return idx;
};

const TYPE_INDEX = buildLabelIndex<PropertyType>(PROPERTY_TYPE_LABELS);
const PURPOSE_INDEX = buildLabelIndex<PropertyPurpose>(PROPERTY_PURPOSE_LABELS);
const STATUS_INDEX = buildLabelIndex<PropertyStatus>(PROPERTY_STATUS_LABELS);

// Sinônimos comuns usados em planilhas de imobiliárias.
for (const [k, v] of [
  ['ap', PropertyType.APARTMENT],
  ['apto', PropertyType.APARTMENT],
  ['apartamento', PropertyType.APARTMENT],
  ['sobrado', PropertyType.HOUSE],
  ['sitio', PropertyType.FARM],
  ['chacara', PropertyType.FARM],
  ['lote', PropertyType.LAND],
  ['sala', PropertyType.COMMERCIAL_ROOM],
] as [string, PropertyType][]) {
  TYPE_INDEX.set(k, v);
}
for (const [k, v] of [
  ['aluguel', PropertyPurpose.RENT],
  ['locacao', PropertyPurpose.RENT],
  ['venda e locacao', PropertyPurpose.SALE_OR_RENT],
  ['venda/locacao', PropertyPurpose.SALE_OR_RENT],
  ['venda ou aluguel', PropertyPurpose.SALE_OR_RENT],
  ['ambos', PropertyPurpose.SALE_OR_RENT],
] as [string, PropertyPurpose][]) {
  PURPOSE_INDEX.set(k, v);
}

export const mapType = (raw: string): PropertyType | undefined =>
  TYPE_INDEX.get(normalizeText(raw)) ?? TYPE_INDEX.get(normalizeText(raw).replace(/\s+/g, ''));
export const mapPurpose = (raw: string): PropertyPurpose | undefined =>
  PURPOSE_INDEX.get(normalizeText(raw)) ?? PURPOSE_INDEX.get(normalizeText(raw).replace(/\s+/g, ''));
export const mapStatus = (raw: string): PropertyStatus | undefined =>
  STATUS_INDEX.get(normalizeText(raw)) ?? STATUS_INDEX.get(normalizeText(raw).replace(/\s+/g, ''));

/**
 * Converte um valor monetário em real (string) para centavos (inteiro). Aceita
 * "R$ 1.200,50", "1200,50", "1.200", "1200.50", "450000". Retorna `undefined`
 * quando vazio e `null` quando o texto não é um número válido.
 */
export function parseBrlToCents(raw: string | undefined): number | undefined | null {
  if (raw == null) return undefined;
  let s = raw.replace(/r\$/gi, '').replace(/\s/g, '').trim();
  if (s === '') return undefined;
  if (s.includes(',')) {
    // vírgula decimal (padrão BR): pontos são separadores de milhar
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes('.')) {
    const parts = s.split('.');
    const last = parts[parts.length - 1]!;
    // um único ponto com 1-2 casas → decimal; caso contrário, milhar
    if (!(parts.length === 2 && last.length <= 2)) s = s.replace(/\./g, '');
  }
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Converte texto para inteiro não-negativo; `undefined` se vazio, `null` se inválido. */
export function parseCount(raw: string | undefined): number | undefined | null {
  if (raw == null) return undefined;
  const s = raw.trim();
  if (s === '') return undefined;
  const n = Number(s.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.trunc(n);
}

/** Converte texto para área (número não-negativo); `undefined` vazio, `null` inválido. */
export function parseArea(raw: string | undefined): number | undefined | null {
  if (raw == null) return undefined;
  const s = raw.replace(/m²|m2/gi, '').replace(/\./g, '').replace(',', '.').trim();
  if (s === '') return undefined;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

const str = (v: string | undefined): string | undefined => {
  const t = v?.trim();
  return t ? t : undefined;
};

/**
 * Constrói o input do `createPropertySchema` a partir de uma linha crua do CSV,
 * fazendo a coerção de dinheiro/enums/números. Retorna `{ error }` quando algum
 * campo fornecido é inválido (dinheiro não numérico, tipo/finalidade desconhecidos).
 */
export function rawRowToInput(raw: Record<string, string | undefined>): {
  input?: Record<string, unknown>;
  error?: string;
} {
  const type = str(raw.type);
  const purpose = str(raw.purpose);
  const status = str(raw.status);

  const mappedType = type ? mapType(type) : undefined;
  if (type && !mappedType) return { error: `tipo desconhecido: "${type}"` };
  const mappedPurpose = purpose ? mapPurpose(purpose) : undefined;
  if (purpose && !mappedPurpose) return { error: `finalidade desconhecida: "${purpose}"` };
  const mappedStatus = status ? mapStatus(status) : undefined;
  if (status && !mappedStatus) return { error: `situação desconhecida: "${status}"` };

  const money: Record<string, number | undefined> = {};
  for (const field of ['salePriceCents', 'rentPriceCents', 'condoFeeCents'] as const) {
    const c = parseBrlToCents(raw[field]);
    if (c === null) return { error: `valor monetário inválido em ${field}: "${raw[field]}"` };
    money[field] = c;
  }

  const counts: Record<string, number | undefined> = {};
  for (const field of ['bedrooms', 'bathrooms', 'suites', 'parkingSpots'] as const) {
    const n = parseCount(raw[field]);
    if (n === null) return { error: `número inválido em ${field}: "${raw[field]}"` };
    counts[field] = n;
  }

  const areas: Record<string, number | undefined> = {};
  for (const field of ['totalAreaM2', 'usableAreaM2'] as const) {
    const n = parseArea(raw[field]);
    if (n === null) return { error: `área inválida em ${field}: "${raw[field]}"` };
    areas[field] = n;
  }

  return {
    input: {
      internalCode: str(raw.internalCode),
      title: str(raw.title),
      description: str(raw.description),
      type: mappedType,
      purpose: mappedPurpose,
      // catálogo importado entra como "Disponível" salvo indicação em contrário
      status: mappedStatus ?? PropertyStatus.AVAILABLE,
      address: str(raw.address),
      number: str(raw.number),
      complement: str(raw.complement),
      neighborhood: str(raw.neighborhood),
      city: str(raw.city),
      state: str(raw.state)?.toUpperCase(),
      zipCode: str(raw.zipCode),
      ...counts,
      ...areas,
      ...money,
    },
  };
}
