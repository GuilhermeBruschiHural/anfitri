# ImobIA — Especificação de Funcionalidades

> **Documento de referência para desenvolvimento.**
> Anexe este arquivo no VS Code / Claude Code como contexto. Ele descreve o produto, os módulos, os campos de cada tela, o fluxo CRM + SDR e o motor de IA (ImobIA) a ser construído.
> **Formato:** Markdown. **Idioma do produto:** Português (Brasil). **Última revisão:** 09/06/2026.

---

## 1. Visão geral

O **ImobIA** é um CRM imobiliário com camada de Inteligência Artificial integrada (atendimento SDR + Business Intelligence). O objetivo é cobrir toda a jornada da imobiliária — da **captação** do imóvel ao **fechamento** do negócio — automatizando o pré-atendimento de leads via WhatsApp, qualificando-os em escala e gerando dados estratégicos para a gestão.

O produto se organiza em **três módulos principais** acessados pelo corretor após login, mais uma **camada transversal de IA (ImobIA)** e uma **camada de Inteligência/BI**.

```
Login do corretor
  └─ acesso a 3 módulos
      1. Cadastro de Imóveis    (captação)
      2. Atendimentos / Pipeline (CRM + SDR)
      3. Documentos             (acervo centralizado)

  Camadas transversais:
      • ImobIA (agente de IA / SDR)
      • Inteligência / BI (dashboards e relatórios)
```

### 1.1 Personas

| Persona | Papel | Permissões-chave |
|---|---|---|
| **Corretor** | Capta imóveis, atende leads, conduz o pipeline | Cadastra imóveis, gerencia seus atendimentos, lê documentos |
| **Analista / Administrativo** | Valida cadastros e autorizações antes da publicação | Aprova/reprova cadastro, edita acervo de documentos |
| **Gestor** | Acompanha resultados e decide investimento de marketing | Acesso total aos dashboards de BI |
| **ImobIA (agente)** | Faz o pré-atendimento 24h, qualifica e roteia leads | Conversa via WhatsApp, cria/atualiza leads no pipeline |
| **Proprietário** | Dono do imóvel captado | Recebe atualizações periódicas por e-mail/WhatsApp |

### 1.2 Glossário

- **Lead** — contato que demonstrou interesse (portal, site, WhatsApp).
- **Oportunidade** — lead que entrou no pipeline de vendas.
- **Captação** — processo de cadastrar um novo imóvel na base.
- **SDR (Sales Development Representative)** — função de pré-vendas; aqui executada pela IA.
- **Pretensão** — intenção comercial do imóvel: venda, locação ou ambas.
- **Pipeline** — funil de evolução do atendimento (ver Módulo 2).
- **Portais** — sites externos de anúncio (ZAP, Viva Real, OLX etc.).

---

## 2. Módulo 1 — Cadastro de Imóveis (Captação)

Formulário multi-seção para registrar um imóvel. Campos marcados com `*` são **obrigatórios**. As seções abaixo refletem exatamente as telas do CRM de referência.

### 2.1 Seção: Proprietário
- `Nome do proprietário` * — texto
- `Tel. Residencial` — telefone (com seletor de país/ícone)
- `Tel. Comercial` — telefone
- `Celular` — telefone (preferencial p/ WhatsApp)
- `E-mail` — e-mail
- `Mídia de origem` * — select (de onde veio a captação)
- `Enviar atividades no imóvel por e-mail para o proprietário` — select (ex.: Semanalmente, Quinzenalmente, Nunca)
- Ações: **+ Adicionar telefone**, **+ Adicionar e-mail** (permite múltiplos contatos)

### 2.2 Seção: Estrutura
- `Finalidade` * — select (Residencial, Comercial, Industrial, Rural, Temporada)
- `Tipo` * — select (Apartamento, Casa, Sobrado, Terreno, Sala comercial, Galpão etc., dependente da Finalidade)

### 2.3 Seção: Localização do imóvel
- `Buscar por` — select (Logradouro, CEP, Bairro)
- `País` — select (default Brasil)
- `Estado` — select (default Paraná)
- `Cidade` — select (default Londrina)
- `Logradouro` — autocomplete de endereço
- **Campos derivados:** Bairro, CEP, Número, Complemento, geolocalização (lat/long) para mapa.

