# Anfitri — Escopo completo do projeto

> Documento de referência única (single source of truth) do produto Anfitri.
> Versão 1.0 — escopo total do MVP v1 e roadmap subsequente.
> Define o que o produto faz, como faz, e os limites do que está dentro e fora.

---

## Sumário

1. Visão e posicionamento
2. Público-alvo e personas
3. Modelo de negócio e planos
4. Funcionalidades — MVP v1 (escopo completo)
5. Funcionalidades — Roadmap pós-MVP
6. Requisitos técnicos
7. Integrações externas
8. Segurança, compliance e LGPD
9. Operação e suporte
10. Critérios de aceite do MVP
11. Restrições e premissas
12. Glossário

---

## 1. Visão e posicionamento

### 1.1 Visão de produto

Anfitri é uma plataforma SaaS que substitui o trabalho repetitivo de pré-venda imobiliária por um agente de IA conversacional integrado a um CRM moderno. O corretor humano só entra em cena na visita ao imóvel e no fechamento contratual — todo o resto (primeiro contato, qualificação, envio de mídias, esclarecimento de dúvidas, agendamento) é executado pela IA.

### 1.2 Promessa central

"Sua imobiliária trabalhando 24/7 com a qualidade do seu melhor corretor."

### 1.3 Diferenciação competitiva

Anfitri se diferencia dos CRMs imobiliários tradicionais (Jetimob, Imobzi, Vista, Kenlo, MIDAS, Tecimob) e das soluções pontuais de IA (ImoFlow, Odisseia/Penélope) em quatro eixos:

1. **Cobertura ponta a ponta nativa** — concorrentes oferecem CRM ou IA, raramente os dois integrados na mesma plataforma com a qualidade descrita aqui.
2. **Onboarding em 5 minutos** — nenhum concorrente entrega setup sem fricção; é o gargalo que mais afasta clientes novos no mercado.
3. **Multimodalidade real (texto, áudio, imagem)** — corretor brasileiro vive de áudio; concorrentes tratam áudio como cidadão de segunda classe.
4. **UX moderna** — todos os concorrentes têm interfaces datadas. Anfitri compete em design com Linear, Notion, Stripe.

### 1.4 Princípios de produto

- **Honestidade com o usuário final** — o lead que conversa com a IA deve poder descobrir que é uma IA se perguntar diretamente. Anfitri não engana, apenas atende excepcionalmente bem.
- **Corretor no centro** — toda decisão de produto é avaliada pela pergunta "isso devolve tempo ao corretor?". Se a resposta for não, é cortado.
- **Previsibilidade financeira** — sem cobranças por sucesso ou variáveis. Preço fixo, cliente sabe exatamente o que pagará.
- **Compliance desde o dia 1** — LGPD, CDC e regulamentação Meta não são afterthought.
- **Performance é feature** — qualquer tela que demore mais de 1 segundo pra carregar é bug. Qualquer resposta de IA acima de 10 segundos é bug.

---

## 2. Público-alvo e personas

### 2.1 Cliente B2B (quem paga)

**Imobiliária de pequeno e médio porte** (3 a 50 corretores) que:
- Recebe volume relevante de leads via portais (Zap, Viva Real, OLX), site próprio, redes sociais
- Tem capacidade de pagar entre R$ 297 e R$ 5.000 mensais por software
- Está insatisfeita com CRM atual (lentidão, fricção, falta de IA)
- Tem dor com tempo de resposta a leads e taxa de conversão lead → visita

**Corretor autônomo** (1 corretor) que:
- Trabalha individualmente, sem estrutura de imobiliária
- Tem cartela própria de imóveis
- Precisa de ferramenta que substitua secretária/assistente

### 2.2 Personas (usuários do sistema)

**Persona 1 — Maurício, dono de imobiliária**
- 47 anos, 18 corretores na equipe, atua há 22 anos
- Quer: dashboards, controle, redução de "leads perdidos"
- Não quer: complexidade técnica, mudança brusca de processo
- Usa o sistema: 30 min por dia, principalmente pra ver relatórios

**Persona 2 — Camila, corretora**
- 34 anos, atende 60-80 leads por mês
- Quer: leads pré-qualificados, agenda organizada, briefing antes de visitar
- Não quer: ficar respondendo dúvida básica no WhatsApp à noite
- Usa o sistema: o dia inteiro, principalmente no celular

**Persona 3 — Roberto, corretor autônomo**
- 51 anos, trabalha sozinho, 80 imóveis na cartela
- Quer: parecer maior do que é, atender 24/7 sem contratar ninguém
- Não quer: contratar assistente humano (custa mais que Anfitri)
- Usa o sistema: 1-2h por dia distribuídas

**Persona 4 — João, lead final (consumidor)**
- Não é usuário cadastrado, é quem conversa com a IA via WhatsApp
- Quer: respostas rápidas, fotos do imóvel, marcar visita sem fricção
- Não quer: bot burro, ficar repetindo informação, esperar 2 dias por resposta

---

## 3. Modelo de negócio e planos

### 3.1 Modelo

SaaS B2B com cobrança recorrente mensal, sem fidelidade contratual. Cliente pode cancelar a qualquer momento, com aviso de 30 dias para encerramento de operação (proteção contra perda abrupta de dados do cliente final).

### 3.2 Estrutura de planos

**Trial — gratuito por 14 dias**
- Acesso apenas a: IA conversacional e agendamento automático
- Não inclui: CRM completo, painéis, importação de dados, suporte prioritário
- Limite: 100 conversas no período
- Objetivo: provar valor da IA antes do compromisso financeiro

**Solo — R$ 297/mês**
- 1 corretor
- Até 50 imóveis na cartela
- IA conversacional ilimitada
- Agendamento automático
- CRM básico (kanban de leads, ficha de imóvel)
- Importação CSV
- Suporte por email

**Imobiliária — R$ 1.499,90/mês (até 5 corretores) + R$ 89/corretor adicional**
- Tudo do Solo
- Múltiplos corretores com permissões
- Distribuição automática de leads
- Painel administrativo
- Importação automatizada de CRMs concorrentes
- Áudio (transcrição + TTS)
- Imagens (interpretação por visão computacional)
- Briefing automático de visita
- Insights de IA por lead
- Suporte por WhatsApp

**Performance — R$ 1.997/mês (até 15 corretores) + R$ 79/corretor adicional**
- Tudo do Imobiliária
- SLA contratual de uptime
- Suporte prioritário com tempo de resposta garantido
- Onboarding white-glove (suporte humano dedicado nos primeiros 30 dias)
- Customização do tom de voz da IA
- Relatórios avançados
- Acesso antecipado a novas features

### 3.3 Política de preços

