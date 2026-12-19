# Formato do `diagram.json`

É o insumo do `scripts/gerar.mjs`. É rascunho: fica fora do projeto, e o gerador o embute no próprio SVG (`<metadata id="ude-modelo">`). No projeto fica só o `.svg`. Para atualizar, o gerador aceita o SVG como entrada e relê o modelo embutido; para editar, extrair o `<metadata>` para um rascunho, mudar e gerar de novo.

```json
{
  "titulo": "Pedido: da requisição ao pagamento",
  "subtitulo": "Uma frase de contexto (opcional).",
  "tema": "claro",
  "direcao": "direita",
  "nos": [
    { "id": "api", "nome": "API de Pedidos", "descricao": "Recebe a requisição, valida e responde 201.",
      "tipo": "ui", "rodape": "POST /pedidos", "evidencia": "IDENTIFIED", "fonte": "src/Pedidos.Api/Program.cs" }
  ],
  "arestas": [
    { "id": "e1", "de": "cliente", "para": "api", "tipo": "http", "rotulo": "POST /pedidos",
      "evidencia": "IDENTIFIED", "fonte": "src/App/PedidoClient.ts:42" }
  ],
  "flows": [
    { "id": "feliz", "nome": "Pedido pago", "passos": ["e1", "e2", ["e3", "e4"], "e5"] }
  ]
}
```

## Campos

| Campo | Obrigatório | Valores |
|---|---|---|
| `titulo` | sim | texto |
| `subtitulo` | não | texto; até 2 linhas |
| `tema` | não | `claro` (padrão) ou `escuro`; a opção `--tema` do gerador vence |
| `direcao` | não | `direita` (padrão) ou `baixo`. Sem o campo, o gerador desenha sempre da esquerda para a direita, mesmo em diagrama largo; `baixo` só quando o usuário pedir vertical. O SVG sai com largura fluida (`width="100%"`, nunca maior que o tamanho natural) e o `abrir.mjs` dá zoom |
| `velocidade` | não | multiplicador do ritmo da animação, de 0.1 a 4 (padrão 1 = 220 px/s). `--velocidade` do gerador vence. No visualizador do `abrir.mjs` a velocidade também muda ao vivo |
| `nos[].id` | sim | letras, números, `-`, `_`, `.`; único entre nós e arestas; estável entre versões |
| `nos[].nome` | sim | curto; é cortado se passar da largura do card |
| `nos[].descricao` | sim na prática | uma frase dizendo o que o componente é ou faz; até 2 linhas (cerca de 75 caracteres). Sem ela o gerador avisa |
| `nos[].tipo` | não | `ator`, `ui`, `servico`, `worker`, `biblioteca`, `dados`, `fila`, `teste`, `script`, `infra`, `externo`, `estado`, `decisao`, `outro`. Define ícone e cor do ícone. `externo` sai com fundo transparente |
| `nos[].rodape` | não | pílula curta: `3 módulos`, `PostgreSQL`, `POST /pedidos` |
| `nos[].proposto` | não | `true` para elemento que ainda não existe: contorno tracejado e item na legenda |
| `arestas[].de` / `para` | sim | ids de nós; sem laço no próprio nó |
| `arestas[].tipo` | não | `neutra` (padrão), `http`, `chamada`, `rpc`, `evento`, `fila`, `dados`, `config`, `falha`. Define a cor da linha; cada tipo usado entra na legenda |
| `arestas[].rotulo` | não | curto; vai no maior trecho livre da rota e é omitido, com aviso, se não houver espaço |
| `arestas[].retorno` | não | `true` para resposta, retry ou volta: tracejada, com ponta de seta, e o layout a deixa correr contra o sentido de leitura |
| `arestas[].proposto` | não | `true`: tracejada |
| `evidencia`, `fonte` | não | em nós e arestas: `IDENTIFIED`, `INFERRED`, `PROPOSED`, `UNKNOWN` e a origem (`arquivo:linha`, seção de documento, "descrição do usuário"). O gerador não desenha; servem de rastreio e para o modo UPDATE |
| `flows[]` | para o vivo | cenários. Sem `flows`, o SVG sai estático |

## Cenários (`flows`)

Cada cenário é um caminho contínuo de uma entrada até um fim. A animação toca um cenário por vez, na ordem da lista, em loop.

- `passos` é uma lista de ids de arestas, na ordem causal.
- Um item pode ser uma lista de ids: são ramos **paralelos** que partem juntos (`["e3", "e4"]`). O passo seguinte espera o mais longo.
- Continuidade: a aresta de um passo precisa sair do nó onde a requisição chegou no passo anterior. O gerador recusa cenário quebrado e diz onde.
- Decisão: cada ramo vira um cenário próprio (`Pedido pago`, `Gateway falha`).
- A mesma aresta pode aparecer em vários cenários e mais de uma vez no mesmo (retry).
- Ordem: caminho feliz primeiro, alternativas depois.
- Cobertura: aresta que não entra em nenhum cenário gera aviso. Ou falta um cenário, ou a aresta não pertence a esta visão.

## Limites de tamanho

Até cerca de 20 nós por visão; acima de 24 o gerador avisa. Diagrama maior se divide por domínio ou desce um nível em outro arquivo.

## Saída do gerador

JSON no stdout: `ok`, `arquivos`, `direcao`, `tamanho`, `cenarios` (com início e fim em segundos na primeira volta), `avisos`, `violacoes`, `quadros`.

- Código 1: modelo inválido. Corrigir os `erros` listados.
- Código 2: SVG escrito, mas com `violacoes` de geometria (ligação atravessando card, cards sobrepostos). Reduzir nós, trocar `direcao` ou dividir a visão; não entregar assim.