### 2.4 Seção: Características
- `Cadastro por` — texto (preenchido com o corretor logado)
- `Filial` — texto/select (ex.: Unidade Bela Suíça)
- `Referência alternativa` — texto
- `Status` * — select (Provisório, Ativo, Inativo, Vendido, Locado, Suspenso)
- `Pretensão` * — checkboxes (Venda, Locação) — pelo menos uma
- `Condição de pagamento IPTU / ITR` — select (Mensal, Anual)
- `Valor IPTU / ITR` — moeda
- `Valor do Seguro Fiança` — moeda
- `Valor do seguro incêndio` — moeda
- `Padrão` — select (Não informado, Baixo, Médio, Alto, Luxo)
- `Padrão da localização` — select
- `Situação do imóvel` — select (Não informado, Novo, Usado, Em construção, Na planta)
- `Locado` — select (Sim/Não)
- `Autorizado para comercialização` — select (Sim/Não) — **bloqueia publicação se "Não"**
- `Exclusividade` — select (Sim/Não)
- `Ano de construção` — número
- `Ano de reforma` — número
- `Usou FGTS nos últimos 3 anos?` — select (Sim/Não)
- `Aceita financiamento` — select (Sim/Não)
- `Zoneamento` — texto
- `Valor de venda avaliado pela imobiliária` — moeda
- `Valor de locação avaliado pela imobiliária` — moeda

### 2.5 Seção: Detalhes

**Metragem**
- `Área total` — m²
- `Área útil` * — m²
- `Área comum` — m²
- `Área Privativa` — m²
- `Posição solar/Face` — select (Não informado, Norte, Sul, Leste, Oeste...)
- `Posição` — select

**Infraestrutura** (checkboxes, salvo onde indicado)
Alarme · `Altura do pé direito` (texto) · Ar condicionado · Aquecimento de água à gás · Aquecimento de água c/ energia solar · Depósito · Elevador · Gerador · Imóvel no litoral · Imóvel sem condomínio · Interfone · Internet · Jardim de inverno · Lareira · Mezanino · Mobiliado · `Nº de andares` (número) · `Nº do andar` * (número) · Pé direito duplo · Portão eletrônico · Semi-Mobiliado · Terraço · TV a cabo · `Vagas cobertas` (número) · `Vagas descobertas` (número) · `Vagas` * (número)

**Serviços** (checkboxes)
Área de serviço · Ban. de empregada · Copa · Cozinha · Despensa · Dorm. Empregada · Lavanderia · Zelador

### 2.6 Seção: Comodidades (continuação dos Detalhes)

**Lazer** (checkboxes)
Adega · Campo de futebol · Churrasqueira · Ofurô · Piscina · Playground · Quadra de Tênis · Quadra Poliesportiva · Quintal · Sauna · Solarium · Varanda gourmet · Vestiário

**Social**
Aceita Pet (check) · Escritório (check) · `Nº de salas` (número) · Sacada (check) · Varanda (check)

**Íntima**
- `Dormitórios` * — número
- `Nº de banheiros` * — número
- Hidromassagem (check) · Lavabo (check) · Dormitório reversível (check)

**Armários** (checkboxes)
Área de serviço · Banheiro · Closet · Corredor · Cozinha · Dormitórios · Dorm. Empregada · Escritório · Home theater/cinema · Sala

**Piso** (checkboxes)
Aquecido · Ardósia · Bloquete · Carpete · Carpete de acrílico · Carpete de madeira · Carpete de nylon · Cerâmica · Cimento queimado · Contrapiso · Emborrachado · Granito · Laminado · Mármore · Porcelanato · Tábua · Taco de madeira · Vinílico

### 2.7 Seção: Fotos
- Upload por arrastar-e-soltar **ou** botão "Buscar imagens"
- Por foto: toggle **Aparecer no site**, ação **Excluir**
- Visualização em **grid** ou **lista**; botão **Slide Show**
- Reordenação por drag-and-drop (definir foto de capa)

### 2.8 Seção: Publicação na web
- `Anunciar` — select (Sim/Não)
- `Comunicar proprietário` — select (Sim/Não)
- `Imóvel em destaque` — select (Sim/Não)
- `Imóvel em super destaque` — select (Sim/Não)
- `Link do vídeo no YouTube` — URL
- `Tour Virtual` — URL
- `Título para portais` * — texto, com botão **"gerar sugestão"** (→ usar IA, ver §5.6)
- `Usar título no meu site?` — radio (Sim/Não)
- `Anunciar no meu site` — select (Sim/Não)
- `Publicar valor no site` — select (Publicar venda e locação / Só venda / Só locação / Não publicar)
- `Anunciar nos portais` — checkboxes com opção **Todos**:
  321Achei · Attria · BuscaImovel · Casa Mineira · Chaves Na Mão · Classi · Ei Imóvel · EnterImóveis · GaiaWebService · Guia De Imoveis · Homer · Imofox · Imóveis Global · Imoveis SC · Imovel Web · IMOVOMAP · Martelo Web · Moving · OLX Premium · Permutando.com · Portais Imobiliários · Portal Loft · Properati · Trocalar · Tudo Classificados · UbiPlaces · Viva Real · ZAP