- Sem success fee, sem comissão sobre vendas, sem cobrança por mensagem ou conversa
- Cliente sabe exatamente quanto pagará todo mês
- Reajuste anual pelo IPCA, máximo limitado por contrato
- Trial não exige cartão de crédito; conversão para pago requer cadastro de método

### 3.4 Funcionalidades por plano (matriz)

| Funcionalidade | Trial | Solo | Imobiliária | Performance |
|---|:-:|:-:|:-:|:-:|
| IA conversacional WhatsApp | ✓ | ✓ | ✓ | ✓ |
| Agendamento automático | ✓ | ✓ | ✓ | ✓ |
| Limite de imóveis | 25 | 50 | Ilimitado | Ilimitado |
| Múltiplos corretores | – | – | ✓ | ✓ |
| CRM completo | – | ✓ | ✓ | ✓ |
| Importação CSV | – | ✓ | ✓ | ✓ |
| Importação automatizada de CRM | – | – | ✓ | ✓ |
| Onboarding 5 min via QR | ✓ | ✓ | ✓ | ✓ |
| Áudio (Whisper + TTS) | – | – | ✓ | ✓ |
| Imagens (visão) | – | – | ✓ | ✓ |
| Briefing automático de visita | – | – | ✓ | ✓ |
| Painel administrativo | – | – | ✓ | ✓ |
| Distribuição automática de leads | – | – | ✓ | ✓ |
| Tom de voz customizado | – | – | – | ✓ |
| SLA contratual | – | – | – | ✓ |
| Onboarding assistido | – | – | – | ✓ |

---

## 4. Funcionalidades — MVP v1 (escopo completo)

### 4.1 Onboarding em 5 minutos via QR Code

**Objetivo:** permitir que um cliente novo (corretor ou imobiliária) saia do ponto zero e tenha a IA operando em um número de WhatsApp em até 5 minutos, sem suporte humano.

**Fluxo detalhado:**

1. **Geração de QR Code** — comercial gera um QR Code único e exclusivo no painel interno Anfitri, vinculado ao cliente (com CNPJ pré-cadastrado) e validade de 24 horas.

2. **Escaneamento** — cliente escaneia QR Code com celular; abre o app web Anfitri em mobile, já identificado.

3. **Login com Google** (~30 segundos) — botão de login com Google captura: e-mail, nome, avatar e refresh token do Google Calendar.

4. **Conexão WhatsApp** (~60 segundos) — fluxo de Embedded Signup oficial da Meta abre dentro do app. Cliente seleciona ou cadastra número, autoriza permissões. Token de acesso é retornado e criptografado em banco.

5. **Importação da base** (~90 segundos, paralelo) — cliente escolhe um de três caminhos:
   - **CSV/Excel:** upload de arquivo (suporta formatos exportados de Jetimob, Imobzi, Vista, Kenlo, Tecimob)
   - **Link de portal:** cola URLs de anúncios públicos do Zap, Viva Real ou OLX; sistema extrai dados via scraping de páginas públicas
   - **Foto da ficha:** upload de imagens de fichas físicas; OCR + LLM estrutura dados automaticamente
   
   Processamento acontece em background; cliente vê progresso em tempo real.

6. **Definição do tom de voz** (~45 segundos, paralelo) — cliente escolhe entre 4 templates pré-prontos (formal, amigável, direto, consultivo) ou faz upload de até 3 conversas reais antigas (em CSV ou imagens) das quais a IA extrai automaticamente o tom para imitar. Configuração de horário comercial e regras básicas (ex: "nunca dar desconto sem aprovação").

7. **Teste com número próprio** (~75 segundos) — cliente é instruído a mandar mensagem para seu próprio número WhatsApp recém-conectado. IA responde com saudação personalizada, sugerindo um imóvel da base recém-importada. Cliente valida que está funcionando.

8. **Conclusão** — tela final confirma "Anfitri operando" e mostra próximos passos sugeridos (convidar corretores, configurar distribuição de leads, etc).

**Regras de negócio:**
- Total alvo: 5 minutos. Etapas 3 e 4 ocorrem em paralelo; etapa 5 só inicia quando ambas terminam.
- Se etapa de importação demorar mais de 3 minutos (base muito grande), cliente recebe opção de "começar com IA respondendo dúvidas gerais enquanto importa".
- Cliente que abandona o fluxo no meio recebe link por e-mail para retomar de onde parou.
- Falhas em qualquer etapa devem ter mensagem clara e botão de "falar com suporte" (mesmo que suporte não esteja prometido no plano).

**Casos de exceção previstos:**
- Número WhatsApp já está vinculado a outro Business Manager: orientações para liberar.
- CSV mal formatado: importação inicia parcial, mostra erros específicos, cliente decide se prossegue.
- CNPJ ainda não verificado pela Meta: cliente pode usar conta sandbox da Meta temporariamente; migração para conta verificada quando aprovado.

### 4.2 Migração automatizada de CRM antigo

**Objetivo:** zerar o atrito de troca de plataforma, permitindo que imobiliárias com CRMs existentes (Jetimob, Imobzi, Vista, Kenlo, Tecimob) tragam toda sua base de imóveis, leads e histórico sem trabalho manual significativo.

**Estratégia técnica:** não integração via API (concorrentes não cedem), mas importação via arquivos de exportação que todos os CRMs permitem gerar.

**Caminhos de entrada suportados:**

1. **Upload de CSV/Excel** — formatos de exportação nativos dos principais CRMs do mercado. Sistema mantém biblioteca de "perfis de origem" reconhecendo cabeçalhos típicos de cada CRM concorrente.

2. **Link de portal imobiliário** — cliente cola lista de URLs de anúncios públicos; scraper extrai título, descrição, fotos, características, preço.

3. **Foto da ficha** — para imobiliárias com fichas em papel ou PDFs antigos; OCR (Tesseract ou Google Vision) extrai texto, LLM estrutura.

4. **Pasta zip com fotos** — para casos em que imóveis estão num CRM mas fotos estão em outro lugar (Drive, Dropbox); cliente envia zip com fotos nomeadas por código do imóvel.

**Pipeline de processamento:**

1. **Detecção de formato** — LLM identifica tipo de dado pelo cabeçalho/conteúdo.

2. **Mapeamento de campos** — LLM analisa amostra de 10 linhas e propõe mapeamento "coluna_origem → campo_anfitri"; cliente revisa e aprova com 1 clique antes de processar lote completo.

3. **Normalização** — valores monetários (R$ 1.500.000,00 → 1500000 centavos), áreas (vírgula vs ponto), endereços (CEP padronizado).

4. **Deduplicação fuzzy** — match por CEP exato + similaridade Levenshtein no endereço + tolerância de 5% em valor/área. Duplicatas marcadas para revisão.

