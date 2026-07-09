/**
 * Contrato de uma tool do agente. O `ToolContext` carrega o `organizationId`
 * resolvido SERVER-SIDE (a partir do WhatsappAccount) — a tool SEMPRE filtra por
 * ele e IGNORA qualquer organizationId que venha nos argumentos do LLM. Essa é a
 * defesa central contra prompt-injection e vazamento multi-tenant.
 */
export type ToolContext = {
  organizationId: string;
  /** Lead da conversa atual (para escopar dados do próprio lead, nunca de terceiros). */
  leadId: string;
  /** Conversa atual (ex.: para a tool de handover marcar handoverToHuman). */
  conversationId: string;
};

export interface AgentTool {
  readonly name: string;
  readonly description: string;
  /** JSON Schema dos argumentos — NÃO deve incluir organizationId. */
  readonly inputSchema: Record<string, unknown>;
  /** Executa a tool com args (não confiáveis) + contexto (confiável). Retorna texto para o modelo. */
  execute(rawArgs: unknown, ctx: ToolContext): Promise<string>;
}
