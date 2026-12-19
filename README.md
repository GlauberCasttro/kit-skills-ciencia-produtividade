# Kit de Skills — Ciência, Epidemiologia e Produtividade Geral

Pacote curado com **112 skills** selecionadas para pesquisa científica, epidemiologia, bioestatística e produtividade universal no dia a dia.

## Como baixar e instalar

**Opção 1 — Baixar o `.zip` direto (mais fácil):**
1. Clique em [`kit-skills-irmao.zip`](./kit-skills-irmao.zip) aqui no GitHub e clique em **Download raw file**.
2. Descompacte o arquivo e copie as pastas de dentro de `skills/` para a pasta da sua ferramenta:
   - **Claude Code:** `cp -r kit-skills-irmao/skills/* ~/.claude/skills/`
   - **Antigravity / Gemini:** `cp -r kit-skills-irmao/skills/* ~/.gemini/config/skills/`

**Opção 2 — Via Git:**
```bash
git clone https://github.com/GlauberCasttro/kit-skills-ciencia-produtividade.git
cd kit-skills-ciencia-produtividade
cp -r skills/* ~/.claude/skills/        # se usar Claude Code
cp -r skills/* ~/.gemini/config/skills/ # se usar Antigravity / Gemini
```

> **Dica de ouro:** comece digitando **`/menu`** (ou simplesmente `menu`) para navegar por todas as categorias de forma interativa! Use também `find-skills` (para descobrir novas skills), `skill-router` (quando não souber qual skill usar) e `anti-sycophancy` (para respostas mais críticas e rigorosas).

---

## 1. Ciência, Epidemiologia e Pesquisa Bibliográfica

- **`pubmed-database`** — Busca avançada no PubMed (queries booleanas/MeSH, API E-utilities, extração em lote).
- **`scientific-db-pubmed-database`** — Fluxo complementar de buscas no PubMed/NCBI e PMIDs (Claude Code).
- **`scientific-thinking-literature-review`** — Revisão sistemática de literatura científica e biomédica (busca, triagem e síntese).
- **`scientific-thinking-scholar-evaluation`** — Avaliação estruturada de papers, métodos, qualidade de evidência e citações.
- **`papers-skill`** — Busca no Semantic Scholar (200M+ artigos), citações e download/leitura de PDFs do arXiv.
- **`ii-commons`** — Busca determinística em PubMed/PMC, arXiv e bases de políticas públicas.
- **`scientific-writing`** — Redação científica completa com rigor metodológico e formatação acadêmica.
- **`citation-management`** — Gestão sistemática de citações e referências ao longo de toda a pesquisa.
- **`verify-citations`** — Verifica referências e citações contra fontes reais (evita alucinações).
- **`fact-check-x-complete`** — Checagem de fatos e citações contra fontes primárias públicas.
- **`falsify`** — Protocolo de pensamento científico (hipótese -> tentativa de refutação -> evidência).
- **`latex-paper-conversion`** — Converte artigos em LaTeX entre templates de revistas (Springer, MDPI, IEEE, Nature etc.).
- **`healthcare-phi-compliance`** — Boas práticas de privacidade e proteção de dados sensíveis de saúde (PHI/PII).
- **`hipaa-compliance`** — Checklist e diretrizes de conformidade HIPAA para dados de saúde.
- **`biopython`** — Computação biológica em Python, sequências e acesso ao NCBI/PubMed (Bio.Entrez).
- **`scientific-pkg-gget`** — Consultas genômicas rápidas (sequências, BLAST, enriquecimento) via gget.
- **`scanpy`** — Análise de dados single-cell RNA-seq em Python.
- **`uniprot-database`** — Consultas diretas à API do UniProt (proteínas e FASTA).

## 2. Bioestatística, Dados e Visualização

- **`statsmodels`** — Modelagem estatística, regressões, inferência, séries temporais e diagnósticos em Python.
- **`seaborn`** — Gráficos estatísticos de qualidade para publicação científica.
- **`matplotlib`** — Biblioteca base para figuras científicas estáticas e customizadas em Python.
- **`plotly`** — Gráficos interativos e dashboards exploratórios.
- **`polars`** — Manipulação ultrarrápida de grandes bases/microdados (ideal para coortes grandes e DATASUS/SINAN).
- **`networkx`** — Análise de grafos e redes (muito útil para redes de contato e transmissão em epidemiologia).
- **`scikit-learn`** — Machine learning, regressão, classificação e validação de modelos em Python.
- **`sympy`** — Matemática simbólica exata (útil para modelos matemáticos/compartimentais).
- **`doc2math`** — Converte textos técnicos em especificações matemáticas formais.
- **`data-storytelling`** — Transforma dados complexos em narrativas claras para artigos, relatórios e palestras.
- **`manim-video`** — Cria animações matemáticas e científicas explicativas (estilo 3Blue1Brown).