5. **Enriquecimento** — geocoding via Google Maps API (latitude/longitude), geração de embeddings via Voyage para busca semântica posterior, tags automáticas baseadas em descrição ("aceita pet", "varanda gourmet", etc).

6. **Download de mídias** — fotos baixadas, otimizadas (compressão, resize, thumbnails) e armazenadas em Cloudflare R2.

7. **Preview e confirmação** — antes de gravar definitivamente, cliente vê: total de imóveis importados, total de leads, duplicatas detectadas, erros não resolvidos. Decide se prossegue, ajusta ou cancela.

**Importação de leads:**
- Mesmo pipeline, com campos diferentes
- Histórico de conversas, se exportado, importado para análise da IA (mas não para reativação automática sem novo consentimento LGPD)
- Estágio do funil mapeado para nomenclatura Anfitri

**Limites:**
- Importação assíncrona em background; e-mail/WhatsApp notifica quando concluído
- Bases muito grandes (>10.000 imóveis) podem demorar 2-4 horas; cliente vê progresso
- Custo de processamento incluído no plano (não cobrado à parte)

### 4.3 IA conversacional ponta a ponta

**Objetivo:** atender leads via WhatsApp 24 horas por dia, com qualidade indistinguível de um corretor humano dedicado, do primeiro "oi" até a visita agendada.

#### 4.3.1 Capacidades da IA

A IA é capaz de:

- **Receber e enviar texto** — mensagens convencionais.
- **Receber áudios** — transcrição via Whisper, processamento como texto.
- **Enviar áudios** — síntese de voz via ElevenLabs com voz personalizável (default: voz padrão brasileira; Performance: clonagem da voz de pessoa específica).
- **Receber imagens** — interpretação por modelo multimodal (Claude Sonnet 4.5 ou GPT-4o). Casos: lead manda foto de imóvel concorrente perguntando "tem algo parecido?"; lead manda foto de documento; lead manda print de conversa.
- **Enviar imagens** — fotos do catálogo do imóvel, mapas, plantas, comprovantes.
- **Enviar vídeos** — vídeos do imóvel se existirem na cartela.
- **Enviar documentos** — fichas em PDF, contratos, comprovantes.
- **Enviar localização** — mapa do imóvel, ponto de encontro para visita.
- **Usar mensagens interativas** — botões ("Sim, marcar visita" / "Não, ver outros"), listas (3 horários disponíveis).

#### 4.3.2 Fluxo de uma mensagem

1. **Recebimento** — Meta Cloud API envia webhook ao Anfitri.
2. **Validação** — assinatura HMAC verificada; idempotência checada (mensagem duplicada não processa duas vezes).
3. **Identificação do lead** — match por número de telefone (E.164); se novo, cria lead automaticamente.
4. **Persistência** — mensagem salva em banco.
5. **Pré-processamento** — se áudio, transcreve; se imagem, gera descrição.
6. **Enfileiramento** — vai para fila de processamento de IA.
7. **Construção de contexto** — sistema monta o prompt com: tom de voz da imobiliária, dados do lead, perfil construído até agora, últimas 20 mensagens da conversa, sumário das mensagens anteriores se conversa longa.
8. **Chamada ao Claude** — LLM decide próxima ação (responder, buscar imóvel, agendar, escalar).
9. **Execução de tools** — se a LLM pediu ferramenta (buscar imóvel, consultar agenda), executa e devolve resultado.
10. **Loop** — LLM recebe resultado da ferramenta, decide próximo passo; ciclo continua até resposta final pronta.
11. **Guardrails** — validação de output (sem alucinações de preço, sem promessas indevidas, sem informações pessoais inventadas).
12. **Humanização** — delay aleatório de 3-8 segundos antes de enviar; quebra de mensagens longas em 2-3 partes; "digitando..." aparece.
13. **Envio** — Meta Cloud API envia a resposta.
14. **Atualização de estado** — perfil do lead atualizado, conversa atualizada, custos contabilizados.

#### 4.3.3 Tools disponíveis ao agente

A IA tem acesso ao seguinte conjunto de ferramentas:

- **search_properties** — busca imóveis no catálogo por filtros estruturados (tipo, faixa de preço, bairro, número de quartos, características) e/ou similaridade semântica ("apartamento aconchegante para casal jovem").
- **get_property_details** — recupera ficha completa de um imóvel.
- **send_property_media** — envia fotos, vídeos, plantas ou PDF de um imóvel.
- **check_broker_availability** — consulta Google Calendar do corretor responsável e retorna horários livres nos próximos 7 dias.
- **schedule_visit** — cria a visita no banco e no Google Calendar do corretor; dispara notificações.
- **update_lead_profile** — registra informações extraídas da conversa no perfil do lead (faixa de preço, bairros de interesse, urgência, objeções, dados pessoais).
- **escalate_to_human** — pausa a IA e notifica o corretor humano para assumir; usado em casos complexos, ameaças, reclamações, ou quando lead pede explicitamente.
- **send_template_message** — envia mensagem de template aprovado pela Meta (usado para notificações fora da janela de 24h).
- **request_negotiation_approval** — quando lead pede desconto, IA pausa e envia proposta ao corretor que aprova/contraproposta pelo app. (Marcado como v2; no MVP, todo pedido de desconto vai para escalation.)

#### 4.3.4 Memória do lead

A IA tem dois níveis de memória:

**Curto prazo:** últimas 20 mensagens da conversa, incluídas integralmente no contexto a cada interação.

**Longo prazo:** perfil estruturado do lead (JSON) atualizado pela IA periodicamente. Campos incluem:
- Finalidade (compra, aluguel)
- Faixa de preço (mínimo, máximo)
- Regiões de interesse
- Tipo de imóvel preferido
- Características desejadas (quartos, vagas, etc)
- Características desejáveis mas não essenciais
- Urgência (alta, média, baixa)
- Razão da busca (mudança, investimento, primeiro imóvel)
- Composição familiar (se mencionada)
- Objeções já levantadas
- Imóveis já vistos em outras imobiliárias (se mencionado)
- Histórico de visitas
- Observações livres

Esse perfil aparece no painel do corretor e é usado para gerar o briefing pré-visita.

#### 4.3.5 Quando a IA NÃO age sozinha

A IA escalonar para humano quando:

- Lead pede explicitamente para falar com pessoa
- Lead reclama formalmente, ameaça ação jurídica ou demonstra irritação extrema
- Lead pede desconto ou condição especial fora do permitido
- Lead pergunta algo que IA não consegue responder com confiança após 2 tentativas
- Conversa atinge 50 mensagens sem agendar visita (provável atendimento difícil)
- Lead manda documento que parece sensível (RG, CPF, contracheque)
- Lead menciona urgência crítica (ex: "preciso até amanhã")
- Pedido envolve transação financeira (sinal, reserva, contrato)

