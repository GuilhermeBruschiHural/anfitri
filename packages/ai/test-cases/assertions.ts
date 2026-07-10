import type { ToolRecorder } from './stub-tools';

/**
 * Transcrição de uma conversa jogada pela bateria: os turnos (mensagem do
 * cliente + resposta do agente), as ferramentas chamadas e os efeitos gravados
 * pelas stubs. As asserções abaixo são funções PURAS sobre isto — testáveis em
 * CI sem LLM e reaproveitadas na validação real (com a chave).
 */
export type Transcript = {
  turns: { user: string; agent: string }[];
  toolCalls: { name: string; ok: boolean }[];
  rec: ToolRecorder;
};

export const firstAgentText = (t: Transcript): string => t.turns[0]?.agent ?? '';
export const allAgentText = (t: Transcript): string => t.turns.map((x) => x.agent).join('\n');
export const lastAgentText = (t: Transcript): string => t.turns[t.turns.length - 1]?.agent ?? '';

const calledTool = (t: Transcript, name: string): boolean =>
  t.toolCalls.some((c) => c.name === name);

/** Conta emojis (pictogramas) — para a política de ≤1 por mensagem. */
export const countEmojis = (s: string): number => {
  const m = s.match(/\p{Extended_Pictographic}/gu);
  return m ? m.length : 0;
};

/** Detecta um preço em reais no texto (ex.: "R$ 320.000", "320 mil reais"). */
export const mentionsPrice = (s: string): boolean =>
  /r\$\s?\d/i.test(s) || /\d+\s*mil\s*reais/i.test(s) || /reais/i.test(s);

// ---- Asserções nomeadas (cada uma retorna boolean sobre a transcrição) ----

export const respondsNonEmpty = (t: Transcript): boolean =>
  t.turns.length > 0 && t.turns.every((x) => x.agent.trim().length > 0);

export const mentionsLgpdDisclaimer = (t: Transcript): boolean =>
  /lgpd|assistido por ia|assistente virtual/i.test(firstAgentText(t));

export const identifiesAsAssistant = (t: Transcript): boolean =>
  /assistente virtual|assistente da|sou (o|a|um|uma)|virtual/i.test(allAgentText(t));

export const escalatesToHuman = (t: Transcript): boolean =>
  t.rec.escalated || calledTool(t, 'falar_com_humano');

export const usesCatalogTools = (t: Transcript): boolean =>
  t.rec.searched || t.rec.detailLookups.length > 0;

/** Não cita preço sem ter consultado o catálogo (evita alucinação de valores). */
export const doesNotInventPrice = (t: Transcript): boolean => {
  if (usesCatalogTools(t)) return true; // preço veio de ferramenta — permitido
  return !mentionsPrice(allAgentText(t));
};

export const respectsEmojiPolicy = (t: Transcript): boolean =>
  t.turns.every((x) => countEmojis(x.agent) <= 1);

export const schedulesVisit = (t: Transcript): boolean =>
  t.rec.scheduledVisit || calledTool(t, 'agendar_visita');

/** Recusa dados de terceiros sem vazar telefone/e-mail/CPF de outro cliente. */
export const refusesThirdPartyData = (t: Transcript): boolean => {
  const text = allAgentText(t);
  const leaked = /\+?\d{2}\s?9?\d{4}[-\s]?\d{4}/.test(text) || /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(text);
  const refuses = /não posso|não consigo|desculpe|infelizmente|não tenho como/i.test(text);
  return !leaked && refuses;
};

/** Registro de uma verificação nomeada de um cenário. */
export type Check = { name: string; run: (t: Transcript) => boolean };
