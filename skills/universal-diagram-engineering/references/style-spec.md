# Style Spec — contrato visual (não negociável)

Todo diagrama da skill usa EXATAMENTE este sistema. Copiar o bloco `<style>` e
os `<defs>` do `assets/template.svg` verbatim — nunca redigitar de memória.

## Canvas

- `viewBox="0 0 980 H"` + `width="980" height="H"` — largura fixa 980, altura H
  conforme o conteúdo (última linha + ~60px de respiro).
- Fundo: `<rect width="980" height="H" fill="#ffffff"/>` — primeiro elemento.
- `role="img"` + `<title id="t">` + `<desc id="d">` com resumo de 1–2 frases.
- `font-family="ui-sans-serif, system-ui, sans-serif"` no `<svg>`.
- Título geral: texto central no topo, classe `zttl` com `style="font-size:18px"`,
  formato "Nome — subtítulo da história".

## Paleta (semântica fixa)

| Cor | Hex | Significa | Onde |
|---|---|---|---|
| Verde | `#2e7d4f` | ator principal/orquestrador · caminho feliz · destaque positivo | `.orch` `.eg` `.gtag` `.znum` |
| Vermelho | `#c0392b` | gate · enforcement · falha · reprova · retry | `.gate` `.eb` `.rtag` |
| Azul | `#3a72c4` | memória · estado persistente · o que sobrevive entre ciclos | `.mem` `.memt` |
| Cinza-texto | `#6b6b66` | fluxo neutro, anotações | `.e` `.sub` `.tag` |
| Cinza-borda | `#c9c9c2` | contorno de caixa neutra | `.box` |
| Cinza-zona | `#e0e0d8` | contorno tracejado de zona | `.zone` |
| Tinta | `#1d1d1b` | títulos e rótulos | `.zttl` `.lbl` |

Nenhuma outra cor. Ênfase dentro de texto: `fill="#c0392b"` num `.sub` para
avisos ("SEM tech-lead"), `fill="#2e7d4f"` para destaque positivo.

## Classes (copiar verbatim do template)

```
.box  caixa neutra (branca, borda cinza 1.4)
.zone container de zona (sem fill, tracejado 4 4)
.znum número da zona (verde, 13px, bold)        .zttl título de zona (15px, bold)
.lbl  rótulo de caixa (13px, semibold)          .lblc rótulo em caixa verde (branco)
.sub  subtítulo (10.5px cinza)                  .subc subtítulo em caixa verde (#eafaf0)
.gate caixa-gate (branca, borda vermelha 2)
.orch caixa do orquestrador (verde sólido)
.mem  caixa de memória (branca, borda azul 1.6) .memt título de memória (azul, 11px bold)
.e    seta neutra (cinza 1.8)   .eg seta verde (2.2)   .eb seta vermelha tracejada 6 4
.tag  anotação solta (10.5px)   .gtag anotação verde bold   .rtag anotação vermelha bold
```

Markers: `#a` (cinza), `#ag` (verde), `#ab` (vermelho) — sempre `marker-end`.

## Componentes (receitas)

**Zona** — toda seção do diagrama vive numa zona numerada:
```svg
<rect class="zone" x="16" y="Y" width="948" height="H" rx="10"/>
<text x="30" y="Y+22" class="znum">N · Nome-curto</text>
<text x="X_após_o_znum" y="Y+22" class="zttl">título da zona em uma linha</text>
```

**Caixa de passo** (h=48 para linha simples, 50–58 com subtítulo maior):
```svg
<rect class="box" x="X" y="Y" width="W" rx="8"/>
<text x="Xc" y="Y+20" text-anchor="middle" class="lbl" style="font-size:12px">Nome</text>
<text x="Xc" y="Y+36" text-anchor="middle" class="sub">subtítulo ≤5 palavras</text>
```
Variações: `class="gate"` (gate — subtítulo pode usar `fill="#c0392b"` e prefixo
"GATE:"); `class="orch"` com `lblc/subc` (ator principal — use UMA por diagrama,
no máximo duas); `class="mem"` com `memt` no título (memória — caixas maiores,
h=92–112, com 3–4 linhas `.sub`).

**Pílula de estado** (máquinas de estado): caixa com `rx` = metade da altura
(`h=40 rx=20`). Estados terminais felizes: borda verde (`stroke="#2e7d4f"
stroke-width="2"`); estados de erro: `stroke="#c0392b"`.

**Setas**: retas para vizinhos (`d="M x1,y L x2,y"`), curvas Bézier para
retornos/loops (`d="M ... C ..."`). Loop de reprova é SEMPRE `.eb` + rótulo
`.rtag` ou `.tag fill="#c0392b"` explicando a condição e o destino.

**Conectores entre zonas**: um `gtag` centralizado entre duas zonas narra a
transição ("a partir daqui, todo dia: ...").

**Legenda (obrigatória)** — última coisa do diagrama:
```svg
<line x1="40" y1="Y" x2="940" y2="Y" stroke="#e2e2da" stroke-width="1"/>
<!-- 3 a 5 itens: amostra de seta ou mini-caixa 16x14 + .tag -->
```
Inclua só os elementos que o diagrama realmente usou.

## Grade e tipografia

- Colunas: some `n·W + (n-1)·gap ≤ 932` (zona começa em x=24, termina ≤956).
  Referências: 8 caixas → W=106 gap=12 · 5 caixas → W=176 gap=12 ·
  4 caixas → W=210 gap=24 · 3 caixas → W=290 gap=31.
- Respiros: zona→primeira caixa ~40px do topo da zona; entre fileiras 24–48px;
  entre zonas 6–14px.
- Fontes: NUNCA abaixo de 9.5px. Rótulo não cabe → encurte o texto, não a fonte.
- Largura de texto ≈ `0.52 × font-size × nº de caracteres` px. Confira contra a
  largura da caixa antes de fechar.

## Checklist anti-colisão (rodar antes do render)

1. Toda caixa: texto mais longo cabe? (fórmula acima, com 8px de folga por lado)
2. Pares na mesma fileira: `x+W` da esquerda + 10 ≤ `x` da direita?
3. Rótulos de seta: cruzam alguma caixa ou outro rótulo? (bounding boxes)
4. Curvas `.eb` de retorno: passam por cima de texto? Desvie o controle da Bézier.
5. Última linha + 60 ≤ H? Zonas somadas batem com H?
6. `<title>`, `<desc>`, fundo branco, título geral e legenda presentes?

Depois do checklist, a inspeção visual renderizada (SKILL.md §5) continua
obrigatória — o checklist pega aritmética, o olho pega o resto.