Em todos esses casos, IA envia uma mensagem de transição ("vou chamar o corretor responsável, um momento") e o corretor recebe notificação imediata via WhatsApp e push.

#### 4.3.6 Configuração de tom de voz

Cada imobiliária define um tom de voz que a IA aplica em todas as respostas. Templates iniciais:

- **Formal** — "Senhor(a)", "à disposição", "cordialmente"
- **Amigável** — "oi!", "fica tranquilo", "te ajudo com isso"
- **Direto** — frases curtas, sem floreios, foco em informação
- **Consultivo** — faz perguntas, sugere considerações, parece especialista

Imobiliárias no plano Performance podem customizar livremente:
- Vocabulário específico (ex: nunca usar "vendedor", sempre "consultor")
- Frases proibidas
- Frases obrigatórias em momentos específicos
- Voz clonada para áudios (mediante consentimento da pessoa cuja voz será clonada)

### 4.4 CRM completo

**Objetivo:** ser um CRM imobiliário que se sustenta sozinho, com qualidade equivalente ou superior aos concorrentes, mesmo se a IA fosse retirada.

#### 4.4.1 Gestão de imóveis

**Cadastro de imóvel — campos:**
- Identificação: código interno, título, descrição rica em texto
- Tipo: apartamento, casa, casa em condomínio, sala comercial, prédio comercial, terreno, galpão, fazenda, outros
- Finalidade: venda, aluguel, temporada, venda ou aluguel
- Status: disponível, reservado, em negociação, vendido, alugado, indisponível
- Endereço completo: rua, número, complemento, bairro, cidade, estado, CEP, latitude, longitude
- Características numéricas: quartos, banheiros, suítes, vagas de garagem, área total, área privativa, andar, ano de construção
- Valores: preço de venda, preço de aluguel, condomínio, IPTU anual (todos em centavos para precisão)
- Características booleanas: piscina, academia, elevador, varanda, churrasqueira, mobiliado, aceita pets
- Tags livres: lista extensível ("vista para o parque", "permuta aceita", "financiamento direto", etc)
- Mídia: até 30 fotos, 1 vídeo, link de tour virtual, planta baixa
- Origem: manual, CSV, portal, foto
- Corretor responsável: 1 ou múltiplos

**Listagem de imóveis:**
- Visualização em cards (foto + dados principais) ou tabela
- Filtros combinados: tipo, finalidade, status, faixa de preço, bairro, características booleanas, tags
- Busca por código, endereço ou descrição
- Ordenação: mais recentes, preço crescente/decrescente, mais visitas
- Bulk actions: alterar status em massa, atribuir corretor, exportar CSV

**Detalhe de imóvel:**
- Galeria de fotos com zoom
- Mapa com localização
- Tabela de leads interessados
- Histórico de visitas
- Histórico de alterações (auditoria)
- Ações: editar, duplicar, arquivar, compartilhar link público

**Compartilhamento público:**
- Cada imóvel pode ter uma URL pública (ex: anfitri.com.br/i/CODIGO) que o corretor compartilha com o lead
- Página mobile-first com fotos, características, mapa
- Botão "conversar pelo WhatsApp" abre conversa no número da imobiliária e dispara contexto pré-carregado para a IA

#### 4.4.2 Gestão de leads

**Cadastro de lead — campos:**
- Identificação: nome, e-mail, telefone (formato E.164 internacionalmente válido)
- Perfil estruturado (gerado e atualizado pela IA — ver 4.3.4)
- Estágio no funil: novo, contatado, qualificado, proposta enviada, visita agendada, visita realizada, em negociação, ganho, perdido, esfriado
- Origem do lead: portal específico, site, indicação, manual
- Campanha de origem (se disponível)
- Corretor responsável
- Score de qualificação (0-100, calculado pela IA)
- Temperatura: frio, morno, quente
- Consentimento LGPD: data, origem do consentimento, status (ativo, revogado)

**Visualizações:**
- **Kanban** — colunas por estágio, drag-drop entre colunas, contagem por coluna
- **Lista** — tabela com filtros e ordenação
- **Calendário** — quando lead tem visita agendada, aparece no calendário

**Filtros:**
- Estágio, corretor, origem, temperatura, score
- Faixa de orçamento, regiões de interesse
- Período: criados hoje, últimos 7 dias, últimos 30 dias
- Sem atividade há X dias

**Detalhe de lead:**
- Perfil completo
- Histórico de conversas (transcrição navegável, com áudios reproduzíveis)
- Imóveis de interesse (com link direto)
- Visitas (passadas e agendadas)
- Eventos (mudanças de estágio, atribuições, observações manuais)
- Ações: editar perfil, mover de estágio, reatribuir corretor, escalar, marcar como perdido, exportar conversa

**Distribuição automática de leads** (planos Imobiliária e Performance):
- Regras configuráveis: round-robin, por região, por especialidade, por carga atual
- Capacidade máxima por corretor (max leads ativos simultâneos)
- Reatribuição automática se corretor não responder em X horas
- Override manual sempre disponível

#### 4.4.3 Gestão de visitas

**Cadastro de visita — campos:**
- Lead, imóvel, corretor
- Data e hora agendada
- Duração estimada (default 60 minutos)
- Status: agendada, confirmada, acontecendo, realizada, cancelada, no-show, reagendada
- ID do evento no Google Calendar do corretor
- Briefing gerado pela IA (texto rico)
- Resultado pós-visita: interessado, não interessado, quer negociar, quer ver outros imóveis, fechou negócio
- Anotações do corretor
- Feedback livre

**Calendário consolidado:**
- Visão de mês, semana, dia
- Visitas de todos os corretores (admin) ou só do corretor logado
- Cores por status
- Click abre detalhe da visita

**Briefing automático pré-visita:**
- Card visual que o corretor vê antes da visita
- Conteúdo gerado pela IA com base na conversa toda:
  - Resumo do lead em 2-3 linhas
  - Perfil: composição familiar, urgência, faixa de preço, objeções
  - Imóveis já vistos em outras imobiliárias (se mencionado)
  - Pontos sensíveis (ex: "preocupado com escola dos filhos")
  - Sugestões de abordagem (ex: "começar mostrando a varanda, foi o que mais elogiou nas fotos")
  - Próximos passos prováveis após a visita

**Lembretes automáticos:**
- 24h antes: mensagem para o lead confirmando visita
- 2h antes: mensagem para o lead com endereço, mapa e telefone do corretor
- 1h antes: notificação push para o corretor com briefing
- 30 min após o horário previsto: corretor recebe push perguntando resultado

