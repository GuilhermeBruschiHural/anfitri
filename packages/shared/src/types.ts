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

/** Resultado de uma importação de leads via CSV. */
export type LeadImportSummary = {
  imported: number;
  /** Linhas puladas por telefone duplicado (já existente na org ou repetido no arquivo). */
  skipped: number;
  errors: { line: number; reason: string }[];
};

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