- `Descrição do Site` — textarea (diferenciais e detalhes; com botão **gerar com IA**, ver §5.6)

### 2.9 Seção: Comissões e condições
- `Tipo de Comissão` * — select (Captador, Vendedor, Compartilhada)
- `Corretor` * — select (ex.: Lucas Cardoso — Unidade Bela Suíça)
- `Captou qual pretensão?` * — radio (Venda/Locação, Somente venda, Somente locação)
- `Comissão (%)` — número
- `Incluído na comissão em` — data
- Botão **+ Adicionar** (permite múltiplos corretores/rateios)
- `Condição Comercial` — textarea

### 2.10 Seção: Arquivos
- Ação **Enviar Arquivos**
- Tabela "Arquivos do imóvel": colunas `Arquivos`, `Cadastro por`, `Cadastro` (data), `Permissão`
- Limite de armazenamento: **5 MB**
- Extensões permitidas: `.png .jpeg .txt .xls .xlsx .doc .docx .pdf .ppt .pptx .jpg .zip .msg .kmz`

### 2.11 Fluxo de aprovação (do PDF)
```
Corretor preenche formulário (dados + fotos + autorização)
        ↓
Analista valida (confere autorização para comercialização)
        ↓
Publicado (site próprio + portais pagos)
```
- O imóvel só vai para publicação após validação do analista **e** com `Autorizado para comercialização = Sim`.

---

## 3. Módulo 2 — Atendimentos / Pipeline (CRM + SDR)

### 3.1 Fontes de oportunidade
- **Base própria** — clientes já cadastrados
- **Novos leads** — entradas de portais, site, WhatsApp, campanhas
- Cada entrada vira uma **Oportunidade** no pipeline.

### 3.2 Ações disponíveis ao corretor
- Cadastro de cliente/lead
- Tarefas
- Agenda
- Histórico de interações

### 3.3 Estágios do Pipeline de Vendas

| # | Estágio | Definição |
|---|---|---|
| 1 | **Aguardando** | Lead entrou no sistema; corretor ainda não iniciou contato |
| 2 | **Em Atendimento** | Primeiro contato realizado; necessidade identificada |
| 3 | **Visita** | Visita ao imóvel agendada ou realizada |
| 4 | **Proposta** | Proposta enviada; negociação em andamento |
| 5 | **Negócio Fechado** | Contrato assinado; comissão gerada |
| — | **Arquivado** | Sem evolução; lead frio |

Transições:
- Evolução natural: 1 → 2 → 3 → 4 → 5
- Sem evolução em qualquer ponto → **Arquivado**
- **Negócio Fechado** registra a **comissão** automaticamente.

### 3.4 Automações do SDR por estágio (ImobIA)

| Estágio | Automação |
|---|---|
| Aguardando | SDR (ImobIA) faz o **1º contato** automaticamente |
| Em Atendimento | **Follow-up automático** |
| Visita | **Confirmação via WhatsApp** |
| Proposta | **Alerta de inatividade +48h** |
| Fechado | **Pesquisa de satisfação** |

---

## 4. Módulo 3 — Documentos

- **Pasta centralizada** gerenciada pela imobiliária.
- Corretor: **somente leitura** (consulta e download).
- A imobiliária (perfil Analista/Admin) edita o acervo.
- Organização por imóvel, por cliente e por tipo de documento (contrato, matrícula, RG/CPF, comprovantes etc.).

---

## 5. Camada ImobIA — Agente de IA / SDR

> Esta é a diferenciação central do produto. As funcionalidades abaixo são derivadas do estudo de soluções de mercado (ex.: Lais/Lastro) e adaptadas para o ImobIA. Itens marcados **[NOVO]** são sugestões de inovação, não presentes no fluxo original.

### 5.1 Atendimento 24h via WhatsApp
- Resposta **em tempo real**, 24/7, integrada à **API oficial do WhatsApp (Meta)**.
- Compreensão multimodal: **texto, áudio, imagens e links** enviados pelo lead.
- Tom de conversa **humanizado** e configurável por região (linguagem local).

