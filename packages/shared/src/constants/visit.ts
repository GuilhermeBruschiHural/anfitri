import { VisitOutcome, VisitStatus } from '@imobia/database';

/** Rótulos pt-BR e ordem de exibição dos status de visita (docs/escopo §4.4.3). */
export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  [VisitStatus.SCHEDULED]: 'Agendada',
  [VisitStatus.CONFIRMED]: 'Confirmada',
  [VisitStatus.HAPPENING]: 'Acontecendo',
  [VisitStatus.COMPLETED]: 'Realizada',
  [VisitStatus.CANCELLED]: 'Cancelada',
  [VisitStatus.NO_SHOW]: 'Não compareceu',
  [VisitStatus.RESCHEDULED]: 'Reagendada',
};

export const VISIT_STATUSES: { value: VisitStatus; label: string }[] = (
  Object.keys(VISIT_STATUS_LABELS) as VisitStatus[]
).map((value) => ({ value, label: VISIT_STATUS_LABELS[value] }));

/** Classe de cor (Tailwind) por status — usada nos badges da agenda. */
export const VISIT_STATUS_BADGE: Record<VisitStatus, string> = {
  [VisitStatus.SCHEDULED]: 'bg-sky-100 text-sky-700',
  [VisitStatus.CONFIRMED]: 'bg-indigo-100 text-indigo-700',
  [VisitStatus.HAPPENING]: 'bg-amber-100 text-amber-700',
  [VisitStatus.COMPLETED]: 'bg-emerald-100 text-emerald-700',
  [VisitStatus.CANCELLED]: 'bg-slate-100 text-slate-500',
  [VisitStatus.NO_SHOW]: 'bg-red-100 text-red-700',
  [VisitStatus.RESCHEDULED]: 'bg-violet-100 text-violet-700',
};

export const VISIT_OUTCOME_LABELS: Record<VisitOutcome, string> = {
  [VisitOutcome.INTERESTED]: 'Interessado',
  [VisitOutcome.NOT_INTERESTED]: 'Não interessado',
  [VisitOutcome.WANTS_NEGOTIATE]: 'Quer negociar',
  [VisitOutcome.WANTS_OTHER_PROPERTIES]: 'Quer ver outros imóveis',
  [VisitOutcome.CLOSED_DEAL]: 'Fechou negócio',
};

export const VISIT_OUTCOMES: { value: VisitOutcome; label: string }[] = (
  Object.keys(VISIT_OUTCOME_LABELS) as VisitOutcome[]
).map((value) => ({ value, label: VISIT_OUTCOME_LABELS[value] }));