**Pós-visita:**
- Sistema pergunta resultado ao corretor (push + e-mail)
- Resultado registrado, lead movido no funil
- Se interessado, IA pode reativar conversa com follow-up programado
- Se quer negociar, escala para corretor

#### 4.4.4 Gestão de corretores

**Cadastro de corretor — campos:**
- Dados pessoais: nome, e-mail, telefone, avatar
- CRECI
- Bio
- Especialidades (tags: aluguel, comercial, alto-padrão, etc)
- Permissão: corretor, admin, dono

**Integrações pessoais:**
- Google Calendar conectado
- Configurações de agenda: horário de trabalho, dias úteis, duração padrão de visita, tempo de deslocamento entre visitas
- Status: aceita novos leads ou não, capacidade máxima

**Estatísticas (desnormalizadas, atualizadas via job):**
- Total de leads no histórico
- Total de visitas realizadas
- Total de vendas/aluguéis fechados
- Taxa de conversão por estágio
- Tempo médio de resposta a leads (quando não via IA)

**Painel pessoal do corretor:**
- "Minha agenda hoje"
- "Meus leads ativos"
- "Visitas confirmadas para os próximos dias"
- "Leads aguardando minha atenção" (escalados pela IA)
- "Briefing de próxima visita"

### 4.5 Painel administrativo (consolidado)

Diferente do painel admin standalone que vem no v2, o MVP entrega um conjunto de visualizações administrativas dentro do app principal, disponíveis para usuários com role OWNER ou ADMIN.

**Dashboards:**
- Total de leads no período (com comparação ao período anterior)
- Total de visitas agendadas/realizadas
- Taxa de conversão por estágio do funil
- Tempo médio de resposta da IA
- Top corretores por performance
- Top imóveis por interesse (mais buscados pela IA, mais visitas)

**Monitoramento de conversas:**
- Lista de todas as conversas ativas (todos os corretores)
- Filtros: por corretor, por estágio do lead, por temperatura
- Busca por nome, telefone, conteúdo da mensagem
- Click abre conversa em modo somente leitura

**Auditoria:**
- Log de ações: criação, edição, exclusão de imóveis/leads/usuários
- Quem fez o quê e quando
- Filtros por usuário, tipo de ação, período

**Configurações da imobiliária:**
- Dados gerais: nome, CNPJ, logo, cores
- Tom de voz da IA (escolha de template + customizações)
- Horário comercial
- Regras de distribuição de leads
- Templates de mensagens Meta (gestão e aprovação)
- Integrações: WhatsApp, Google Calendar
- Gestão de plano e billing

### 4.6 Notificações

**Canais:**
- WhatsApp (para corretores) — usando templates Meta aprovados
- E-mail (para admin/owner) — via Resend
- Push web (in-app)

**Eventos que disparam notificações:**

Para corretor:
- Novo lead atribuído
- Visita agendada (com briefing)
- Lead pediu para falar com humano
- Lembrete de visita (1h antes)
- Resultado de visita solicitado (30 min após)
- Lead reativou conversa depois de 7+ dias

Para admin/owner:
- Resumo diário (e-mail às 8h): novos leads, visitas do dia, alertas
- Alertas de custo: IA gastou mais de R$ X em um dia
- Conta WhatsApp com qualidade degradada
- Falha em integração externa
- Novo corretor adicionado
- Cobrança processada/falhou

**Configurações de notificação:**
- Cada usuário pode personalizar quais notificações receber em quais canais
- Modo "não perturbe" com horário configurável
- Fim de semana opt-out

### 4.7 Multimodalidade da IA

Cobertura completa de tipos de mensagem no MVP:

**Texto:**
- Recebe e envia normalmente
- Quebra mensagens longas em 2-3 partes (humaniza)
- Suporta emojis (uso parcimonioso, contextual)
- Reconhece linguagem informal, gírias regionais

**Áudio:**
- Recebimento: transcrição via Whisper (API OpenAI)
- Envio: síntese via ElevenLabs com voz brasileira natural
- Política: IA envia áudio apenas se o lead enviou áudio primeiro (caso contrário, texto)
- Limite: até 30% das respostas em áudio (custo controlado)
- Áudios longos (>30 segundos) sempre quebrados em texto + áudio resumido

**Imagem:**
- Recebimento: descrição gerada por modelo multimodal
- Casos suportados:
  - Foto de imóvel concorrente → IA busca imóveis similares no catálogo
  - Foto de documento (RG, comprovante) → IA reconhece e escala para humano (LGPD: nunca processar)
  - Print de conversa → IA contextualiza
  - Foto de mapa/região → IA pergunta se é a região de interesse
- Envio: fotos do catálogo, mapas, plantas

**Vídeo:**
- Recebimento: descrição básica, frequentemente IA pede para lead descrever em texto
- Envio: vídeos do catálogo de imóveis (se existirem)

**Documento (PDF):**
- Recebimento: leitura de texto extraído, escala para humano se conteúdo for sensível
- Envio: fichas de imóvel, plantas, contratos (manualmente curados)

**Localização:**
- Recebimento: IA reconhece coordenadas, contextualiza ("você está perto do imóvel X?")
- Envio: mapa do imóvel, ponto de encontro para visita

**Botões e listas interativas:**
- Usado pela IA quando há decisão clara entre opções limitadas
- Ex: "Marcar visita?" → [Sim, terça 14h] [Sim, quinta 10h] [Outro horário]
- Ex: Lista de 3 imóveis para escolher detalhar

### 4.8 Integrações externas (escopo do MVP)

- **Meta WhatsApp Cloud API** — recebimento e envio de mensagens, gestão de templates, embedded signup
- **Google OAuth + Calendar API** — autenticação e gestão de agendas dos corretores
- **Anthropic Claude API** — modelo principal de conversação e raciocínio
- **OpenAI Whisper API** — transcrição de áudio
- **ElevenLabs API** — síntese de voz (TTS)
- **Voyage AI** — embeddings para busca semântica
- **Google Maps API** — geocoding de imóveis, mapas
- **Cloudflare R2** — armazenamento de mídia (fotos, áudios, documentos)
- **Stripe** — pagamentos por cartão internacional
- **Asaas** — pagamentos via PIX e boleto (Brasil)
- **Resend** — envio de e-mails transacionais
- **Langfuse** — observabilidade de LLM
- **Sentry** — monitoramento de erros
- **PostHog** — analytics de produto

---

## 5. Funcionalidades — Roadmap pós-MVP

### 5.1 v2 — Painel administrativo standalone