## 3. Descoberta e Gestão de Skills

- **`menu`** — Menu interativo em português com todas as 9 categorias e exemplos práticos de uso (digite `/menu` a qualquer momento).
- **`skill-creator-antigravity`** — Versão oficial do `skill-creator` da Anthropic adaptada 100% para o Antigravity (cria, valida, testa com evals e otimiza novas skills).
- **`find-skills`** — Procura e ajuda a instalar novas skills sempre que precisar fazer algo novo.
- **`skill-scout`** — Busca skills prontas (locais, marketplace, GitHub e web) antes de criar do zero.
- **`skill-router`** — Entrevista o usuário quando ele não sabe qual skill usar e recomenda a melhor.
- **`skill-audit`** — Scanner de segurança para auditar skills antes de instalar.
- **`manage-skills`** — Lista, organiza, ativa, copia e gerencia skills entre diferentes ferramentas de IA.

## 4. Pesquisa Web, Leitura Profunda e Estudo

- **`deep-research`** — Pesquisa autônoma multi-etapas com síntese estruturada em relatório.
- **`gemini-deep-research`** — Integração com o Gemini Deep Research Agent para relatórios com fontes.
- **`research-prompt`** — Transforma dúvidas vagas em prompts precisos de pesquisa profunda.
- **`efficient-web-research`** — Fluxo estruturado e eficiente para pesquisa na web.
- **`multi-source-search`** — Validação cruzada de pesquisas web com registro de evidências e fontes.
- **`search-specialist`** — Técnicas avançadas de busca e pesquisa na web.
- **`last30days`** — Levanta o que saiu nos últimos 30 dias sobre qualquer assunto (Web, Reddit, X).
- **`dsh-deepread`** — Leitura profunda de artigos, livros e PDFs com mapas mentais e método Feynman.
- **`bulletmind`** — Organiza qualquer texto ou anotação em tópicos hierárquicos limpos.
- **`learn`** — Tutor adaptativo com plano de estudos, prática e revisão ativa.
- **`explain-like-socrates`** — Explica conceitos difíceis usando o método socrático.
- **`examprep-ai`** — Cria roteiro priorizado de estudos a partir de editais, provas antigas ou notas.
- **`speed`** — Leitor rápido (RSVP) para consumir textos longos.
- **`defuddle`** — Extrai texto limpo em Markdown de páginas web sem poluição visual.

## 5. Escrita, Revisão, Prompts e Comunicação

- **`prompt-optimizer`** — Transforma pedidos simples em prompts claros e de alta qualidade.
- **`llm-prompt-optimizer`** — Otimizador de prompts aplicável a qualquer LLM para reduzir alucinações.
- **`prompt-library`** — Biblioteca pronta de prompts testados para diversos cenários.
- **`anti-sycophancy`** — Elimina respostas bajuladoras da IA e força análise crítica e honesta.
- **`clarity-gate`** — Garante clareza e elimina ambiguidades antes de executar tarefas importantes.
- **`doc-coauthoring`** — Coautoria guiada de documentos longos com edição ativa.
- **`interview-style-doc-building`** — Constrói documentos estruturados fazendo uma pergunta por vez.
- **`professional-proofreader`** — Revisão gramatical e de fluidez preservando o estilo do autor.
- **`beautiful-prose`** — Escrita em inglês clara, elegante e sem vícios de texto gerado por IA.
- **`avoid-ai-writing`** — Identifica e remove padrões típicos de texto escrito por IA.
- **`unslop`** — Pós-processamento para deixar textos mais naturais antes de publicar.
- **`detect-ai-text`** — Avalia sinais linguísticos de texto gerado por IA.
- **`article-writing`** — Escrita de artigos, guias e textos longos mantendo voz autoral.
- **`brand-voice`** — Aprende o estilo de escrita da pessoa a partir de textos reais dela.
- **`internal-comms`** — Redação de comunicados, status reports e FAQs.
- **`linkedin-post-writer`** — Criação de posts para LinkedIn (útil para divulgação científica).

## 6. Documentos, PDFs, Slides e Diagramas

