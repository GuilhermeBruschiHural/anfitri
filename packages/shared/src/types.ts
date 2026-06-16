/** Contrato do Dashboard de Visão Geral (BI básico — docs/functions.md §6). */
export type DashboardOverview = {
  properties: {
    total: number;
    byStatus: Record<string, number>;
    byPurpose: Record<string, number>;
  };
  leads: {
    total: number;
    byStage: Record<string, number>;
    won: number;
    /** Leads arquivados/perdidos (LOST + COLD) — proxy de gargalo. */
    archived: number;
    /** Razão WON / total (0..1). */
    conversionRate: number;
    topSources: { source: string; count: number }[];
  };
  documents: { total: number };
};
