/**
 * Contrato do provider de LLM (ports & adapters). Adaptadores: Anthropic (real)
 * e Mock (dev/test). Framework-agnóstico; a org NUNCA vem por aqui — é injetada
 * server-side no contexto das tools (ver agent-runner).
 */
export type LlmRole = 'user' | 'assistant';

export type LlmTextBlock = { type: 'text'; text: string };
export type LlmToolUseBlock = { type: 'tool_use'; id: string; name: string; input: unknown };
export type LlmToolResultBlock = {
  type: 'tool_result';
  toolUseId: string;
  content: string;
  isError?: boolean;
};
export type LlmContentBlock = LlmTextBlock | LlmToolUseBlock | LlmToolResultBlock;

export type LlmMessage = { role: LlmRole; content: LlmContentBlock[] };

export type ToolSpec = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>; // JSON Schema
};

export type LlmRequest = {
  system: string;
  messages: LlmMessage[];
  tools: ToolSpec[];
  maxTokens: number;
};

export type LlmStopReason = 'end_turn' | 'tool_use' | 'max_tokens' | 'refusal';

export type LlmResponse = {
  stopReason: LlmStopReason;
  content: LlmContentBlock[];
  usage: { inputTokens: number; outputTokens: number };
};

export interface LlmProvider {
  readonly name: string;
  generate(req: LlmRequest): Promise<LlmResponse>;
}
