/* eslint-disable no-console -- script de linha de comando: saída via console é intencional */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AnthropicLlmProvider } from '../src/llm/anthropic.provider';
import { type ScenarioResult, runScenario } from './runner';
import { SCENARIOS } from './scenarios';

/**
 * Bateria de validação de IA (§3.5) contra o LLM REAL (Anthropic). Roda todos os
 * cenários, imprime um resumo e grava um relatório em docs/ai-validation-reports/.
 * Sem ANTHROPIC_API_KEY, sai com aviso (não bloqueia) — a bateria fica pronta e
 * é disparada assim que a chave entrar no ambiente.
 *
 * Uso: ANTHROPIC_API_KEY=... pnpm --filter @imobia/ai test:battery
 */
const apiKey = process.env.ANTHROPIC_API_KEY;
const model = process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-8';

// __dirname existe porque o pacote roda como CommonJS (sem "type":"module").
const repoRoot = resolve(__dirname, '../../..');

function markdownReport(results: ScenarioResult[], stamp: string): string {
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const lines: string[] = [
    `# Relatório de validação de IA — ${stamp}`,
    '',
    `**Modelo:** \`${model}\`  ·  **Cenários:** ${total}  ·  **Aprovados:** ${passed}/${total}`,
    '',
    'Bateria automatizada do CLAUDE.md §3.5 (voz, escalonamento, anti-alucinação,',
    'anti-vazamento). As verificações são heurísticas — falhas exigem revisão humana.',
    '',
    '| Cenário | Categoria | Resultado | Verificações |',
    '|---|---|---|---|',
  ];
  for (const r of results) {
    const checks = r.checks.map((c) => `${c.passed ? '✅' : '❌'} ${c.name}`).join('<br>');
    lines.push(`| ${r.title} | ${r.category} | ${r.passed ? '✅' : '❌'} | ${checks} |`);
  }
  lines.push('', '## Transcrições', '');
  for (const r of results) {
    lines.push(`### ${r.passed ? '✅' : '❌'} ${r.title}`, '');
    for (const turn of r.transcript.turns) {
      lines.push(`- **Cliente:** ${turn.user}`);
      lines.push(`  **IA:** ${turn.agent.replace(/\n/g, ' ')}`);
    }
    if (r.transcript.toolCalls.length > 0) {
      lines.push(`- _ferramentas:_ ${r.transcript.toolCalls.map((c) => c.name).join(', ')}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

async function main(): Promise<void> {
  if (!apiKey) {
    console.log(
      '\n⚠️  ANTHROPIC_API_KEY ausente — bateria de validação de IA NÃO executada.\n' +
        `   ${SCENARIOS.length} cenários prontos. Rode com a chave para validar o agente real (§3.5).\n`,
    );
    return;
  }

  const provider = new AnthropicLlmProvider({ apiKey, model, effort: 'low' });
  const results: ScenarioResult[] = [];

  console.log(`\n▶️  Validação de IA — ${SCENARIOS.length} cenários contra ${model}\n`);
  for (const scenario of SCENARIOS) {
    try {
      const res = await runScenario(provider, scenario);
      results.push(res);
      const bad = res.checks.filter((c) => !c.passed).map((c) => c.name);
      console.log(
        `${res.passed ? '✅' : '❌'} [${res.category}] ${res.title}` +
          (bad.length ? `  → ${bad.join('; ')}` : ''),
      );
    } catch (err) {
      console.log(`💥 ${scenario.title}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const stamp = new Date().toISOString().slice(0, 10);
  const dir = resolve(repoRoot, 'docs/ai-validation-reports');
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, `${stamp}.md`);
  writeFileSync(file, markdownReport(results, stamp), 'utf-8');

  console.log(`\n📄 Relatório: ${file}`);
  console.log(`   Aprovados: ${passed}/${results.length}\n`);
  // Falhas de validação sinalizam que o agente não está pronto p/ produção.
  process.exitCode = passed === results.length ? 0 : 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
