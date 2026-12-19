---
name: menu
description: >-
  Menu interativo em português para descobrir e navegar pelas 110+ skills do
  Kit de Ciência, Epidemiologia e Produtividade Geral. Use quando o usuário
  disser "menu", "/menu", "quais skills eu tenho", "o que você sabe fazer",
  "listar skills", "abrir menu" ou não souber qual skill usar para uma tarefa.
metadata:
  category: reference
  triggers: menu, /menu, skills, categorias, listar skills, ver skills, quais skills, o que tem, o que você sabe fazer, abrir menu, explorar skills, ajuda
---

# 📋 Menu de Skills — Ciência, Epidemiologia e Produtividade

Menu interativo para explorar todas as skills instaladas neste kit, organizadas por objetivo prático.

## Quando usar

- Usuário digita `menu`, `/menu`, `@menu` ou `abrir menu`
- Usuário pergunta "quais skills eu tenho?" ou "o que você sabe fazer?"
- Usuário não sabe qual skill escolher para uma tarefa

## Como funciona (2 passos)

### Passo 1 — Mostrar o Menu Principal

Exiba exatamente o menu abaixo e aguarde a escolha do usuário:

```text
📋 Menu de Skills — Ciência, Epidemiologia & Produtividade

Qual área você quer explorar?

 1) 🔬 Ciência, Epidemiologia & Pesquisa   — PubMed, revisão sistemática, escrita científica, citações, LaTeX
 2) 📊 Bioestatística, Dados & Gráficos    — Statsmodels, Seaborn, Matplotlib, Plotly, Polars, redes, ML
 3) 🧭 Descoberta & Gestão de Skills       — Achar novas skills (find-skills), auditar segurança, escolher skill
 4) 📚 Pesquisa Web, Leitura & Estudo      — Deep research, leitura profunda de PDFs, tutor, método socrático
 5) ✍️  Escrita, Revisão & Prompts          — Otimizar prompts, tirar "cara de IA", revisão, modo sem bajulação
 6) 📄 Documentos, PDFs, Slides & Diagramas — PDF, Word, Excel, PowerPoint, fluxogramas PRISMA/Mermaid
 7) 🎬 YouTube, Áudio & Vídeos             — Resumir palestras/aulas do YouTube, transcrever reuniões/áudios
 8) 🧠 Conhecimento, Decisão & Organização — NotebookLM, Obsidian, conselho de decisão, organizar pastas, CV
 9) ☁️  Google Workspace & Utilitários Mac  — Gmail, Calendar, Drive, Docs, Sheets, Slides, gravador de tela

👉 Responda com o número (ex: 1), o nome da área, ou descreva direto o que você precisa fazer!
```

### Passo 2 — Abrir a Categoria Escolhida

Leia o arquivo correspondente na pasta `references/` (relativa a este arquivo `SKILL.md`) e mostre o conteúdo ao usuário:

| Escolha | Arquivo |
|---|---|
| 1 / ciência / epidemiologia / pubmed / artigo / citação | `references/01-ciencia.md` |
| 2 / dados / bioestatística / estatística / gráfico / python | `references/02-dados.md` |
| 3 / descoberta / achar skill / instalar / segurança | `references/03-descoberta.md` |
| 4 / estudo / leitura / pesquisa / pdf / aprender | `references/04-estudo.md` |
| 5 / escrita / revisão / prompt / comunicação / texto | `references/05-escrita.md` |
| 6 / documentos / slides / ppt / excel / word / diagrama | `references/06-documentos.md` |
| 7 / youtube / áudio / vídeo / transcrição | `references/07-midia.md` |
| 8 / organização / decisão / obsidian / notebooklm / carreira | `references/08-organizacao.md` |
| 9 / google / gmail / agenda / drive / mac | `references/09-workspace.md` |

Se o usuário descrever uma tarefa livremente (ex.: *"quero revisar as referências do meu artigo"*), identifique imediatamente as 1 a 3 skills mais adequadas, explique em uma frase cada uma e pergunte se já pode começar usando elas.

Após exibir uma categoria, pergunte:
> *"Quer abrir outra categoria (digite o número) ou já quer usar alguma dessas skills agora?"*

## Atualizar o menu (se instalar novas skills)

Se novas skills forem instaladas com `find-skills`, rode o script portátil incluído na pasta `scripts/` para listar novas skills instaladas fora do catálogo original:

```bash
python3 scripts/rescan.py
```
