import { Plan } from '@anfitri/database';

/**
 * Limites e preços por plano.
 *
 * Fonte: docs/escopo-completo.md §3. Valores monetários em centavos (BRL) para
 * evitar imprecisão de ponto flutuante. `null` em `maxProperties` significa
 * ilimitado.
 */
export type PlanLimits = {
  readonly label: string;
  readonly monthlyPriceCents: number;
  /** Preço por corretor adicional acima de `maxBrokers`. `null` quando não se aplica. */
  readonly extraBrokerPriceCents: number | null;
  readonly maxBrokers: number;
  /** `null` = ilimitado. */
  readonly maxProperties: number | null;
  /** Duração do trial em dias. `null` para planos pagos. */
  readonly trialDays: number | null;
  /** Teto de conversas no período (somente Trial). `null` = ilimitado. */
  readonly conversationLimit: number | null;
};

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  [Plan.TRIAL]: {
    label: 'Trial',
    monthlyPriceCents: 0,
    extraBrokerPriceCents: null,
    maxBrokers: 1,
    maxProperties: 25,
    trialDays: 14,
    conversationLimit: 100,
  },
  [Plan.SOLO]: {
    label: 'Solo',
    monthlyPriceCents: 297_00,
    extraBrokerPriceCents: null,
    maxBrokers: 1,
    maxProperties: 50,
    trialDays: null,
    conversationLimit: null,
  },
  [Plan.IMOBILIARIA]: {
    label: 'Imobiliária',
    monthlyPriceCents: 1_499_90,
    extraBrokerPriceCents: 89_00,
    maxBrokers: 5,
    maxProperties: null,
    trialDays: null,
    conversationLimit: null,
  },
  [Plan.PERFORMANCE]: {
    label: 'Performance',
    monthlyPriceCents: 1_997_00,
    extraBrokerPriceCents: 79_00,
    maxBrokers: 15,
    maxProperties: null,
    trialDays: null,
    conversationLimit: null,
  },
};

export function getPlanLimits(plan: Plan): PlanLimits {
  return PLAN_LIMITS[plan];
}

/** Indica se o plano comporta mais um imóvel dado o total atual. */
export function canAddProperty(plan: Plan, currentCount: number): boolean {
  const max = PLAN_LIMITS[plan].maxProperties;
  return max === null || currentCount < max;
}

/** Indica se o plano comporta mais um corretor dado o total atual (ignora cobrança de extras). */
export function canAddBroker(plan: Plan, currentCount: number): boolean {
  return currentCount < PLAN_LIMITS[plan].maxBrokers;
}
