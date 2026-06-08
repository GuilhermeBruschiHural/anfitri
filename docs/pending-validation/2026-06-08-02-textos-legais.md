# Textos legais (Termos, Privacidade, LGPD, DPA, disclaimer da IA)

**Data:** 2026-06-08
**Categoria:** negócio
**Bloqueia:** não agora — bloqueia o **lançamento** e a **verificação Meta** (que exige landing + políticas publicadas).
**Prioridade:** média (vira alta antes do lançamento)

## Contexto

As páginas `/termos`, `/privacidade` e `/lgpd` existem no `apps/web`, mas com **conteúdo placeholder claramente marcado como rascunho pendente de revisão jurídica** (banner âmbar). Os arquivos `docs/legal/*.md` estão vazios. Por CLAUDE.md §2.2, o **texto exato** de termos de uso, política de privacidade, DPA e do disclaimer de IA na primeira mensagem requer sua aprovação.

## Opções

### Opção A: Jurídico redige do zero
- **Prós:** segurança jurídica máxima.
- **Contras:** mais lento; depende de disponibilidade do jurídico.

### Opção B: Eu rascunho a partir do escopo e o jurídico revisa
- **O que é:** gero rascunhos de Termos, Privacidade, LGPD e disclaimer da IA com base no `escopo-completo.md` §8; jurídico ajusta; você aprova o texto final.
- **Prós:** acelera; jurídico só revisa.
- **Contras:** rascunho inicial não é definitivo.

### Opção C: Adaptar modelos de mercado
- **Prós:** rápido.
- **Contras:** risco de cláusulas inadequadas ao nosso caso (operador LGPD, Meta, CDC).

## Minha recomendação

**Opção B.** Eu preparo os rascunhos (incluindo o disclaimer de IA da primeira mensagem, exigido pela Meta e pela transparência do escopo §1.4), você e/ou o jurídico revisam, e só publicamos o texto após sua aprovação explícita. Nada vai ao ar como "final" sem seu OK.

## O que faço enquanto espero

Mantenho os placeholders no ar (suficientes para preview/dev) e sigo com features que não dependem do texto legal final.