### 5.2 Qualificação automática de leads
- Perguntas essenciais de qualificação (configuráveis pela imobiliária).
- **Classificação/score** por urgência e propensão a fechar.
- Repasse ao corretor **apenas dos leads qualificados**, com **resumo + histórico completo** da conversa.
- **[NOVO]** Identificar leads com **garantia locatícia já pré-aprovada** e sinalizá-los como prioritários.

### 5.3 Recomendação inteligente de imóveis
- A IA sugere imóveis da base com base em **localização, orçamento, tipo e operação (venda/locação)** de cada cliente.
- Usa os campos do Módulo 1 como fonte (dormitórios, vagas, bairro, faixa de valor etc.).

### 5.4 Reengajamento e remarketing
- Detecta leads que **pararam de responder** e **retoma a conversa** automaticamente.
- **Disparo em massa** (remarketing) pelo WhatsApp via API oficial do Meta para reativar contatos inativos.
- **[NOVO]** Disparo em massa para a **base de proprietários**, verificando se as informações do imóvel mudaram (mantém a "prateleira" atualizada) e identificando **novas oportunidades de captação** dentro das conversas.

### 5.5 Agendamento e monitoramento
- Recebe solicitações de **pré-agendamento de visita** respeitando o **horário de funcionamento** da imobiliária; envia link de agendamento via WhatsApp quando o lead confirma interesse.
- Painel único de pré-agendamentos com histórico.
- **Alertas de solicitação de atendimento**: garante que nenhum lead interessado fique sem resposta.
- **Monitoramento de SLA**: detecta se o lead foi atendido pelo time e **gera alerta** quando o cliente cobra resposta.
- **[NOVO]** Pós-fechamento: identifica leads satisfeitos e **solicita avaliação no Google** automaticamente (reputação da imobiliária).

### 5.6 Geração de conteúdo (apoio ao cadastro)
- **[NOVO]** Botão "gerar sugestão" do **Título para portais** (§2.8) usa IA para criar título otimizado a partir dos atributos do imóvel.
- **[NOVO]** Geração automática da **Descrição do Site** (diferenciais + detalhes) a partir dos campos preenchidos.
- **[NOVO]** Sugestão de **faixa de preço** com base em imóveis comparáveis da base e da região.

### 5.7 Personalização do agente
- Logo da imobiliária, perguntas de qualificação, linguagem regional, horário de atendimento, regras de roteamento por equipe/corretor.

---

## 6. Camada de Inteligência / BI

Dashboards para a gestão otimizar decisões (derivado da "Casa da Lais" e ampliado):

- **Preferências dos leads** — imóveis e bairros mais buscados → orienta a captação certeira.
- **Performance por canal** — desempenho de cada canal/portal de anúncio → otimiza investimento de marketing.
- **Funil de conversão** — taxa de avanço entre os estágios do pipeline (§3.3).
- **Tempo de primeira resposta** — do recebimento do lead ao 1º atendimento.
- **Sazonalidade e horários de pico** — padrões de demanda por período.
- **Dashboard 360º** — visão única: atendimentos em andamento, solicitações de visita e dados estratégicos.
- **Monitoramento em tempo real** — status dos atendimentos, histórico de conversas e resumo do que cada cliente busca.
- **[NOVO]** **Gargalos operacionais** — onde os leads mais "esfriam" (estágio com maior taxa de arquivamento).
- **[NOVO]** **BI de captação** — cruzar demanda (o que os leads procuram) com oferta (o que está na base) para apontar **lacunas de portfólio**.

---

## 7. Integrações

- **WhatsApp** — API oficial do Meta (atendimento + disparos em massa).
- **Portais de anúncio** — publicação automática nos portais listados em §2.8.
- **CRMs externos** (caso o ImobIA atue como camada de IA sobre CRMs de terceiros) — arquitetura de conectores; mercado tem padrões com 90+ integrações (Vista, Kenlo, Imobzi, Jetimob, CV CRM etc.).
- **Site próprio** da imobiliária — sincronização de vitrine.
- **[NOVO]** **Marketing** — RD Station / Meta Ads / Google (atribuição de canal e ROI).
- **[NOVO]** **Avaliações** — Google Business Profile (solicitação automática de reviews, §5.5).

---

## 8. Requisitos não-funcionais

