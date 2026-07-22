/** Tokens de DI para os providers do agente (selecionados por factory). */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
export const WHATSAPP_CLIENT = Symbol('WHATSAPP_CLIENT');
export const AGENT_TOOLS = Symbol('AGENT_TOOLS');
/**
 * Subconjunto SOMENTE-LEITURA das tools, usado pelo playground de demonstração:
 * nunca cria visita/interesse/handover nem escreve no banco — só consulta o
 * catálogo. Evita efeitos colaterais quando a IA é exercitada fora de uma
 * conversa real de WhatsApp.
 */
export const PLAYGROUND_TOOLS = Symbol('PLAYGROUND_TOOLS');
