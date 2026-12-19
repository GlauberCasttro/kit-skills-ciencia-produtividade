---
name: universal-diagram-engineering
description: >
  Gera qualquer diagrama, de qualquer assunto (técnico ou não), a partir de
  descrição, conversa, documentos ou código. Use SEMPRE que pedirem diagrama,
  fluxograma, fluxo, arquitetura, sequência, máquina de estados, ERD, C4, BPMN,
  pipeline, jornada, roadmap, threat model, análise de impacto ou "desenha como
  funciona X". Cinco estilos de apresentação à escolha do usuário: notação
  (Mermaid, PlantUML, DBML e outras), SVG livre, SVG swarm, D2 e diagrama vivo
  (animado: uma requisição percorre o sistema, cenário por cenário). Traz gerador
  próprio (scripts/gerar.mjs) e scanner de engenharia reversa (scripts/escanear.mjs).
  Sempre pergunta o estilo antes de gerar, a menos que o pedido já o nomeie.
  Substitui a diagramas-legais.
---

# Universal Diagram Engineering

Skill única para todo pedido de diagrama. O diagrama representa o que se sabe sobre o assunto, não uma ilustração plausível: um diagrama bonito e errado é pior que nenhum, porque será usado para decidir.

## Escopo

Qualquer diagrama, de qualquer assunto, técnico ou não, a partir de qualquer fonte:

- **Descrição ou conversa** - o usuário explica e você desenha. É o caso mais comum. A fonte é o que ele disse.
- **Documentos** - PRD, ADR, spec, texto colado, anexos.
- **Código e repositórios** - engenharia reversa, documentação de arquitetura.
- **Diagrama existente** - explicar, auditar, atualizar, comparar.

Nenhuma fonte é pré-requisito. Não exija repositório nem código para trabalhar.

Fora do escopo: gráficos de dados numéricos (barras, linhas, pizza) e widgets interativos.

## Ferramentas da skill

Esta skill é uma pasta. `SKILL_DIR` é o diretório onde este `SKILL.md` está. **Nunca escrever gerador, biblioteca ou script de diagrama dentro do projeto do usuário**: o que precisa de código já está aqui.

