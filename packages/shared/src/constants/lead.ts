import { LeadStage, LeadTemperature } from '@imobia/database';

/**
 * Estágios do pipeline na ordem de evolução (docs/functions.md §3.3).
 *
 * O enum `LeadStage` do schema é mais granular que a tabela do spec (inclui os
 * estágios que a IA/SDR usa: QUALIFIED, NEGOTIATING, etc.). Os rótulos abaixo
 * reconciliam os dois: a coluna do funil exibe estes nomes em pt-BR.
 */
export const LEAD_STAGES: { value: LeadStage; label: string }[] = [
  { value: LeadStage.NEW, label: 'Aguardando' },
  { value: LeadStage.CONTACTED, label: 'Em atendimento' },
  { value: LeadStage.QUALIFIED, label: 'Qualificado' },
  { value: LeadStage.PROPOSAL, label: 'Proposta' },
  { value: LeadStage.VISIT_SCHEDULED, label: 'Visita agendada' },
  { value: LeadStage.VISIT_DONE, label: 'Visita realizada' },
  { value: LeadStage.NEGOTIATING, label: 'Negociando' },
  { value: LeadStage.WON, label: 'Negócio fechado' },
  { value: LeadStage.LOST, label: 'Perdido' },
  { value: LeadStage.COLD, label: 'Frio / Arquivado' },
];

export const LEAD_STAGE_LABEL: Record<LeadStage, string> = Object.fromEntries(
  LEAD_STAGES.map((s) => [s.value, s.label]),
) as Record<LeadStage, string>;

export const LEAD_TEMPERATURES: { value: LeadTemperature; label: string }[] = [
  { value: LeadTemperature.COLD, label: 'Frio' },
  { value: LeadTemperature.WARM, label: 'Morno' },
  { value: LeadTemperature.HOT, label: 'Quente' },
];

export const LEAD_TEMPERATURE_LABEL: Record<LeadTemperature, string> = Object.fromEntries(
  LEAD_TEMPERATURES.map((t) => [t.value, t.label]),
) as Record<LeadTemperature, string>;

/** Sugestões de origem (campo livre — a IA/integradores podem gravar outras). */
export const LEAD_SOURCE_SUGGESTIONS = [
  'site',
  'whatsapp',
  'indicacao',
  'zap',
  'viva_real',
  'facebook',
  'instagram',
  'manual',
] as const;
