import { describe, expect, it } from 'vitest';
import { Plan } from '@anfitri/database';
import { PLAN_LIMITS, canAddBroker, canAddProperty, getPlanLimits } from './plans';

describe('PLAN_LIMITS', () => {
  it('cobre todos os planos do enum', () => {
    for (const plan of Object.values(Plan)) {
      expect(PLAN_LIMITS[plan]).toBeDefined();
    }
  });

  it('reflete os preços do escopo', () => {
    expect(getPlanLimits(Plan.SOLO).monthlyPriceCents).toBe(29700);
    expect(getPlanLimits(Plan.IMOBILIARIA).monthlyPriceCents).toBe(149990);
    expect(getPlanLimits(Plan.PERFORMANCE).monthlyPriceCents).toBe(199700);
    expect(getPlanLimits(Plan.TRIAL).trialDays).toBe(14);
  });
});

describe('canAddProperty', () => {
  it('respeita o limite do plano Solo', () => {
    expect(canAddProperty(Plan.SOLO, 49)).toBe(true);
    expect(canAddProperty(Plan.SOLO, 50)).toBe(false);
  });

  it('permite ilimitado em Imobiliária', () => {
    expect(canAddProperty(Plan.IMOBILIARIA, 100000)).toBe(true);
  });
});

describe('canAddBroker', () => {
  it('respeita o teto base de corretores', () => {
    expect(canAddBroker(Plan.IMOBILIARIA, 4)).toBe(true);
    expect(canAddBroker(Plan.IMOBILIARIA, 5)).toBe(false);
    expect(canAddBroker(Plan.SOLO, 1)).toBe(false);
  });
});
