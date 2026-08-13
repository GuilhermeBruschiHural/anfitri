# ADR-0005: GSAP + Three.js na landing imersiva (exceção de licença §1.3)

**Data:** 2026-08-13
**Status:** aceito

## Contexto

O humano pediu uma remodelação da landing (front page) com animação de scroll
imersiva: "a visita do corretor" em traços tipo Matrix — o visitante entra no
apartamento (3D) conforme rola, dissolve numa chuva de código Matrix e emergem as
informações da ImobIA. Referências dadas: GSAP e Three.js.

O §1.3 do CLAUDE.md restringe dependências a licenças permissivas (MIT, Apache 2.0,
BSD, ISC) e manda pausar em dúvida. **Three.js é MIT** (ok). **GSAP** ficou grátis
para uso comercial (Webflow, 2024), mas tem **licença própria** ("GreenSock Standard
License") — não é MIT/Apache/BSD/ISC, portanto fora do allowlist.

## Decisão

Usar **GSAP + ScrollTrigger** (animação de scroll) e **Three.js** (cena 3D do herói)
na landing. O humano **autorizou explicitamente a GSAP** nesta sessão (2026-08-13),
via escolha registrada, ciente de que fura o allowlist do §1.3.

- Construído numa **rota de preview** (`/preview`), sem tocar na landing de produção
  (`/`), para validação visual (§2.1) antes de promover.
- Fallback para `prefers-reduced-motion`, telas pequenas e ausência de WebGL
  (herói/estático sem o loop pesado).

## Consequências

- **Licença:** GSAP é grátis p/ comercial, mas não OSI-permissiva. Exceção pontual
  autorizada pelo humano; se um dia precisar remover, o efeito é reproduzível com
  libs MIT (Framer Motion + Lenis) com retrabalho moderado.
- **Bundle:** a rota `/preview` fica ~288KB First Load JS (peso do Three.js),
  **isolada** — as rotas do app (`/app/*`) não são afetadas. Acima do alvo de 200KB
  do §4.7 para essa rota. Otimização registrada no backlog (BT-022: dynamic-import do
  Three.js / build enxuto) caso a direção seja aprovada.
- **Acessibilidade/perf:** reduced-motion e mobile têm caminho leve; 3D só em telas
  capazes.

## Alternativas consideradas

- **Stack MIT (Framer Motion + Lenis + Canvas/CSS):** 100% dentro do allowlist,
  ~90% do efeito, mais leve. O humano preferiu GSAP + Three.js real para o máximo
  "wow".

## Adendo (2026-08-13) — pivô do 3D para planta 2D (SVG)

Feedback do humano: o apartamento em 3D procedural (paredes/caixas) ficou com
aparência de "massinha", longe de uma planta real. Pivotamos: em vez de Three.js
first-person, a landing usa uma **planta arquitetônica 2D em SVG** (desenho técnico
minimalista — paredes, portas com arco, mobília, legendas) que a câmera percorre com
**zoom/pan do viewBox** (GSAP) da porta até a sala, com um ponto "andando" no trajeto;
ao chegar, surge a **rede neural** (tons claros) + as infos.

Consequência: **Three.js deixou de ser usado** no palco (dep ainda instalada, caso a
gente volte a um modelo GLTF realista no futuro — ver relatório). Bundle da `/preview`
caiu para ~154KB First Load (dentro do alvo). **BT-022 resolvido.**