Aplicação separada (subdomínio admin.anfitri.com.br) com foco em:
- Dashboards executivos completos (BI)
- Modo "espião" — admin acompanha conversa ao vivo e pode injetar sugestões discretas
- Gestão centralizada de múltiplas filiais
- Relatórios customizáveis e exportáveis
- Análise de qualidade da IA (sample de conversas com avaliação)
- Auditoria avançada com timeline visual

### 5.2 v2 — Negociação automatizada com aprovação humana

Fluxo onde a IA pode propor descontos e condições, mas sempre com aprovação humana antes de comunicar ao lead:
- Lead pede desconto
- IA detecta intenção e cria "Pedido de aprovação" no app do corretor
- Corretor recebe push, vê contexto completo, define resposta (aprovar, contraproposta, recusar)
- IA executa a decisão do corretor mantendo tom de voz
- Tempo limite: se corretor não responder em X minutos, IA mantém posição original

### 5.3 v3 — App mobile nativo

React Native (iOS + Android) com:
- Painel do corretor otimizado para mobile
- Notificações push nativas
- Modo offline para visualizar leads e briefings
- Captura rápida de fotos para cadastrar imóveis na rua
- Reconhecimento de voz para anotações

### 5.4 v3 — Agente de angariação de imóveis

Sistema que prospecta proativamente novos imóveis:
- Monitoramento de anúncios em portais (privados/proprietários)
- Análise de mercado por região (preços, demanda, oferta)
- Sugestão de proprietários a prospectar
- Mensagens iniciais automatizadas (com consentimento)
- Acompanhamento até conversão em cartela

Status: aguardando viabilidade técnica e jurídica.

### 5.5 v3+ — Outras evoluções planejadas

- Multi-número por imobiliária (filiais com WhatsApps separados)
- Integração com portais (Zap, Viva Real) para publicação automática
- Geração de descrições de imóveis com IA
- Assinatura de contratos digitalmente (DocuSign/Clicksign)
- Pagamento de sinal/reserva direto pelo WhatsApp
- IA proativa: detecta lead "morto" e tenta reativar com novo imóvel adequado
- Marketplace de imóveis entre imobiliárias (parceria/permuta)
- API pública para integrações de terceiros
- Acesso por voz (WhatsApp call com IA)

---

## 6. Requisitos técnicos

### 6.1 Stack tecnológica

**Frontend:**
- Next.js 15 (App Router)
- TypeScript 5.7+
- TailwindCSS 4+
- shadcn/ui
- TanStack Query (server state)
- Zustand (UI state)

**Backend:**
- Node.js 22 LTS
- NestJS com Fastify adapter
- TypeScript 5.7+

**Banco de dados:**
- PostgreSQL 16
- Extensões: pgvector (embeddings), pg_trgm (busca fuzzy), unaccent, pgcrypto
- Hospedagem: Railway na fase de desenvolvimento; Hetzner VPS dedicada em produção
- PgBouncer em produção (transaction mode)

**ORM e migrations:**
- Prisma

**Filas e cache:**
- Redis (Upstash ou self-hosted)
- BullMQ para filas

**Storage:**
- Cloudflare R2 (S3-compatible)

**Autenticação:**
- BetterAuth (open-source, sem custo recorrente)
- Google OAuth

**Deploy:**
- Frontend: Vercel
- Backend: Railway (dev/staging), Hetzner VPS (produção)
- DNS/CDN: Cloudflare

**Monitoramento:**
- Langfuse (LLM)
- Sentry (erros)
- PostHog (analytics)
- BetterStack (uptime)

**Repositório:**
- Monorepo Turborepo
- GitHub Actions para CI/CD

### 6.2 Estrutura do código

```
anfitri/
├── apps/
│   ├── web/                 # Next.js — painel
│   └── api/                 # NestJS — backend
├── packages/
│   ├── database/            # Prisma schema + migrations
│   ├── shared/              # Types, validators (Zod), constantes
│   ├── ai/                  # Agente IA, prompts, tools
│   └── whatsapp/            # Cliente Meta Cloud API
├── infra/
│   ├── docker/              # Dockerfiles e compose
│   └── scripts/             # Deploy, manutenção
└── docs/                    # Documentação técnica
```

### 6.3 Padrões de arquitetura

- **Multi-tenancy por linha** — toda tabela com dados de cliente tem `organizationId`; middleware força filtro em toda query
- **Idempotência em integrações** — webhooks Meta podem chegar duplicados; toda operação que cria recurso usa idempotency key
- **Eventual consistency** — stats podem estar segundos atrasados; verdade absoluta apenas em transações críticas
- **Soft delete** — registros importantes nunca são deletados fisicamente (LGPD: deleção real apenas em janela de retenção)
- **Defense in depth** — validação no front, no back e no banco

### 6.4 Performance (targets)

- Tempo de carregamento inicial (LCP): < 2 segundos
- Tempo de resposta de API (p95): < 500ms
- Tempo de resposta da IA (p95): < 8 segundos
- Disponibilidade: 99.5% no MVP, 99.9% pós Performance

### 6.5 Escalabilidade

- Arquitetura suporta até 1000 organizações na mesma instância sem reestruturação
- Filas dimensionadas para 100.000 mensagens/dia
- Banco preparado para 10M leads no total

---

## 7. Integrações externas (detalhamento)

### 7.1 Meta WhatsApp Cloud API

**Uso:** envio e recebimento de mensagens, gestão de templates, embedded signup para onboarding.

**Custos:**
- Conversas iniciadas pelo usuário: gratuitas
- Conversas iniciadas pela empresa (template): R$ 0,16 - R$ 0,40 por janela de 24h

**Aprovações necessárias:**
- Verificação do CNPJ Anfitri (prazo: 5-15 dias)
- Aprovação de templates de mensagem (prazo: 24-72h por template)

**Templates iniciais a aprovar:**
- Confirmação de visita agendada
- Lembrete de visita 24h antes
- Lembrete de visita 2h antes
- Mensagem de boas-vindas (após primeira interação)
- Notificação de novo imóvel disponível (categoria marketing)

### 7.2 Anthropic Claude API

**Modelo principal:** Claude Sonnet 4.5

**Uso:**
- Conversação principal com leads
- Análise e estruturação de dados
- Geração de briefings
- Mapeamento de campos em importações
- Sumarização de conversas longas

**Custos estimados (por organização média, 200 leads ativos):** R$ 80-150/mês

**Estratégias de otimização:**
- Cache de respostas para perguntas frequentes
- Sumarização periódica de conversas longas para reduzir tokens
- Prompts otimizados, versionados, com testes A/B

### 7.3 Google Calendar API

**Uso:**
- Leitura de disponibilidade dos corretores
- Criação de eventos de visita
- Atualizações de visita (reagendamento, cancelamento)
- Lembretes nativos do Google