- **`pdf-official`** — Leitura, extração, junção e manipulação completa de arquivos PDF.
- **`pdf-conversion-router`** — Escolhe a melhor estratégia para converter PDFs em Markdown, DOCX, JSON etc.
- **`extract-document-data`** — Extrai campos estruturados de documentos citando a página exata (sem inventar).
- **`docx-official`** — Criação, edição e análise de arquivos Word (.docx).
- **`xlsx-official`** — Criação, edição e análise de planilhas Excel (.xlsx).
- **`pptx-official`** — Criação, edição e análise de apresentações PowerPoint (.pptx).
- **`pptx-deck-creation`** — Criação de decks profissionais em PowerPoint com narrativa e layout.
- **`office-productivity`** — Fluxo integrado de documentos, planilhas e apresentações.
- **`visa-doc-translate`** — Traduz documentos/imagens e gera PDF bilíngue (original + tradução).
- **`diagram-generator`** — Cria fluxogramas e diagramas a partir de texto ou anotações.
- **`universal-diagram-engineering`** — Engenharia avançada de diagramas técnicos e científicos.
- **`mermaid-expert`** — Criação de diagramas Mermaid (fluxogramas, sequências, processos).
- **`diagram-animation`** — Anima fluxogramas passo a passo para apresentações.
- **`json-canvas`** — Mapas mentais e quadros visuais (.canvas, compatível com Obsidian).

## 7. YouTube, Áudio e Vídeos

- **`youtube-notetaker`** — Transforma palestras/aulas do YouTube em notas de estudo com slides e transcrição.
- **`youtube-summarizer`** — Extrai transcrições e gera resumos estruturados de vídeos do YouTube.
- **`ingest-youtube`** — Salva transcrições limpas do YouTube em Markdown pesquisável.
- **`new-youtube-search`** — Encontra os melhores vídeos no YouTube sobre um tema e idioma.
- **`audio-transcriber`** — Transcreve gravações de áudio (aulas, reuniões, entrevistas) para Markdown resumido.

## 8. Conhecimento Pessoal, Decisão, Carreira e Organização

- **`notebooklm`** — Consulta fontes no Google NotebookLM com respostas estritamente baseadas nos documentos.
- **`compile-knowledge`** — Compila achados em uma base de conhecimento Markdown interligada.
- **`wiki-builder`** — Cria wikis locais de pesquisa com rastreabilidade de fontes.
- **`knowledge-ops`** — Gestão, ingestão e busca em base de conhecimento.
- **`obsidian-markdown`** — Cria e edita notas no formato Obsidian (wikilinks, callouts, propriedades).
- **`obsidian-bases`** — Cria tabelas/views dinâmicas (.base) no Obsidian.
- **`obsidian-cli`** — Gerencia vaults do Obsidian via CLI.
- **`apple-notes-search`** — Busca semântica e conexões nas notas do Apple Notes.
- **`decision-navigator`** — Destrava decisões complexas com perguntas direcionadas até próximos passos concretos.
- **`council`** — Conselho com 4 perspectivas diferentes para decisões ambíguas e trade-offs.
- **`brainstorming`** — Transforma ideias vagas em planos estruturados.
- **`idea-refine`** — Refina ideias brutas em propostas claras e acionáveis.
- **`grilling`** — Sabatina um plano ou projeto para encontrar furos antes de executar.
- **`satori`** — Parceiro estruturado de reflexão combinando psicologia e filosofia.
- **`planning-with-files`** — Usa arquivos Markdown persistentes como memória de trabalho para projetos longos.
- **`file-organizer`** — Organiza pastas bagunçadas e identifica arquivos antigos/duplicados.
- **`cv-generator`** — Criação de currículos profissionais otimizados.
- **`interview-coach`** — Preparação completa para entrevistas e processos seletivos.

## 9. Google Workspace e Utilitários

- **`google-workspace-ops`** — Fluxo integrado para operar Drive, Docs, Sheets e Slides juntos.
- **`gmail-automation`** — Integração leve com Gmail (OAuth standalone).
- **`google-calendar-automation`** — Integração leve com Google Calendar (OAuth standalone).
- **`google-drive-automation`** — Integração leve com Google Drive (OAuth standalone).
- **`google-docs-automation`** — Integração leve com Google Docs (OAuth standalone).
- **`google-sheets-automation`** — Integração leve com Google Sheets (OAuth standalone).
- **`google-slides-automation`** — Integração leve com Google Slides (OAuth standalone).
- **`anti-sleep`** — Mantém o Mac acordado (caffeinate) durante análises longas ou downloads.
- **`macos-screen-recorder`** — Grava tela + áudio do sistema no macOS sem drivers extras.
