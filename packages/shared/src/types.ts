/** Item do histórico de mensagens/notas de um lead (timeline). */
export type MessageTimelineItem = {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  channel: string;
  type: string;
  content: string;
  sentBy: 'AI' | 'HUMAN' | 'SYSTEM';
  authorName: string | null;
  sentAt: string;
};

/** Resultado de uma importação via CSV (linhas gravadas, puladas e erros por linha). */
export type ImportSummary = {
  imported: number;
  /** Linhas puladas por duplicidade (já existente na org ou repetida no arquivo). */
  skipped: number;
  errors: { line: number; reason: string }[];
};

/** Resultado de uma importação de leads via CSV. */
export type LeadImportSummary = ImportSummary;

/** Resultado de uma importação de imóveis via CSV. */
export type PropertyImportSummary = ImportSummary;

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
  attendance: {
    conversations: number;
    activeConversations: number;
    handovers: number;
    aiReplies: number;
  };
};
