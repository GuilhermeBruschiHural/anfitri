/**
 * @imobia/ai
 *
 * Núcleo do agente de IA (SDR), independente de framework: contrato do LLM
 * (port) com adaptadores Anthropic (real) e Mock (test), loop de tool-use do
 * agente e o system prompt (rascunho — validação §2.3). As tools concretas
 * vivem em apps/api (dependem do Prisma) e implementam o `AgentTool` daqui.
 */
export * from './llm/llm-provider.port';
export * from './llm/mock.provider';
export * from './llm/anthropic.provider';
export * from './agent/agent-tool.port';
export * from './agent/agent-runner';
export * from './prompt/system-prompt';