| Ferramenta | O que faz |
|---|---|
| `node $SKILL_DIR/scripts/gerar.mjs <modelo.diagram.json \| diagrama.svg> [--saida DIR] [--nome NN-slug] [--tema escuro\|claro] [--estatico] [--quadros] [--abrir] [--velocidade N]` | Lê o modelo (ou o modelo embutido num SVG que ela mesma gerou), calcula o layout (ELK), escreve o SVG com o modelo embutido no visual da skill, com a animação de requisição por cenário. Valida o modelo, verifica a geometria e, com `--quadros`, captura quadros no Chrome em pasta temporária para inspeção. Com `--abrir`, abre o resultado no visualizador (ver `abrir.mjs`). `--velocidade` (0.1 a 4, padrão 1) grava no SVG um ritmo mais lento ou mais rápido. |
| `node $SKILL_DIR/scripts/abrir.mjs [arquivo.svg\|arquivo.md\|pasta] [--listar] [--sem-abrir]` | Lista os diagramas que a skill gerou (`.svg` com modelo embutido e `.md` com a marca da skill) e abre o escolhido no navegador, num visualizador que cabe na tela: botões Tela, Largura, 100%, − e +, pinça ou Ctrl+rolagem para zoom, arrastar para mover; pausa (espaço) e velocidade da animação de 0,25× a 2× (`[` e `]`). Abre em 1×; `#v=0.5` no fim do endereço abre em outra velocidade. O visualizador fica em pasta temporária, nunca no projeto. |
| `node $SKILL_DIR/scripts/servir.mjs [raiz] [--porta N] [--sem-abrir]` | Galeria: sobe um servidor local (só 127.0.0.1, porta 4380 ou a próxima livre) com todos os diagramas que a skill gerou sob a raiz, e abre o navegador nela. Cada card abre o diagrama no mesmo visualizador do `abrir.mjs`, com "← Todos" para voltar. Relê a pasta a cada visita. Imprime uma linha JSON com a `url` e fica rodando. |
| `node $SKILL_DIR/scripts/escanear.mjs <raiz-do-repo> [--saida graph.json] [--esqueleto <tmp>/NN-slug.diagram.json] [--nivel N] [--max-nos 18] [--incluir-testes]` | Engenharia reversa: varre o repositório e devolve o grafo de componentes e ligações, com evidência `arquivo:linha`. Genérico: lê imports (C#, TypeScript/JavaScript, Python, Kotlin/Java, Go, Rust, PHP, Ruby, Dart, C/C++), dependências entre componentes nos manifestos (.NET, Gradle, Maven, npm, Cargo, pyproject, pubspec, go.mod, Composer) e a topologia do docker-compose. |
| `references/modelo.md` | Formato do `diagram.json`. Ler antes de escrever o primeiro modelo. |
| `exemplos/` | Dois modelos prontos com os SVGs gerados. |

Primeiro uso: se `$SKILL_DIR/node_modules` não existir, rodar `npm install` dentro de `$SKILL_DIR` (precisa de Node 18 ou mais novo). Se o Node não existir, avisar o usuário e parar; não improvisar outro gerador.

Os dois scripts imprimem um JSON no stdout. Ler `erros`, `avisos` e `violacoes` e corrigir o **modelo** até sair limpo; não editar o SVG à mão.

## Invocação sem assunto (modo guia)

Quando a skill for carregada sem pedido concreto (só o nome da skill, "quero diagramas", "o que você faz?", "por onde começo?"), não responder apenas "o que quer desenhar?". Antes de escrever, rodar `node $SKILL_DIR/scripts/abrir.mjs <raiz do projeto> --listar --json` para saber quantos diagramas a skill já gerou ali. Entregar um guia que caiba em uma tela, nesta ordem:

**O usuário nunca roda script.** Listar, abrir, gerar, subir a galeria: tudo é a skill que executa. Não entregar comando para o usuário copiar; perguntar o que ele quer e fazer.

1. **Sugestões para este contexto.** Havendo projeto, documentos ou conversa: 3 a 5 diagramas concretos que fazem sentido aqui, cada um com a pergunta que responde e o estilo recomendado (um dos cinco da Fase 5). Devem vir do que foi lido, não de uma lista genérica. Sem contexto, pular este item.
2. **Modos de operação**, uma linha cada:
   - `CREATE` - criar um diagrama a partir de uma descrição sua.
   - `REVERSE` - engenharia reversa: reconstruir diagramas a partir do código.
   - `DISCOVER` - inventário de tudo que este projeto comporta, sem desenhar ainda.
   - `DOCUMENT` - conjunto completo de diagramas de um sistema ou serviço.
   - `UPDATE` - atualizar um diagrama existente conforme o sistema mudou.
   - `COMPARE` - comparar duas versões ou arquiteturas.
   - `IMPACT` - o que quebra se X mudar ou sair.
   - `VALIDATE` - auditar um diagrama existente contra o código ou a fonte.
   - `EXPLAIN` - explicar um diagrama que já existe.
   - `VIEW` - visualizar: sobe a galeria local com todos os diagramas que a skill gerou aqui, com zoom e controle de velocidade.

   Mostrar os nomes: o usuário pode invocar o modo pelo nome ("modo discover", "faz um impact do Redis") ou em linguagem natural.
3. **Famílias de diagrama**, na tabela abaixo.
4. **Estilos de apresentação**: notação (Mermaid e outras), SVG livre, SVG swarm, D2 e vivo (animado), uma linha cada. O usuário escolhe; a skill pergunta quando ele não disse.
5. **Uma pergunta só para fechar**, oferecendo o modo DISCOVER como caminho para quem não sabe por onde começar e, quando a listagem achou diagramas, a opção **Visualizar** ("Visualizar os N diagramas já gerados aqui"). Na ferramenta de pergunta com opções, Visualizar entra como opção própria, somada às que já existiam. Escolhida, vira o modo VIEW, sem pergunta de estilo, porque nada é desenhado. Quando o usuário escolher um diagrama para criar, o passo seguinte é o gate de estilo da Fase 5, não o desenho.

| Família | Exemplos |
|---|---|
| Fluxos e lógica | fluxograma, decisão, atividade, sequência, fluxo de erro e retry |
| Arquitetura | C4, Clean, Hexagonal, microsserviços, eventos, CQRS, Saga |
| Processos | BPMN, swimlane, SIPOC, value stream, jornada, RACI |
| Estrutura de código | classes, pacotes, componentes, dependências |
| Dados | ERD, schema, lineage, ETL, pipeline, replicação |
| Infraestrutura | cloud, Kubernetes, CI/CD, rede, deployment, DR |
| Integração | APIs, mensageria, Kafka, RabbitMQ, webhooks, DLQ |
| Segurança | threat model, trust boundaries, OAuth/OIDC, RBAC |
| Comportamento | máquina de estados, ciclo de vida, concorrência |
| Testes e qualidade | pirâmide, rastreabilidade, matriz de risco |
| Requisitos e domínio | casos de uso, story map, event storming, context map |
| IA e agentes | multi-agente, RAG, memória, tool calling, guardrails |
| Planejamento | roadmap, Gantt, caminho crítico, migração, dívida técnica |

Detalhar os tipos de uma família só quando o usuário pedir por ela. Com pedido concreto, este guia não aparece: ir direto ao trabalho.

## Regras invioláveis

1. **Precisão antes da estética.** Nunca simplificar a ponto de falsear para caber numa imagem. Diagrama grande demais se decompõe em visões.
2. **Evidência antes de inferência.** Não inventar componente, etapa, dependência, relação ou comportamento. Classificar cada elemento:
   - `IDENTIFIED` - está na fonte (o usuário disse, o documento afirma, o código contém).
   - `INFERRED` - deduzido da fonte (dizer de quê).
   - `PROPOSED` - sugestão; nunca apresentar como existente.
   - `UNKNOWN` - lacuna; registrar em vez de preencher.

   Em diagrama feito de descrição, o que o usuário disse é `IDENTIFIED`; o que você acrescentou para o fluxo fechar é `INFERRED` e deve ser dito na entrega.
3. **Não afirmar que renderizou ou validou o que não foi renderizado ou validado.**
4. **Código vence documentação** quando ambos existem. Divergências são registradas, não resolvidas em silêncio.
5. **Não sobrescrever diagrama existente** sem preservar histórico ou instrução explícita do usuário.
6. **Não repetir perguntas** já respondidas. Perguntar só quando a lacuna muda o desenho; senão marcar `UNKNOWN` e seguir.

## Rigor proporcional

- **Pedido simples por descrição** ("diagrama do fluxo de deploy com aprovação manual"): entender, escolher o tipo, perguntar o estilo (gate da Fase 5), desenhar, verificar por renderização, entregar. Sem arquivo de modelo, sem estrutura de pastas, sem relatório longo.
- **Repositório, vários diagramas, engenharia reversa, comparação, impacto**: fluxo completo abaixo, com modelo semântico gravado.

## Fluxo de trabalho

### Fase 1 - Intenção

| Intenção | Significado |
|---|---|
| CREATE | criar diagrama a partir de descrição ou documento |
| REVERSE | reconstruir diagramas a partir de código |
| DISCOVER | inventariar quais diagramas um projeto comporta |
| DOCUMENT | conjunto de diagramas complementares de um sistema |
| UPDATE | atualizar diagrama existente |
| COMPARE | comparar duas arquiteturas ou versões |
| IMPACT | o que é afetado por uma mudança |
| ANALYZE / EXPLAIN / VALIDATE | ler, explicar ou auditar diagrama existente |
| VIEW | visualizar os diagramas já gerados, na galeria local |

Fixar **um** nível de abstração por diagrama: executivo, sistema, container, componente, implementação. Dois níveis pedem dois diagramas.

### Fase 2 - Contexto

**Descrição ou conversa:** extrair atores, etapas, decisões, estados, o que persiste, onde falha. Não inventar o que falta.

**Documentos:** ler o que foi fornecido; citar seção ou arquivo como origem.

**Repositório:** ler, em ordem de confiabilidade: (1) código - pontos de entrada, DI, módulos e referências, handlers, consumers/producers, entidades; (2) configuração e infra - docker-compose, Kubernetes, Terraform, CI/CD; (3) contratos - OpenAPI, AsyncAPI, protobuf, migrations; (4) testes; (5) ADRs e Markdown, confrontados com o código. Em repositório grande, amostrar por módulo e dizer o que não foi lido; nunca tratar o não lido como `IDENTIFIED`.

### Fase 3 - Tipo de diagrama

Escolher pelo problema. Se o nome que o usuário usou não servir ao problema, avisar e propor.

| Pergunta a responder | Diagrama |
|---|---|
| Como isso funciona, em atos? Qual a história? | Diagrama narrativo em zonas |
| Qual a lógica de decisão ou o passo a passo? | Flowchart / Activity |
| Em que ordem as partes conversam num cenário? | Sequence |
| Que estados algo assume e o que os muda? | State Machine |
| Como o processo flui entre papéis ou áreas? | BPMN / Swimlane |
| Qual a jornada de uma pessoa ou cliente? | Customer Journey / Service Blueprint |
| Quem usa o sistema e com o que ele fala? | C4 Context |
| Quais serviços, apps e bancos existem? | C4 Container |
| Como um serviço se organiza por dentro? | C4 Component |
| Como os dados se estruturam? | ERD / modelo lógico ou físico |
| De onde o dado vem e para onde vai? | DFD / Lineage / pipeline |
| O que depende do quê? | Dependency Graph |
| Onde roda e como é implantado? | Deployment / topologia / CI-CD |
| Quem publica e quem consome eventos? | Event Flow / mensageria |
| Onde estão fronteiras de confiança e ameaças? | Threat Model |
| Como tipos se relacionam no código? | UML Class / Package |
| Como contextos de domínio se relacionam? | Context Map / Event Storming |
| Como agentes, ferramentas e memória se orquestram? | Arquitetura multi-agente + execução |
| O que muda ao longo do tempo? | Roadmap / Gantt / evolução |
| Falha, retry, compensação? | Sequence com alt/opt, Saga, DLQ |

A tabela é ponto de partida, não limite. Quando uma visão não basta, propor um conjunto mínimo e justificar cada item; não gerar diagramas redundantes.

Conjunto padrão para DOCUMENT de um serviço: C4 Context, C4 Container, C4 Component do núcleo, Sequence dos 1 a 3 fluxos críticos, modelo de dados, Deployment. Acrescentar integração, segurança e mapa de ADRs só com evidência suficiente para preenchê-los.

### Fase 4 - Modelo semântico

Antes de desenhar, definir elementos e relações independentes da saída. Em pedido simples, isso é um rascunho mental. Nos estilos SVG livre e vivo, o modelo é o `diagram.json` que o gerador consome (formato em `references/modelo.md`): rascunho fora do projeto, que o gerador embute no próprio SVG. Nos estilos de notação, o modelo é rascunho de trabalho (o formato abaixo ajuda a pensar); só vira arquivo `<nome>.model.yaml` quando o usuário pedir rastreabilidade em arquivo (ver "Onde salvar"). Formato:

```yaml
diagram: {id: pedidos-container, type: c4-container, level: container, scope: "Serviço de Pedidos"}
elements:
  - id: api-pedidos            # estável, kebab-case, nunca renomear entre versões
    name: API de Pedidos
    kind: container            # actor | system | container | component | datastore | queue | external | state | step | gate | boundary ...
    description: Expõe REST para criação e consulta de pedidos
    evidence: IDENTIFIED
    source: src/Pedidos.Api/Program.cs   # ou "descrição do usuário", "PRD seção 3"
relations:
  - {from: api-pedidos, to: fila-pedidos, kind: publishes, label: PedidoCriado, evidence: IDENTIFIED, source: "src/Pedidos.Infra/Messaging/PedidoPublisher.cs:42"}
gaps:
  - "Consumidor de PedidoCriado não encontrado (UNKNOWN)"
assumptions:
  - "Redis só como cache: inferido da ausência de persistência configurada"
```

Toda relação tem direção e rótulo. Relação sem evidência não entra como `IDENTIFIED`.

### Fase 5 - Estilo de apresentação

O estilo é escolha do usuário, não da skill. São cinco:

| # | Estilo | O que é | Bom para |
|---|---|---|---|
| 1 | Notação | Mermaid por padrão; outras conforme a tabela de notações abaixo | versionar junto do código, renderizar no GitHub e em Markdown |
| 2 | SVG livre | SVG estático desenhado para o conteúdo, com legenda | apresentação, público misto, layout que a notação não dá |
| 3 | SVG swarm | SVG em zonas numeradas com paleta fixa (o visual da antiga diagramas-legais) | narrativa em atos; manter um acervo que já usa esse visual |
| 4 | D2 | arquitetura com containers aninhados e layout automático | time técnico; visão de arquitetura e infraestrutura |
| 5 | Vivo | SVG animado: uma requisição percorre o sistema, cenário por cenário | mostrar o que acontece e em que ordem, em qualquer tipo de diagrama |

**GATE DE ESTILO (obrigatório).** Depois de definido qual diagrama será feito e antes de gerar qualquer arquivo, perguntar ao usuário qual estilo ele quer e esperar a resposta. Nenhum SVG, Mermaid, D2 ou outro arquivo de diagrama é escrito antes dessa resposta.

A única dispensa: o usuário nomeou o estilo ou a notação **neste pedido** ("em Mermaid", "quero vivo", "no estilo swarm"). Nada mais dispensa a pergunta:

- Convenção do projeto, CLAUDE.md, pasta de diagramas existente ou diagramas antigos em um estilo **não decidem**. Entram só como recomendação ("o projeto já tem diagramas em swarm; recomendo manter").
- Estilo usado no diagrama anterior desta conversa **não decide**. Perguntar de novo, oferecendo "manter <estilo anterior>" como primeira opção.
- Nenhum estilo é padrão. Em especial, não assumir swarm.

Formato da pergunta: uma pergunta só, com os cinco estilos, uma linha cada, e a recomendação para este diagrama com o motivo em uma frase. Se a ferramenta de pergunta com opções aceitar menos de cinco, pôr a recomendada primeiro e citar as demais no texto da pergunta. Em DOCUMENT, perguntar uma vez para o conjunto, não por diagrama.

Sem usuário presente (execução agendada ou não assistida): usar a recomendação e declarar a escolha no topo da entrega.

Como recomendar:

- Gramática formal (ERD, classes, sequência densa, BPMN, Gantt, C4 em várias visões) -> 1.
- Arquitetura ou infraestrutura com muitos agrupamentos, para time técnico -> 4.
- Visão geral ou narrativa para público misto -> 2.
- Projeto que já tem acervo no visual swarm -> 3.
- Quando ordem e movimento são a mensagem (caminho de uma requisição, retry, pipeline, handoff entre agentes) -> 5.

Se o estilo pedido serve mal ao tipo (ex.: ERD de 20 tabelas em SVG livre fica frágil de manter), avisar em uma linha e fazer do jeito pedido.

Notações do estilo 1:

| Notação | Usar quando | Evitar quando |
|---|---|---|
| Mermaid (`.mmd`) | sequência, ERD, estados, classes, Gantt; renderiza em GitHub/Markdown | mais de ~25 nós |
| PlantUML (`.puml`) | UML detalhado, sequências complexas, deployment | sem Java ou servidor PlantUML |
| Structurizr DSL (`.dsl`) | C4 com várias visões de um modelo único | C4 único e simples |
| Graphviz DOT (`.dot`) | grafos de dependência grandes, ciclos, acoplamento | semântica UML |
| D2 (`.d2`) | arquitetura e infra com containers aninhados | precisa renderizar inline em Markdown |
| BPMN 2.0 (`.bpmn`) | processo que será aberto em modelador | fluxo simples: swimlane basta |
| DBML (`.dbml`) | schema relacional a ser mantido | ERD conceitual rápido |
| Draw.io / Excalidraw | o usuário vai editar à mão | precisa ser gerado e versionado |

**Visual das notações.** Todo estilo, menos o swarm, usa o acabamento do Floorplan (tokens na seção SVG livre). Nas notações, aplicar o tema pelo cabeçalho:

Mermaid (testado):

```
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#0f0f0f","primaryColor":"#191919","primaryTextColor":"#ececec","primaryBorderColor":"#2b2b2b","secondaryColor":"#232323","tertiaryColor":"#191919","lineColor":"#8b8b8b","textColor":"#b4b4b4","mainBkg":"#191919","nodeBorder":"#2b2b2b","clusterBkg":"#141414","clusterBorder":"#2b2b2b","edgeLabelBackground":"#0f0f0f","fontFamily":"Inter, ui-sans-serif, system-ui, sans-serif","fontSize":"14px"}}}%%
flowchart LR
  classDef ext fill:transparent,stroke:#3a3a3a,color:#b4b4b4
  linkStyle default stroke-width:1.3px
```

Nós com cantos arredondados (`A("nome")`). Ao renderizar com `mmdc`, passar `-b '#0f0f0f'`. No GitHub o fundo é o da página; os nós continuam escuros.

**Mermaid em `.md` (padrão da skill para notação).** O arquivo é um Markdown que renderiza no GitHub e que a galeria reconhece. Estrutura, nesta ordem:

1. Primeira linha, obrigatória: `<!-- universal-diagram-engineering -->` (invisível no GitHub; é o que a galeria usa para achar o diagrama).
2. `# Título` e uma frase dizendo a pergunta que o diagrama responde.
3. O bloco ` ```mermaid `.
4. Legenda curta em tabela Markdown (cor ou traço → significado), só com o que foi usado.
5. Uma linha `Fonte:` com as origens (`arquivo`, seção de documento, "descrição do usuário").

Visual do bloco, para não parecer o Mermaid padrão (testado no GitHub e no visualizador):

- `flowchart LR` também para máquina de estados e processo: dá cards, cores e espessura por ligação, que o `stateDiagram` não dá. Usar `stateDiagram` ou `sequenceDiagram` só quando a gramática for indispensável.
- Cabeçalho claro: `%%{init: {"theme":"base","flowchart":{"curve":"monotoneX","nodeSpacing":30,"rankSpacing":44,"padding":14,"htmlLabels":true},"themeVariables":{"fontFamily":"Inter, ui-sans-serif, system-ui, sans-serif","fontSize":"14px","background":"#f3f3f1","primaryColor":"#ffffff","primaryTextColor":"#161616","primaryBorderColor":"#d2d2ce","lineColor":"#8b8b86","textColor":"#3f3f3f","edgeLabelBackground":"#f3f3f1"}}}%%`.
- Card com nome em negrito e uma descrição curta, por string Markdown: ``ID("`**NOME**↵descrição de até 5 palavras`")``.
- Cor por significado com `classDef`, fundo em tom claro e borda na cor (sem fundo chapado): neutro `fill:#ffffff,stroke:#d2d2ce`; positivo `fill:#e9f6ef,stroke:#1a8a5b,color:#0f5136`; falha `fill:#fbeceb,stroke:#c94a4a,color:#7a2323`; espera ou descarte `fill:#fdf5e4,stroke:#946000,stroke-dasharray:5 4,color:#5c3d00`; todos com `rx:14,ry:14`. Início e fim como `(( ))` pequenos em `#595959`.
- Caminho feliz numa linha só, com `==>` e `linkStyle N stroke:#1a8a5b,stroke-width:2.2px`; falhas com `linkStyle` vermelho; voltas e retries com `-.->` em âmbar. Rótulos de ligação curtos (comando, condição).
- Sem `subgraph` quando há muitas ligações de volta: os grupos empurram o layout em escada e esticam as linhas. Agrupar só quando os grupos forem quase independentes.

Graphviz DOT (testado):

```
bgcolor="#0f0f0f"; rankdir=LR; splines=ortho; ranksep=1.3; nodesep=0.4;
node [shape=box, style="rounded,filled", fillcolor="#191919", color="#2b2b2b", penwidth=1, fontcolor="#ececec", fontname="Inter", fontsize=12, margin="0.25,0.18"];
edge [color="#6e6e6e", penwidth=1.3, arrowsize=0.6, fontcolor="#b4b4b4", fontname="Inter", fontsize=10];
```

D2 (não testado; validar no render):

```
vars: { d2-config: { layout-engine: elk } }
style: { fill: "#0f0f0f" }
classes: { card: { style: { fill: "#191919"; stroke: "#2b2b2b"; stroke-width: 1; font-color: "#ececec"; border-radius: 20 } } }
```

PlantUML (não testado; validar no render): `skinparam backgroundColor #0f0f0f`, `skinparam defaultFontName Inter`, `skinparam defaultFontColor #ececec`, `skinparam roundCorner 20`, `skinparam ArrowColor #6e6e6e`, `skinparam ArrowThickness 1.3`, e fundo `#191919` com borda `#2b2b2b` nos elementos.

Os cabeçalhos acima estão no tema escuro. O padrão da skill é o claro: a menos que o usuário peça escuro, trocar pelos tokens da coluna "Claro" (fundo `#f3f3f1`, superfície `#ffffff`, borda `#d2d2ce`, texto `#161616`, texto secundário `#3f3f3f`, linha `#595959`).

### Fase 6 - Geração (regras comuns a qualquer saída)

- IDs iguais aos do modelo semântico.
- Direção de leitura única e explícita. **Orientação horizontal por padrão** (esquerda para a direita), em todo estilo e notação (`flowchart LR`, `rankdir=LR`, `direction: right`). Vertical só quando o usuário pedir neste pedido; no modelo do gerador, `"direcao": "baixo"`. Diagrama largo não vira vertical: o visualizador do `abrir.mjs` ajusta à tela.
- Agrupar por domínio, responsabilidade ou ato da narrativa.
- Cor e forma com significado fixo e legenda. Cor nunca é o único portador de significado.
- Evidência visível: `INFERRED` e `PROPOSED` distinguíveis de `IDENTIFIED` (tracejado, rótulo "proposto", "?" para `UNKNOWN`) sempre que houver mistura.
- Cerca de 15 a 20 elementos por visão; acima disso, dividir por domínio ou descer um nível em diagrama separado.
- Rótulos curtos; detalhe vai para o texto que acompanha.

### Fase 7 - Validação

**Renderização.** SVG swarm, SVG livre e vivo: seguir a verificação da seção própria de cada um. Notações: descobrir o que existe antes de prometer imagem:

```bash
for t in mmdc plantuml dot d2 structurizr-cli java node; do command -v $t >/dev/null && echo "ok  $t" || echo "--  $t"; done
```

Mermaid em `.md`: renderizar pelo visualizador da skill, sem `mmdc` e sem gravar SVG no projeto: `node $SKILL_DIR/scripts/abrir.mjs NN-slug.md --sem-abrir --json` devolve o HTML do visualizador; capturar com Chrome headless (`--virtual-time-budget=8000`, porque o Mermaid desenha no navegador) e olhar o quadro. Se o Mermaid falhar, o quadro mostra "Não consegui desenhar o Mermaid" e a mensagem: corrigir e renderizar de novo. Outras notações: renderizar (`plantuml -tsvg f.puml`, `dot -Tsvg f.dot -o f.svg`, `d2 f.d2 f.svg`). Se faltar a ferramenta, tentar instalar (ex.: `npm i -g @mermaid-js/mermaid-cli`); se não der, entregar a fonte e declarar "não renderizado: sintaxe revisada manualmente". Fonte que falhou no renderer não se entrega: corrige e renderiza de novo.

**Semântica.** Todo elemento tem origem; toda relação tem evidência; sem órfãos injustificados; sem ciclos inesperados; em máquina de estados, todo estado é alcançável; em sequência, chamada síncrona tem retorno ou é marcada assíncrona; em ERD, cardinalidades vêm de FK ou mapeamento, não de palpite.

**Visual.** Abrir a imagem e olhar: sobreposição, texto cortado, cruzamentos confusos, hierarquia, densidade.

### Fase 8 - Entrega

1. O arquivo único no formato pedido (ver "Onde salvar"), aberto para o usuário com `scripts/abrir.mjs <arquivo>` ao final (vale para `.svg` e `.md`).
2. Nota proporcional ao trabalho. Pedido simples: uma ou duas linhas com o que o diagrama mostra e o que foi inferido ou ficou em aberto. Trabalho com repositório: tipo e nível, por que essa saída, o que ficou de fora de propósito, fontes, premissas, lacunas, divergências doc x código, o que foi e o que não foi verificado.

Idioma dos textos: português, ou o idioma do pedido.

## SVG padrão swarm (contrato visual)

**Só quando o usuário pedir o estilo swarm pelo nome.** Nada desta seção vale para os outros estilos: a paleta verde/vermelho/azul, as classes CSS, as zonas numeradas tracejadas, a caixa verde sólida de ator principal, as caixas-gate vermelhas e as caixas de memória azuis não aparecem em SVG livre nem em diagrama vivo. O valor está na consistência: todo diagrama do acervo parece irmão dos outros, e o leitor aprende a gramática uma vez (verde guia, vermelho bloqueia, azul lembra). Não inventar cores nem classes; outra estética é outro estilo da Fase 5.

### Estrutura

- Contar a história em 2 a 4 atos; cada ato é uma **zona numerada**. Padrões: preparação -> operação -> resultados; entrada -> processamento com gates -> saída -> o que fica registrado; visão geral -> detalhe do ciclo central.
- Identificar o **ator principal** (caixa verde, uma por diagrama, no máximo duas), os **pontos de bloqueio, falha ou aprovação** (gates vermelhos) e o que **persiste entre ciclos** (caixa azul). Não forçar papel que o conteúdo não tem.
- Título geral no topo, zonas em ordem narrativa, **legenda obrigatória** no rodapé com só o que foi usado.

### Canvas

`viewBox="0 0 980 H"`, largura sempre 980, H = última linha + ~60. Primeiro elemento: fundo branco. `role="img"` com `<title>` e `<desc>`. Copiar este cabeçalho verbatim (também em `assets/template.svg` quando a pasta da skill estiver disponível):

```svg
<svg viewBox="0 0 980 H" width="980" height="H" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t d" font-family="ui-sans-serif, system-ui, sans-serif">
<title id="t">TÍTULO</title>
<desc id="d">Resumo de 1 a 2 frases.</desc>
<style>
  .box{fill:#ffffff;stroke:#c9c9c2;stroke-width:1.4;}
  .zone{fill:none;stroke:#e0e0d8;stroke-width:1;stroke-dasharray:4 4;}
  .znum{fill:#2e7d4f;font-size:13px;font-weight:700;}
  .zttl{fill:#1d1d1b;font-size:15px;font-weight:700;}
  .lbl{fill:#1d1d1b;font-size:13px;font-weight:600;}
  .lblc{fill:#ffffff;font-size:13.5px;font-weight:700;}
  .sub{fill:#6b6b66;font-size:10.5px;}
  .subc{fill:#eafaf0;font-size:10px;}
  .gate{fill:#ffffff;stroke:#c0392b;stroke-width:2;}
  .orch{fill:#2e7d4f;stroke:#2e7d4f;}
  .mem{fill:#ffffff;stroke:#3a72c4;stroke-width:1.6;}
  .memt{fill:#3a72c4;font-size:11px;font-weight:700;}
  .e{stroke:#6b6b66;stroke-width:1.8;fill:none;}
  .eg{stroke:#2e7d4f;stroke-width:2.2;fill:none;}
  .eb{stroke:#c0392b;stroke-width:2;fill:none;stroke-dasharray:6 4;}
  .tag{fill:#6b6b66;font-size:10.5px;}
  .gtag{fill:#2e7d4f;font-size:10.5px;font-weight:700;}
  .rtag{fill:#c0392b;font-size:10.5px;font-weight:700;}
</style>
<defs>
  <marker id="a" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#6b6b66"/></marker>
  <marker id="ag" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#2e7d4f"/></marker>
  <marker id="ab" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#c0392b"/></marker>
</defs>
<rect x="0" y="0" width="980" height="H" fill="#ffffff"/>
<text x="490" y="30" text-anchor="middle" class="zttl" style="font-size:18px">Nome — subtítulo da história</text>
```

### Paleta (semântica fixa, nenhuma outra cor)

| Cor | Hex | Significa |
|---|---|---|
| Verde | `#2e7d4f` | ator principal, caminho feliz, destaque positivo |
| Vermelho | `#c0392b` | gate, enforcement, falha, reprova, retry |
| Azul | `#3a72c4` | memória, estado persistente |
| Cinza | `#6b6b66` / `#c9c9c2` / `#e0e0d8` | fluxo neutro, borda de caixa, borda de zona |
| Tinta | `#1d1d1b` | títulos e rótulos |

### Componentes

```svg
<!-- Zona -->
<rect class="zone" x="16" y="Y" width="948" height="H" rx="10"/>
<text x="30" y="Y+22" class="znum">N · Nome</text>
<text x="X" y="Y+22" class="zttl">título da zona em uma linha</text>

<!-- Caixa de passo: h=48, ou 50-58 com subtítulo -->
<rect class="box" x="X" y="Y" width="W" height="48" rx="8"/>
<text x="Xc" y="Y+20" text-anchor="middle" class="lbl" style="font-size:12px">Nome</text>
<text x="Xc" y="Y+36" text-anchor="middle" class="sub">subtítulo de até 5 palavras</text>

<!-- Legenda: linha + 3 a 5 itens (amostra de seta ou mini-caixa 16x14 + .tag) -->
<line x1="40" y1="Y" x2="940" y2="Y" stroke="#e2e2da" stroke-width="1"/>
```

- Variações de caixa: `gate` (subtítulo pode usar `fill="#c0392b"` e prefixo "GATE:"); `orch` com `lblc`/`subc`; `mem` com `memt` no título, h=92 a 112, 3 a 4 linhas `.sub`.
- Pílula de estado: `h=40 rx=20`; terminal feliz com borda verde 2, erro com borda vermelha.
- Setas sempre com `marker-end`: `.e` + `#a` sequência neutra; `.eg` + `#ag` caminho feliz ou delegação; `.eb` + `#ab` reprova, retry, exceção, sempre com rótulo `.rtag` dizendo condição e destino. Retas para vizinhos, Bézier para retornos.
- Entre zonas, um `gtag` centralizado pode narrar a transição.
- Elemento `INFERRED` ou `PROPOSED`: borda tracejada (`stroke-dasharray="3 3"`) e item correspondente na legenda.

### Grade e tipografia

- `n·W + (n-1)·gap <= 932`; conteúdo entre x=24 e x=956. Referências: 8 caixas W=106 gap=12; 5 caixas W=176 gap=12; 4 caixas W=210 gap=24; 3 caixas W=290 gap=31.
- Zona -> primeira caixa ~40px; entre fileiras 24 a 48px; entre zonas 6 a 14px.
- Fonte nunca abaixo de 9.5px. Texto não cabe -> encurtar o texto, não a fonte.
- Largura de texto ~ `0.52 × font-size × caracteres`; conferir contra a caixa com 8px de folga por lado.

### Verificação (obrigatória)

Checagem aritmética: texto mais longo cabe em cada caixa; caixas vizinhas não se tocam (`x+W+10 <= x` da próxima); rótulos de seta não cruzam caixas; curvas de retorno não passam sobre texto; última linha + 60 <= H; título, desc, fundo, título geral e legenda presentes.

Depois rasterizar em 2x e **olhar a imagem**. Com a pasta da skill disponível: `python3 scripts/render_check.py diagrama.svg`. Sem ela:

```bash
python3 -c "import cairosvg,sys; cairosvg.svg2png(url=sys.argv[1], write_to=sys.argv[1][:-4]+'.png', scale=2)" diagrama.svg
# alternativa: rsvg-convert -z 2 diagrama.svg -o diagrama.png
```

Sem `cairosvg`: `pip install cairosvg --break-system-packages`. Em diagrama alto, recortar por zona para inspecionar de perto. Procurar textos sobrepostos, texto vazando da caixa, setas atravessando rótulos, zona estourando o canvas. Achou problema -> corrige -> renderiza de novo. Se nenhum rasterizador estiver disponível, fazer só a checagem aritmética e declarar que a inspeção visual não foi possível.

## SVG livre

**Como gerar.** O mesmo `scripts/gerar.mjs`, com `--estatico` (ou um modelo sem `flows`). Só desenhar à mão quando o tipo não for um grafo de nós e ligações.

SVG estático com visual próprio, **visivelmente diferente do swarm**: sem zonas numeradas tracejadas, sem caixa verde sólida de ator, sem caixas-gate vermelhas, sem caixas de memória azuis, sem as classes CSS do swarm.

Visual base: o do Floorplan (github.com/haydenschmitty/floorplan, MIT, (c) 2026 Hayden Smith), de onde vêm os tokens abaixo. Traço fino, cards neutros, cor só como acento. O diagrama vivo usa este mesmo visual.

| Token | Escuro | Claro (padrão) |
|---|---|---|
| Fundo | `#0f0f0f` | `#f3f3f1` |
| Superfície do card | `#191919` | `#ffffff` |
| Borda fina | `rgba(255,255,255,.10)` | `rgba(0,0,0,.15)` |
| Texto | `#ececec` | `#161616` |
| Texto secundário | `#b4b4b4` | `#3f3f3f` |
| Texto terciário | `#8b8b8b` | `#595959` |
| Acento positivo | `#6fd7a8` | `#1a8a5b` |
| Acento de erro | `#f28b8b` | `#c94a4a` |
| Acento de atenção | `#f0c36b` | `#946000` |
| Acento neutro | `#b4b4b4` | `#595959` |

- **Tema**: claro por padrão, com fundo explícito; escuro quando o usuário pedir (`--tema escuro` ou `"tema": "escuro"` no modelo).
- **Fonte**: `"Inter", ui-sans-serif, system-ui, sans-serif`; identificadores técnicos em `"JetBrains Mono", ui-monospace, monospace`. Título 22px peso 700; nome do card 15px peso 600; descrição 13px peso 400; rótulos 12px peso 500.
- **Card**: 300 de largura, altura mínima 128, raio 20, fundo de superfície **sem borda** no tema escuro (só uma sombra baixa e difusa o separa do fundo); no claro, borda de 1px `rgba(0,0,0,.1)` e sombra leve. Padding 16 x 18. Dentro, de cima para baixo:
  1. Linha do título: ícone em quadradinho de 30px com raio 10, fundo na cor do tipo a 13% e traço do ícone de 2px na cor do tipo; ao lado, o nome em 15px peso 600 com `letter-spacing:-.015em`.
  2. Descrição: uma frase dizendo o que o componente é ou faz, 13px, entrelinha 19, texto secundário, no máximo 2 linhas (cerca de 38 caracteres por linha; cortar com reticências).
  3. Rodapé opcional: pílula de 11.5px em texto terciário, fundo `rgba(255,255,255,.05)`, raio 999 (ex.: `3 módulos`); à direita, pílula de estado em `#4ade80` sobre o mesmo verde a 13%, com ponto de 6px.

  Todo card tem nome e descrição: é a descrição que explica o serviço. Nunca fundo chapado colorido.
- **Card externo** (sistema de terceiros ou fora do escopo): fundo transparente, contorno interno de 1.5px `rgba(255,255,255,.10)`, sem sombra.
- **Card em destaque** (alterado ou ativo): contorno interno de 1.5px em `#4ade80` a 62%.
- **Arestas**: roteamento ortogonal (só segmentos horizontais e verticais) com cantos arredondados de raio 14. Traço de **1.3px** (até 3.3px em ligação de peso maior), `stroke-opacity:.5`, pontas e junções arredondadas. Em cada extremidade, uma **porta**: círculo de raio 3.4 preenchido com a cor do fundo e contorno de 1.5px na cor da aresta. Sem ponta de seta quando o diagrama flui da esquerda para a direita; ponta de seta pequena só em aresta de retorno ou em diagrama sem direção única (estados, ciclos). Configuração tracejada `5 5`.
- **Cor da aresta pelo tipo de ligação**: neutra `#6e6e6e`, HTTP `#7aa7ff`, chamada `#b49cff`, evento `#f19ac7`, fila `#f0c36b`, dados `#63d2b8`. No máximo 3 ou 4 tipos por diagrama, todos na legenda.
- **Cor por tipo de nó** (só no ícone): interface `#7cc4ff`, serviço `#b49cff`, worker `#f0c36b`, biblioteca `#6fd7a8`, dados `#63d2b8`, teste `#f19ac7`, script `#f5a66b`, infraestrutura `#f28b8b`, externo `#e3a6f0`, outros `#8b8b8b`.
- **Fundo**: grade de pontos `#1f1f1f` de 1px a cada 24px (`<pattern>` de 24 x 24 com um círculo de raio 1).
- **Layout** em camadas da esquerda para a direita: 130 entre camadas, 32 entre cards da mesma camada, 8 entre arestas paralelas. A aresta sai pela borda direita e entra pela borda esquerda, em portas distribuídas na altura do card. Nenhuma aresta atravessa um card.
- **Agrupamento**: retângulo com preenchimento quase transparente e borda fina; rótulo em texto terciário. Sem numeração de zona.
- **Licença**: incluir no SVG o comentário `<!-- visual derivado do floorplan (MIT) (c) 2026 Hayden Smith -->`.

- `viewBox` proporcional ao conteúdo, fundo explícito, `<title>` e `<desc>`.
- No máximo 4 cores com significado, mais neutros. Cada cor significa uma coisa só, dita na legenda. Diferenciar também por forma, traço ou rótulo.
- Caixas alinhadas em grade, espaçamento constante, uma direção de leitura.
- Fonte nunca abaixo de 10px; texto não cabe -> encurtar o texto.
- Legenda sempre que houver mais de um estilo de caixa ou de seta.
- Verificação: a mesma do swarm (checagem aritmética, rasterizar em 2x, olhar a imagem).

## Diagrama vivo

**Como gerar.** Escrever o modelo num rascunho fora do projeto (`<tmp>/NN-slug.diagram.json`, formato em `references/modelo.md`), com `flows` descrevendo cada cenário, e rodar `scripts/gerar.mjs` com `--quadros`. Olhar os quadros capturados. O que o script entrega já segue todas as regras abaixo; elas ficam aqui para explicar o resultado e para os tipos que o gerador ainda não cobre.

O gerador cobre todo diagrama que é um grafo de nós e ligações: fluxo, arquitetura, componentes, dependências, pipeline, integração, estados, agentes. Não cobre os que têm gramática própria (sequência com linhas de vida, ERD, classes, BPMN, Gantt): para esses, dizer ao usuário que o vivo ainda não existe e oferecer a notação.

Diagrama animado em que o movimento carrega informação: direção, ordem e o que está ativo. Vale para qualquer tipo: fluxo, sequência, componentes, estados, pipeline, dados.

1. **Estático primeiro.** Desenhar o diagrama completo e correto sem animação (base e paleta do SVG livre; base swarm somente se o usuário pedir, com essas palavras, o vivo no visual swarm). A animação é uma camada por cima: parado, o diagrama continua legível e completo.
2. **Uma requisição viajando.** O vivo mostra uma entrada (requisição, evento, comando) percorrendo o sistema como percorre de verdade. Um ponto luminoso nasce no ponto de entrada e viaja aresta por aresta, na ordem causal: só começa a aresta seguinte quando chega ao nó. Ao chegar, o card pulsa (contorno acende e apaga em cerca de 0.6 s). A aresta sendo percorrida ganha o flow correndo e **continua acesa** até o fim do cenário, deixando o rastro do caminho feito. Nunca todas as arestas animadas ao mesmo tempo, e nunca um card acendendo sem que um ponto chegue até ele. Nada esmaece: o resto do diagrama fica visível e parado.
3. **Cenários em sequência.** Cada cenário é um caminho completo da entrada até um fim. Declarar no modelo semântico uma lista `flows:`, cada item com nome e a sequência de ids de arestas: primeiro o caminho feliz, depois cada alternativa (falha, retry, outro ramo de decisão). Os cenários tocam um após o outro, com pausa de cerca de 0.9 s, em loop, e um rótulo discreto diz qual está tocando. Decisão: um ramo por cenário. Paralelismo real (fork): o ponto se divide e os ramos andam juntos. Toda aresta e todo nó participam de pelo menos um cenário; o que sobra fora é sinal de modelo incompleto. Os passos também são numerados no desenho, para quem vê parado.
4. **Ritmo.** Ponto em velocidade constante, 220 px/s na velocidade 1 (duração proporcional ao comprimento da aresta), com pausa de 0.25 s em cada nó. O usuário achou rápido: ofereça `--velocidade 0.5` ou o controle do visualizador. Tracejado do flow: 1.1 s por ciclo.
5. **Formato.** Um `.svg` autônomo com animação CSS e SMIL, sem JavaScript: abre no navegador e funciona embutido como imagem em Markdown. HTML com controles (pausar, passo a passo) só quando o usuário pedir.
6. **Movimento reduzido.** Respeitar `prefers-reduced-motion`: parar as animações e esconder os marcadores.

Técnicas:

```svg
<style>
  .trace{fill:none;stroke:#6e6e6e;stroke-width:1.3;stroke-opacity:.5;stroke-linecap:round;stroke-linejoin:round;}
  .flow{fill:none;stroke:#6fd7a8;stroke-width:2;stroke-dasharray:2 10;stroke-linecap:round;animation:dash 1.1s linear infinite;}   /* seta com fluxo correndo */
  @keyframes dash{to{stroke-dashoffset:-24;}}
  .token{fill:#fff;filter:drop-shadow(0 0 6px rgba(255,255,255,.8));}                        /* ponto que percorre a aresta */
  @media (prefers-reduced-motion:reduce){*{animation:none!important;}.token{display:none;}}
</style>
<path id="p1" class="trace" d="M120,80 L300,80"/>   <!-- traço fino fixo -->
<path class="flow" opacity="0" d="M120,80 L300,80"><set attributeName="opacity" to=".95" begin="m1.begin" end="mN.end"/></path>            <!-- pontos correndo por cima -->
<!-- encadeamento: m1 parte em 0.4s e de novo quando o último trecho do último cenário (mN) termina;
     o trecho seguinte usa id="m2" begin="m1.end+0.25s"; o flow da aresta fica aceso até o fim do cenário -->
<rect x="300" y="44" width="300" height="128" rx="20" fill="none" stroke="#b49cff" stroke-width="1.5" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="0.6s" begin="m1.end"/></rect>   <!-- pulso de chegada no card de destino -->
<circle class="token" r="3.4" opacity="0"><set attributeName="opacity" to="1" begin="m1.begin" end="m1.end"/>
  <animateMotion id="m1" dur="0.8s" begin="0.4s;mN.end+0.9s" calcMode="linear"><mpath href="#p1"/></animateMotion>
</circle>
```

Verificação:

- Layout: rasterizar o estado estático (rasterizadores não executam animação) e inspecionar como no SVG livre.
- Animação: cada cenário forma uma cadeia contínua (o `begin` de cada trecho é o `end` do anterior); o primeiro trecho reinicia quando o último termina; todo `mpath` aponta para um `id` existente e o path vai de origem para destino; toda aresta e todo nó do modelo aparecem em pelo menos um cenário. Nos quadros capturados, pegar pelo menos um instante de cada cenário.
- Havendo Chrome ou Chromium, capturar 3 quadros em instantes diferentes do ciclo e olhar cada um: `google-chrome --headless=new --no-sandbox --window-size=L,A --virtual-time-budget=MS --screenshot=quadro-MS.png file:///caminho/diagrama.svg`. Sem navegador, declarar "animação não verificada visualmente".

## Modos específicos

**DISCOVER.** Não gerar diagramas ainda. Entregar inventário do que foi encontrado, lista priorizada de diagramas com a pergunta que cada um responde, e lacunas. Aguardar escolha.

**REVERSE.** Começar sempre por `scripts/escanear.mjs <raiz> --saida <tmp>/graph.json --esqueleto <tmp>/NN-slug.diagram.json`. O grafo diz o que liga com o quê e onde está a evidência; ele não sabe o que cada componente faz nem enxerga HTTP entre serviços, filas ou injeção de dependência. Depois: ler o código dos componentes do esqueleto, preencher `descricao`, ajustar `tipo` de nós e ligações, acrescentar as ligações de runtime que o scanner não vê (marcadas com `evidencia` e `fonte`), declarar os `flows` e rodar o gerador. Usar a seção `compose` do grafo (serviços e `depends_on`) como pista da topologia de execução. Apontar os `ciclos` que o scanner listar. Fase 2 de repositório completa. Dependências saem das referências reais (csproj, imports, pyproject, DI), não dos nomes das pastas. Arquitetura declarada (Clean, Hexagonal) é hipótese: apontar onde o código a viola.

**DOCUMENT.** Começar por um DISCOVER resumido e propor o conjunto antes de desenhar (padrão: C4 Context, C4 Container, C4 Component do núcleo, Sequence dos fluxos críticos, dados, Deployment; integração, segurança e mapa de ADRs só com evidência). Um modelo semântico compartilhado: o mesmo elemento tem o mesmo ID e o mesmo nome em todos os diagramas. Entregar com índice que diz a pergunta que cada diagrama responde e a ordem de leitura.

**COMPARE.** Dois modelos, diff por ID. Estilo distinto para adicionado, removido e alterado, com legenda. Impactos e riscos listados fora do desenho.

**IMPACT.** Partir do elemento alterado e percorrer dependências no sentido inverso. Afetados diretos e transitivos em estilos diferentes. Dizer onde a análise para por falta de visibilidade (ex.: consumidores em outros repositórios).

**UPDATE.** Ler o diagrama e o modelo existentes, fazer diff contra o estado atual, preservar IDs e layout, registrar a mudança. Elemento antigo sem evidência atual: perguntar antes de remover.

**VALIDATE.** Auditar um diagrama existente sem redesenhá-lo. Reconstruir o modelo a partir do diagrama, redescobrir o estado real na fonte e reportar: elementos no diagrama sem evidência na fonte; elementos na fonte ausentes do diagrama; relações com direção ou tipo errado; níveis de abstração misturados; erros de sintaxe ou de renderização; problemas visuais. Cada achado com a evidência e a severidade (falseia o sistema / incompleto / cosmético). Só corrigir se o usuário pedir: aí vira UPDATE.

**VIEW.** Subir a galeria: `node $SKILL_DIR/scripts/servir.mjs <raiz do projeto>` em segundo plano (no Claude Code, `run_in_background: true`), porque o servidor fica rodando. Ele procura todos os diagramas gerados pela skill sob a raiz, abre o navegador na galeria e imprime uma linha JSON com a `url`; ler essa linha e entregar a URL ao usuário. Não esperar o processo terminar. No Claude Code, rodar fora do sandbox (`dangerouslyDisableSandbox: true`): dentro dele o navegador não abre e nada aparece. Nenhum diagrama: a galeria diz isso; oferecer CREATE. Sem interface gráfica (servidor, sessão remota), usar `--sem-abrir` e entregar a URL. Para um diagrama só (por exemplo logo depois de gerar), `scripts/abrir.mjs <arquivo.svg>` abre direto no visualizador, sem servidor. Ao final da conversa, ou quando o usuário pedir, encerrar o servidor.

**EXPLAIN.** Ler o diagrama e narrar na ordem de leitura: o que ele responde, os elementos principais, o caminho feliz, os desvios. Apontar o que o diagrama não mostra. Não acrescentar fatos que não estão nele sem marcar como externos.

## Onde salvar

**Um diagrama, um arquivo, no formato pedido.** No projeto fica só o arquivo do diagrama; nada ao lado dele:

| Pedido | Arquivo único | Onde fica a fonte para editar e atualizar |
|---|---|---|
| "MD", Mermaid, ou estilo notação sem formato dito | `NN-slug.md` | o próprio bloco ` ```mermaid ` |
| "SVG", SVG livre | `NN-slug.svg` estático, do `gerar.mjs --estatico` (mesmo visual do vivo, parado) | modelo embutido no `<metadata id="ude-modelo">` |
| vivo | `NN-slug.svg` animado, do `gerar.mjs` | modelo embutido no `<metadata id="ude-modelo">` |
| swarm | `NN-slug.svg` à mão no contrato swarm | o próprio SVG |
| outra notação pedida pelo nome (PlantUML, D2, DOT, DBML...) | só a fonte nessa notação (`.puml`, `.d2`...) | o próprio arquivo |

- **Não gravar** `.mmd` separado, SVG renderizado do Mermaid, `.model.yaml`, `.diagram.json` ao lado, `README.md` ou `CHANGELOG.md` de índice, a menos que o usuário peça esse arquivo. Pedido "SVG" nunca sai do Mermaid: sai do gerador da skill.
- O `.diagram.json` que o gerador consome é rascunho: escrever no scratchpad ou em pasta temporária, gerar com `--saida <pasta do projeto> --nome NN-slug`, e não deixá-lo no projeto. Para atualizar depois, o gerador aceita o próprio SVG como entrada (`gerar.mjs docs/diagramas/NN-slug.svg`), lendo o modelo embutido; para editar o modelo, extrair o `<metadata>` para um rascunho.
- Evidência, premissas e lacunas vão para o modelo embutido (campos `evidencia` e `fonte`) e para a nota da entrega, não para arquivo à parte. No `.md`, uma linha "Fonte:" no rodapé.
- Nenhum script de geração é gravado no projeto; o `graph.json` do scanner e os quadros de inspeção ficam em pasta temporária.

Seguir a pasta que o usuário indicar ou a que o projeto já usa (por exemplo `docs/diagramas/`), continuando a numeração `NN-slug`. Sem repositório, entregar o arquivo direto na conversa. Subdividir por tema só quando passar de uns dez diagramas.

## Critérios de aceite

- O diagrama responde a uma pergunta nomeável em uma frase.
- Um único nível de abstração.
- Nada foi inventado: o que não veio da fonte está marcado como inferido ou proposto, ou foi dito na entrega.
- Toda relação tem direção; transição não óbvia tem rótulo.
- Foi renderizado e inspecionado, ou a ausência disso está declarada.
- O estilo foi nomeado pelo usuário no pedido ou respondido por ele no gate de estilo; nunca presumido nem herdado do projeto.
- No swarm: paleta e classes intactas, legenda presente.
- Fora do swarm: nenhum elemento do visual swarm (paleta, classes, zonas numeradas, caixa verde de ator, gates vermelhos, memória azul).
- No vivo: um ponto percorre cada cenário da entrada ao fim, em ordem causal, um cenário por vez; legível parado.
