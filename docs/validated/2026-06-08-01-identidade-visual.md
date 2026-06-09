# Identidade visual e design (landing + painel)

**Data:** 2026-06-08
**Categoria:** visual
**Bloqueia:** não — há uma landing placeholder funcional; bloqueia apenas o acabamento visual final e o design do painel.
**Prioridade:** média

## Contexto

O `apps/web` foi inicializado (Next.js 15 + Tailwind 4 + Inter) com uma landing mínima e neutra usando o verde de marca provisório `#0F6E56` (default já presente no schema e no `.env.example`). Isso é suficiente para o build, deploy de preview e para a verificação do Meta Business, mas **não constitui a identidade visual definitiva**, que por CLAUDE.md §2.1 precisa da sua aprovação.

Precisamos decidir a identidade (logo, paleta definitiva, tipografia, tom visual) antes de investir nas telas do painel (Semana 3).

## Opções

### Opção A: Definir identidade com designer/branding agora
- **O que é:** contratar/definir logo, paleta, tipografia formais antes de seguir.
- **Prós:** telas já nascem na identidade final.
- **Contras:** custo e tempo; trava o ritmo do MVP funcional.
- **Custo/esforço:** alto.

### Opção B: Eu proponho 2-3 direções de design (mockups) e você escolhe
- **O que é:** apresento direções (cores, tipografia, componentes shadcn/ui) como showcase; você aprova uma.
- **Prós:** rápido, você decide com opções concretas; barato.
- **Contras:** não é branding profissional completo.
- **Custo/esforço:** baixo.

### Opção C: Manter placeholder neutro até o MVP funcional
- **O que é:** seguir com o visual atual e só tratar identidade perto do lançamento.
- **Prós:** foco total em funcionalidade.
- **Contras:** retrabalho de UI depois.
- **Custo/esforço:** baixo agora, médio depois.

## Minha recomendação

**Opção C agora + Opção B na Semana 3.** Manter o placeholder neutro não bloqueia nada técnico das Semanas 1-2 (auth, WhatsApp, CRM). Quando começarmos as telas do painel, eu trago 2-3 direções de design pra você escolher antes de construir os componentes definitivos.

## O que faço enquanto espero

Sigo para a Semana 2 (auth + webhook Meta), que não depende de identidade visual.

---

## Decisão (2026-06-09)

**Direção aprovada pelo humano:** branco + verde luxuoso, com fundo tecnológico
estilo HUD/Jarvis (rede neural animada, anéis girando, glow). Marca grafada
**ImobIA** ("imob" + "IA"). Implementada na landing (`apps/web/app/page.tsx`) e
nas telas de auth. Identidade/logo formais e refinamentos de design system
seguem como iteração contínua; esta decisão fixa apenas a direção visual.