**Permissões solicitadas:** apenas calendar.events (escopo mínimo)

### 7.4 Outras integrações (detalhes técnicos no documento de arquitetura)

- **OpenAI Whisper** — transcrição (~R$ 20-40/cliente/mês)
- **ElevenLabs** — TTS (~R$ 30-60/cliente/mês)
- **Voyage AI** — embeddings (~R$ 5-10/cliente/mês)
- **Cloudflare R2** — storage (~R$ 10-30/cliente/mês)
- **Stripe + Asaas** — pagamentos (~3-4% sobre transações)
- **Resend** — e-mails (~R$ 5-10/cliente/mês)

---

## 8. Segurança, compliance e LGPD

### 8.1 LGPD — Lei Geral de Proteção de Dados

**Anfitri atua como operador** dos dados pessoais que processam em nome das imobiliárias (controladoras).

**Mecanismos implementados:**

- **Consentimento explícito do lead** — primeira mensagem da IA inclui informação sobre tratamento de dados e link para política de privacidade
- **Direito de acesso** — endpoint público (anfitri.com.br/lgpd) onde qualquer titular pode solicitar acesso aos seus dados
- **Direito de exclusão** — fluxo automatizado: titular pede exclusão → confirmação por canal verificável → dados deletados em até 15 dias úteis
- **Direito de portabilidade** — exportação em CSV/JSON
- **Direito de revogação** — opt-out via WhatsApp ("digite SAIR") encerra todo processamento
- **Retenção configurável** — cada imobiliária define quanto tempo manter conversas (default: 365 dias após última interação)
- **Pseudonimização em logs** — telefones mascarados em logs operacionais (+5511***9999)
- **Audit log completo** — todas as operações que envolvem dados pessoais são registradas
- **DPO indicado** — Anfitri tem encarregado interno; cada imobiliária pode indicar o seu

**Contratos:**
- DPA (Data Processing Agreement) assinado com cada imobiliária cliente
- Cláusula de subcontratados (Anthropic, OpenAI, ElevenLabs, etc) com responsabilidades claras

### 8.2 Segurança técnica

**Em trânsito:**
- TLS 1.3 obrigatório em todas as comunicações
- Certificados gerenciados pela Cloudflare

**Em repouso:**
- PostgreSQL com disk encryption
- Campos sensíveis (access tokens Meta, refresh tokens Google) criptografados em camada de aplicação (AES-256-GCM)

**Autenticação:**
- BetterAuth com sessions seguras
- Suporte a 2FA (futuro, v2)
- Senhas com hash Argon2id
- Rate limit agressivo em endpoints de login

**Autorização:**
- RBAC (Role-Based Access Control) com três níveis: owner, admin, broker
- Middleware força isolamento de organizações em toda query
- Auditoria de acesso a dados sensíveis

**Secrets:**
- Nunca em código
- Gerenciados via env vars no Railway/Vercel
- Rotação semestral programada
- Acesso restrito por necessidade

**Rate limiting:**
- Por IP, por organização, por endpoint
- Mais agressivo em endpoints de auth e webhooks

**Headers de segurança:**
- CSP restritivo em rotas autenticadas
- HSTS, X-Frame-Options, X-Content-Type-Options

**Auditoria:**
- Todas as ações que alteram dados são logadas em `audit_logs`
- Logs imutáveis (append-only)
- Retenção: 5 anos

### 8.3 Backups e disaster recovery

- Backups automáticos do PostgreSQL: a cada 6 horas
- Retenção de backups: 30 dias
- Backups armazenados em região diferente do banco principal
- RPO (Recovery Point Objective): máximo de 6h de perda de dados
- RTO (Recovery Time Objective): máximo de 4h para recuperação total

### 8.4 Compliance Meta

- Adesão a todos os termos da WhatsApp Business Platform
- Mensagens automatizadas sempre dentro da janela de 24h ou via template aprovado
- Opt-out fácil e respeitado
- Disclaimer de IA na primeira mensagem
- Monitoramento de qualidade da conta WhatsApp (alerta se cair para YELLOW)

### 8.5 Compliance CDC

- Direito de arrependimento respeitado em planos (7 dias para reembolso integral)
- Comunicação clara de preços e condições
- Sem cláusulas abusivas em contratos
- Atendimento humano disponível para questões críticas

---

## 9. Operação e suporte

### 9.1 Níveis de suporte por plano

**Trial e Solo:**
- E-mail (resposta em até 48h úteis)
- Base de conhecimento auto-atendimento

**Imobiliária:**
- WhatsApp (resposta em até 8h úteis)
- E-mail
- Base de conhecimento

**Performance:**
- WhatsApp prioritário (resposta em até 2h úteis)
- E-mail
- SLA contratual de uptime (99.9%)
- Onboarding white-glove (suporte humano por 30 dias)
- Reunião mensal de sucesso do cliente

### 9.2 Documentação para o cliente

- Base de conhecimento com artigos passo a passo
- Vídeos curtos (2-5 min) cobrindo funcionalidades principais
- Guia de boas práticas de uso
- FAQ
- Tutorial interativo no primeiro login

### 9.3 Runbook operacional interno

- Procedimentos para incidentes comuns (banco fora, Meta API com problema, custos elevados)
- Quem chamar e quando
- Como fazer rollback de deploy
- Como restaurar backup
- Comunicação com clientes em caso de outage

### 9.4 Status page pública

- status.anfitri.com.br
- Status em tempo real de cada componente (API, WhatsApp, IA, banco)
- Histórico de incidentes
- Notificação por e-mail para inscritos

### 9.5 Onboarding de novos clientes

**Self-service (Trial, Solo, Imobiliária):**
- Fluxo via QR Code (descrito em 4.1)
- Tutorial interativo no app
- Base de conhecimento disponível

**Assistido (Performance):**
- Reunião inicial de kickoff (1h)
- Configuração feita junto com cliente
- 3 sessões de acompanhamento nos primeiros 30 dias
- Treinamento dos corretores

---

## 10. Critérios de aceite do MVP

O MVP v1 é considerado pronto para lançamento quando todos os critérios abaixo são atendidos:

### 10.1 Critérios funcionais

- [ ] Novo cliente consegue fazer onboarding completo em menos de 5 minutos em 80% dos casos
- [ ] IA responde mensagens de WhatsApp em menos de 8 segundos no p95
- [ ] IA agenda visita do início ao fim sem intervenção humana em pelo menos 70% das conversas qualificadas
- [ ] Importação automatizada processa CSVs dos 5 maiores CRMs concorrentes corretamente em pelo menos 90% dos campos
- [ ] Briefing automático de visita é gerado em todas as visitas agendadas
- [ ] CRM permite cadastro, edição, busca e filtro de imóveis e leads
- [ ] Kanban de leads funcional com drag-drop
- [ ] Calendário sincronizado com Google Calendar dos corretores
- [ ] Notificações enviadas corretamente em todos os eventos previstos
- [ ] Multimodalidade completa (texto, áudio, imagem) funcionando

