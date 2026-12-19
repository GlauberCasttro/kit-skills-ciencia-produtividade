# universal-diagram-engineering

Skill do Claude Code para qualquer pedido de diagrama. Traz o próprio gerador de diagramas vivos e o próprio scanner de engenharia reversa: o projeto do usuário recebe só o SVG e o modelo.

## Instalação

```bash
ln -s ~/Repositorios/universal-diagram-engineering ~/.claude/skills/universal-diagram-engineering
cd ~/Repositorios/universal-diagram-engineering && npm install
```

Precisa de Node 18 ou mais novo. Chrome ou Chromium é opcional (captura de quadros para conferir a animação).

## Conteúdo

| Caminho | O que é |
|---|---|
| `SKILL.md` | Instruções: gate de estilo, modos, regras de evidência, estilos de apresentação. |
| `scripts/gerar.mjs` | `diagram.json` -> SVG animado autônomo (layout ELK, visual derivado do Floorplan, uma requisição por cenário). |
| `scripts/abrir.mjs` | Lista os diagramas gerados e abre um no navegador, num visualizador com zoom que cabe na tela. |
| `scripts/servir.mjs` | Galeria local (127.0.0.1) com todos os diagramas gerados; cada um abre no visualizador. |
| `scripts/escanear.mjs` | Repositório -> grafo de componentes e ligações com evidência `arquivo:linha`, e esqueleto de `diagram.json`. |
| `scripts/lib/` | Tokens visuais, validação do modelo, medição de texto. |
| `references/modelo.md` | Formato do `diagram.json`. |
| `references/style-spec.md`, `assets/template.svg`, `scripts/render_check.py` | Estilo swarm (herdado da `diagramas-legais`), usado só quando pedido. |
| `exemplos/` | Dois modelos e os SVGs gerados (tema escuro e tema claro, ambos na horizontal; o padrão é o claro). |
| `evals/evals.json` | Seis casos de avaliação da skill. |
| `tests/` | Testes do gerador e do scanner, com dois repositórios de fixture. |

## Uso direto

```bash
node scripts/gerar.mjs exemplos/01-pedido.diagram.json --saida /tmp/saida --quadros
node scripts/abrir.mjs exemplos            # lista; com um arquivo .svg, abre no navegador
node scripts/escanear.mjs ~/Repositorios/algum-projeto --saida /tmp/graph.json --esqueleto /tmp/01-projeto.diagram.json
npm test
```

## Limites conhecidos

- O gerador cobre grafos de nós e ligações. Sequência com linhas de vida, ERD, classes, BPMN e Gantt saem em notação.
- Sem agrupamento visual (caixas dentro de caixas) nesta versão.
- A largura do texto é estimada, não medida com a fonte; os cortes são conservadores.
- O scanner vê dependência estática (imports em 10 linguagens e dependências entre componentes em 9 formatos de manifesto) e o docker-compose. Não vê HTTP entre serviços, filas nem injeção de dependência.
- Não gera a versão HTML com passo a passo.