- **Idioma:** PT-BR em toda a interface.
- **LGPD:** consentimento, base legal para disparos, direito de descadastro nas conversas de IA, retenção e anonimização de dados de leads.
- **Perfis/permissões:** RBAC (Corretor, Analista/Admin, Gestor), inclusive a restrição "somente leitura" do Módulo 3.
- **Auditoria:** log de quem cadastrou/editou imóvel, validou autorização e fechou negócio.
- **Multi-filial / multi-equipe:** suporte a unidades (ex.: Unidade Bela Suíça) e roteamento por equipe.
- **Limites:** armazenamento de arquivos por imóvel (5 MB) e validação de extensões (§2.10).
- **Responsividade:** uso pelo corretor em desktop e mobile.

---

## 9. Tela de Busca de Imóveis (referência de filtros)

Filtros disponíveis (da tela de busca):
- `Base de imóveis` (Imobiliária / Rede / Parceiros)
- `Referência` (até 10 refs., ex.: AP0022, CA0033)
- `Finalidade`, `Tipo`
- `Venda` (R$ De / Até), `Locação` (R$ De / Até)
- `Cidades`, `Bairros`, `Logradouro`, `Condomínio/Edifício`
- `Área` (m² De / Até)
- `Dormitórios` (1/2/3/4/5+), `Vagas` (1/2/3/4/5+), `Suítes` (1/2/3/4/5+)
- `Status`, `Corretor`
- Detalhes: `Cadastrado em` (Desde/Até), `Equipes`, `Exclusivo` (Indiferente/Sim/Não), `Tipo de comissão`
- Ação: **Buscar**

> Esta mesma estrutura de filtros deve alimentar a **recomendação de imóveis pela IA** (§5.3).

---

## 10. Roadmap sugerido (faseamento)

**Fase 1 — Núcleo CRM**
- Módulo 1 (cadastro completo com aprovação), Módulo 3 (documentos), busca de imóveis, RBAC.

**Fase 2 — Pipeline + SDR básico**
- Módulo 2 (pipeline com 5 estágios + arquivado), tarefas/agenda, automações de follow-up.

**Fase 3 — ImobIA (atendimento)**
- Atendimento 24h no WhatsApp, qualificação, recomendação de imóveis, agendamento de visitas, alertas de SLA.

**Fase 4 — Inteligência + Crescimento**
- Dashboards de BI, remarketing em massa, geração de conteúdo por IA, BI de captação, integração com avaliações Google.

---

## 11. Como usar este documento no Claude Code

1. Mantenha este `.md` na raiz do projeto e referencie-o nos prompts.
2. Peça uma implementação **por módulo/seção**, não tudo de uma vez (ex.: "implemente a Seção 2.4 — Características como um formulário React").
3. Para o pipeline, peça o **modelo de dados** primeiro (entidades: Imóvel, Proprietário, Lead/Oportunidade, Corretor, Comissão, Documento, Conversa), depois as telas.
4. Para a camada ImobIA, defina antes a **arquitetura de integração com o WhatsApp** e o **contrato de qualificação** (perguntas + score), pois várias automações dependem disso.
5. Trate os itens **[NOVO]** como backlog de inovação — implemente após o núcleo estar estável.

---

### Apêndice — Modelo de dados de alto nível (sugestão)

```
Imovel
  ├─ id, referencia, finalidade, tipo, status, pretensao[]
  ├─ proprietario_id, corretor_captador_id, filial_id
  ├─ localizacao { pais, estado, cidade, bairro, logradouro, numero, cep, lat, long }
  ├─ caracteristicas { iptu, seguros, padrao, exclusividade, ... }
  ├─ detalhes { areas, infraestrutura[], servicos[], lazer[], social, intima, armarios[], piso[] }
  ├─ valores { venda, locacao, avaliacao_venda, avaliacao_locacao }
  ├─ midia { fotos[], video_youtube, tour_virtual }
  ├─ publicacao { anunciar, portais[], titulo_portais, descricao_site }
  ├─ comissoes[] { tipo, corretor_id, pretensao, percentual, data }
  └─ arquivos[]

Lead / Oportunidade
  ├─ id, nome, contatos[], midia_origem, score, estagio_pipeline
  ├─ corretor_id, imovel_interesse_id[]
  ├─ conversa_id (histórico ImobIA), resumo
  └─ tarefas[], agendamentos[]

Conversa (ImobIA)
  ├─ canal (whatsapp), mensagens[] (texto/audio/imagem/link)
  ├─ qualificacao { respostas[], score, garantia_aprovada }
  └─ eventos[] (1o contato, follow-up, confirmacao_visita, alerta_inatividade, pesquisa_satisfacao)
```