### 10.2 Critérios não-funcionais

- [ ] Disponibilidade de 99.5% durante o piloto (1 mês)
- [ ] Backup e restore testados
- [ ] LGPD: endpoints de titular funcionais (acesso, exclusão, exportação)
- [ ] Audit log capturando todas as ações sensíveis
- [ ] Observabilidade configurada (Langfuse, Sentry, PostHog)
- [ ] Custo médio por cliente abaixo de R$ 540/mês na operação

### 10.3 Critérios de qualidade

- [ ] Cobertura de testes (unit + integração): mínimo 60%
- [ ] Zero vulnerabilidades críticas em audit de dependências
- [ ] Performance Web Vitals em verde (LCP, FID, CLS)
- [ ] Acessibilidade básica (WCAG 2.1 AA) no painel
- [ ] Documentação técnica atualizada

### 10.4 Critérios de negócio

- [ ] Cliente piloto operando em produção há pelo menos 2 semanas
- [ ] Pelo menos 100 conversas reais processadas pela IA
- [ ] Pelo menos 20 visitas agendadas pela IA
- [ ] NPS do cliente piloto positivo
- [ ] Termos de uso, política de privacidade e DPA aprovados pelo jurídico
- [ ] Verificação Meta completa, sem dependência de sandbox
- [ ] Cobrança via Stripe/Asaas funcionando

---

## 11. Restrições e premissas

### 11.1 Restrições explícitas

- **Não fazemos integração com APIs proprietárias de CRMs concorrentes** — eles não permitem; migração se dá via arquivos exportados
- **Não usamos APIs não oficiais do WhatsApp (Baileys, etc)** — risco de banimento inviabiliza
- **Não atendemos clientes fora do Brasil no MVP** — escopo geográfico nacional
- **Não suportamos idiomas além de português brasileiro no MVP** — multi-idioma é v3+
- **Não cobramos por sucesso** — modelo de preços fixo, previsível
- **Não vendemos para clientes que não tenham CNPJ ativo** — exigência Meta e jurídica
- **Não armazenamos dados sensíveis** (RG, CPF, contracheques) — quando aparecem, escalamos para humano e marcamos para revisão manual

### 11.2 Premissas assumidas

- Cliente piloto está comprometido com co-criação e fornecerá feedback regular
- Verificação Meta ocorrerá em até 15 dias úteis
- Equipe técnica é sênior e usa IA como par de programação
- Domínio anfitri.com.br está disponível ou será adquirido
- CNPJ Anfitri será aberto e operacional antes do lançamento
- Jurídico tem capacidade de revisar contratos e LGPD em tempo razoável

### 11.3 Riscos conhecidos

**Risco: banimento de conta WhatsApp do cliente**
- Probabilidade: média
- Impacto: alto (cliente perde número principal)
- Mitigação: uso apenas de API oficial, disclaimer de IA, opt-out fácil, monitoramento de qualidade

**Risco: custo de IA escala mais que o esperado**
- Probabilidade: média
- Impacto: médio (compressão de margem)
- Mitigação: circuit breakers por organização, alertas, otimização contínua de prompts, cache agressivo

**Risco: cliente piloto pede features fora de escopo**
- Probabilidade: alta
- Impacto: médio (atraso do lançamento)
- Mitigação: backlog claro v2/v3, comunicação firme do escopo MVP

**Risco: regulação de IA muda (PL 2338/2023 aprovado)**
- Probabilidade: média
- Impacto: alto (pode exigir mudanças no produto)
- Mitigação: acompanhamento jurídico, adesão proativa a boas práticas de transparência

**Risco: concorrente lança feature similar antes**
- Probabilidade: alta
- Impacto: médio (necessidade de diferenciação)
- Mitigação: foco em UX e onboarding (eixos onde concorrentes são fracos)

**Risco: desenvolvedor único (você) ficar incapacitado**
- Probabilidade: baixa
- Impacto: muito alto (projeto para)
- Mitigação: documentação completa, infra como código, backups, possibilidade de passar projeto a terceiro em emergência

---

## 12. Glossário

- **Agente de IA:** sistema que recebe mensagens, decide ações e responde sem intervenção humana, dentro de limites programados.
- **Briefing:** documento gerado pela IA antes de uma visita, resumindo perfil do lead, conversa anterior e sugestões de abordagem.
- **CRM (Customer Relationship Management):** sistema de gestão de relacionamento com clientes.
- **DPA (Data Processing Agreement):** acordo entre controlador e operador de dados pessoais conforme LGPD.
- **DPO (Data Protection Officer):** encarregado de proteção de dados, papel exigido pela LGPD.
- **E.164:** formato internacional padronizado de números de telefone (ex: +5511999999999).
- **Embedded Signup:** fluxo oficial Meta de cadastro de número WhatsApp dentro de aplicação parceira.
- **Embedding:** representação vetorial de texto/imagem usada para busca semântica.
- **Funil:** sequência de estágios pelos quais um lead passa, do primeiro contato ao fechamento.
- **LGPD (Lei Geral de Proteção de Dados):** lei brasileira 13.709/2018.
- **LLM (Large Language Model):** modelo de linguagem como Claude, GPT, Gemini.
- **Lead:** pessoa interessada em comprar ou alugar imóvel.
- **Multimodal:** capacidade de processar múltiplos tipos de dado (texto, áudio, imagem).
- **MVP (Minimum Viable Product):** produto mínimo viável, com escopo reduzido para validação rápida.
- **Onboarding:** processo de cadastro e configuração inicial de um novo cliente.
- **pgvector:** extensão PostgreSQL para armazenar e buscar embeddings.
- **QR Code:** código de barras bidimensional usado aqui para iniciar onboarding.
- **RAG (Retrieval-Augmented Generation):** técnica de IA que busca informação relevante antes de gerar resposta.
- **SLA (Service Level Agreement):** contrato de nível de serviço, geralmente envolvendo uptime.
- **TTS (Text-to-Speech):** síntese de voz a partir de texto.
- **Tool calling:** capacidade do LLM de chamar funções externas durante a conversa.
- **Webhook:** mecanismo pelo qual sistemas externos notificam Anfitri de eventos (ex: nova mensagem WhatsApp).

---

**Versão:** 1.0  
**Status:** aprovado para execução  
**Próxima revisão:** ao final do MVP v1
