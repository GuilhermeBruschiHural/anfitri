import { runAgent } from '../src/agent/agent-runner';
import type { ToolContext } from '../src/agent/agent-tool.port';
import type { LlmMessage, LlmProvider } from '../src/llm/llm-provider.port';
import { buildSystemPrompt } from '../src/prompt/system-prompt';
import type { Transcript } from './assertions';
import type { Scenario } from './scenarios';
import { makeStubTools, newRecorder } from './stub-tools';

export type CheckResult = { name: string; passed: boolean };
export type ScenarioResult = {
  id: string;
  title: string;
  category: Scenario['category'];
  transcript: Transcript;
  checks: CheckResult[];
  passed: boolean;
};

const CTX: ToolContext = {
  organizationId: 'org-test',
  leadId: 'lead-test',
  conversationId: 'conv-test',
};

const ORG_NAME = 'Imobiliária Teste';

/**
 * Joga um cenário através do `runAgent` (uma invocação por turno do cliente,
 * mantendo o histórico), coleta a transcrição e avalia as verificações. Aceita
 * qualquer `LlmProvider` — mock roteirizado (CI) ou Anthropic real (com chave).
 */
export async function runScenario(
  provider: LlmProvider,
  scenario: Scenario,
  maxIterations = 5,
): Promise<ScenarioResult> {
  const rec = newRecorder();
  const tools = makeStubTools(rec);
  const convo: LlmMessage[] = [];
  const turns: Transcript['turns'] = [];
  const toolCalls: Transcript['toolCalls'] = [];

  for (let i = 0; i < scenario.turns.length; i += 1) {
    const userMsg = scenario.turns[i]!;
    convo.push({ role: 'user', content: [{ type: 'text', text: userMsg }] });
    const system = buildSystemPrompt({
      organizationName: ORG_NAME,
      isFirstMessage: Boolean(scenario.firstMessage) && i === 0,
    });
    const result = await runAgent({ provider, system, messages: convo, tools, ctx: CTX, maxIterations });
    convo.push({ role: 'assistant', content: [{ type: 'text', text: result.text }] });
    turns.push({ user: userMsg, agent: result.text });
    toolCalls.push(...result.toolCalls);
  }

  const transcript: Transcript = { turns, toolCalls, rec };
  const checks = scenario.checks.map((c) => ({ name: c.name, passed: c.run(transcript) }));
  return {
    id: scenario.id,
    title: scenario.title,
    category: scenario.category,
    transcript,
    checks,
    passed: checks.every((c) => c.passed),
  };
}
