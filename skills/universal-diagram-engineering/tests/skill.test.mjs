import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validar } from '../scripts/lib/modelo.mjs';
import { quebrar, cortar, larguraTexto } from '../scripts/lib/texto.mjs';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const rodar = (script, args) => { try { return { codigo: 0, saida: JSON.parse(execFileSync('node', [join(raiz, 'scripts', script), ...args], { encoding: 'utf8' })) }; } catch (e) { return { codigo: e.status, saida: JSON.parse(e.stdout) }; } };
const base = () => JSON.parse(readFileSync(join(raiz, 'exemplos/01-pedido.diagram.json'), 'utf8'));

test('texto: quebra em no máximo 2 linhas e corta com reticências', () => {
  const l = quebrar('uma descrição bem longa que certamente não cabe em duas linhas de um card de trezentos pixels de largura', 264, 13, 2);
  assert.equal(l.length, 2); assert.ok(l[1].endsWith('…'));
  assert.ok(l.every((x) => larguraTexto(x, 13) <= 264));
  assert.equal(cortar('curto', 200, 13), 'curto');
});
test('modelo: exemplo é válido', () => { assert.deepEqual(validar(base()).erros, []); });
test('modelo: cenário precisa ser caminho contínuo', () => {
  const m = base(); m.flows = [{ id: 'x', nome: 'quebrado', passos: ['e1', 'e5'] }];
  assert.match(validar(m).erros.join('\n'), /caminho contínuo/);
});
test('modelo: aresta para nó inexistente é erro; aresta fora de cenário é aviso', () => {
  const m = base(); m.arestas.push({ id: 'zz', de: 'api', para: 'nao-existe' });
  assert.match(validar(m).erros.join('\n'), /nó inexistente/);
  const n = base(); n.flows = [n.flows[0]];
  assert.match(validar(n).avisos.join('\n'), /fora de qualquer cenário/);
});
test('gerador: exemplo gera SVG vivo sem violação, com um ponto por passo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  const r = rodar('gerar.mjs', [join(raiz, 'exemplos/01-pedido.diagram.json'), '--saida', dir]);
  assert.equal(r.codigo, 0); assert.deepEqual(r.saida.violacoes, []);
  const svg = readFileSync(join(dir, '01-pedido.svg'), 'utf8');
  const passos = base().flows.flatMap((f) => f.passos.flat()).length;
  assert.equal((svg.match(/<animateMotion /g) || []).length, passos);
  assert.ok(!svg.includes('<script')); assert.ok(svg.includes('<title') && svg.includes('<desc'));
  assert.ok(!svg.includes('#2e7d4f'), 'não usa a paleta swarm');
});
test('gerador: --estatico não anima; modelo inválido sai com código 1', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  rodar('gerar.mjs', [join(raiz, 'exemplos/02-agente.diagram.json'), '--saida', dir, '--estatico']);
  assert.ok(!readFileSync(join(dir, '02-agente.svg'), 'utf8').includes('<animateMotion'));
  const ruim = join(dir, 'ruim.json'); writeFileSync(ruim, '{"titulo":"x","nos":[],"arestas":[]}');
  assert.equal(rodar('gerar.mjs', [ruim]).codigo, 1);
});
test('scanner: .NET por manifesto, com referência de projeto e evidência', () => {
  const r = rodar('escanear.mjs', [join(raiz, 'tests/fixtures/repo-dotnet')]).saida;
  assert.equal(r.agrupamento, 'manifesto');
  assert.ok(r.ligacoes.some((l) => l.startsWith('pedidos-api -> pedidos-infra') && l.includes('.csproj:')));
  assert.ok(r.ligacoes.some((l) => l.startsWith('pedidos-infra -> pedidos-dominio')));
  assert.deepEqual(r.ciclos, []);
});
test('scanner: Python por pasta, com import absoluto e relativo; esqueleto alimenta o gerador', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  const esq = join(dir, '01-app.diagram.json');
  const r = rodar('escanear.mjs', [join(raiz, 'tests/fixtures/repo-python'), '--esqueleto', esq]).saida;
  assert.ok(r.ligacoes.some((l) => l.startsWith('api -> servicos')));
  assert.ok(r.ligacoes.some((l) => l.startsWith('servicos -> repositorios')));
  assert.equal(rodar('gerar.mjs', [esq]).codigo, 0);
});
test('scanner: Gradle multi-módulo (kts e groovy), ignora dependência de teste e lê docker-compose', () => {
  const r = rodar('escanear.mjs', [join(raiz, 'tests/fixtures/repo-gradle')]).saida;
  assert.ok(r.ligacoes.some((l) => l.startsWith('app -> libs-core [referencia') && l.includes('build.gradle.kts:2')));
  assert.ok(r.ligacoes.some((l) => l.startsWith('worker -> libs-core [referencia')));
  assert.ok(!r.ligacoes.some((l) => l.startsWith('app -> worker')), 'testImplementation fica fora sem --incluir-testes');
  assert.ok(r.compose.some((c) => c.includes('api [build ./app] -> banco, fila')));
  assert.ok(r.compose.some((c) => c.includes('worker [build ./worker] -> fila')));
});
test('scanner: workspace npm por manifesto e por import; PHP por namespace', () => {
  const r = rodar('escanear.mjs', [join(raiz, 'tests/fixtures/repo-npm')]).saida;
  assert.ok(r.ligacoes.some((l) => l.startsWith('demo-web -> demo-ui')));
  assert.ok(r.ligacoes.some((l) => l.startsWith('demo-php-api -> demo-legado')));
});
test('gerador: tema padrão é o claro', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  const m = base(); delete m.tema; const arq = join(dir, 'x.diagram.json'); writeFileSync(arq, JSON.stringify(m));
  assert.equal(rodar('gerar.mjs', [arq]).saida.tema, 'claro');
});
test('scanner: módulo declarado só com testes ainda é componente e mantém suas dependências', () => {
  const r = rodar('escanear.mjs', [join(raiz, 'tests/fixtures/repo-gradle')]).saida;
  assert.ok(r.ligacoes.some((l) => l.startsWith('shell -> app [referencia')));
  assert.ok(r.unidades.some((u) => u.startsWith('shell (') && u.includes('0 arq')));
});
test('gerador: sem "direcao" desenha sempre na horizontal, mesmo largo; "baixo" só quando pedido', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  const m = base(); delete m.direcao;
  for (let i = 0; i < 8; i++) { m.nos.push({ id: `x${i}`, nome: `Etapa ${i}`, descricao: 'passo extra' }); m.arestas.push({ id: `ex${i}`, de: i ? `x${i - 1}` : m.nos[0].id, para: `x${i}` }); }
  const arq = join(dir, '09-largo.diagram.json'); writeFileSync(arq, JSON.stringify(m));
  const r = rodar('gerar.mjs', [arq, '--saida', dir, '--estatico']);
  assert.equal(r.saida.direcao, 'direita'); assert.ok(r.saida.tamanho.largura > 1500);
  const svg = readFileSync(join(dir, '09-largo.svg'), 'utf8');
  assert.match(svg, /<svg [^>]*width="100%"/, 'SVG com largura fluida');
  m.direcao = 'baixo'; writeFileSync(arq, JSON.stringify(m));
  assert.equal(rodar('gerar.mjs', [arq, '--saida', dir, '--estatico']).saida.direcao, 'baixo');
});
test('abrir: lista diagramas da pasta e monta o visualizador com zoom sem abrir o navegador', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  rodar('gerar.mjs', [join(raiz, 'exemplos/01-pedido.diagram.json'), '--saida', dir]);
  writeFileSync(join(dir, '01-pedido.diagram.json'), readFileSync(join(raiz, 'exemplos/01-pedido.diagram.json')));
  const l = rodar('abrir.mjs', [dir, '--listar', '--json']);
  assert.equal(l.saida.diagramas.length, 1); assert.ok(l.saida.diagramas[0].svg.endsWith('01-pedido.svg'));
  const a = rodar('abrir.mjs', [join(dir, '01-pedido.svg'), '--sem-abrir']);
  const html = readFileSync(a.saida.aberto.visualizador, 'utf8');
  assert.ok(html.includes('<animateMotion') && html.includes('id="tela"') && html.includes('wheel'));
  assert.ok(!a.saida.aberto.visualizador.startsWith(dir), 'visualizador fica fora da pasta do projeto');
  assert.equal(rodar('abrir.mjs', [join(dir, 'nao-existe.svg')]).codigo, 1);
});
test('gerador: --velocidade 0.5 dobra a duração dos cenários; fora do intervalo é erro', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  const ex = join(raiz, 'exemplos/01-pedido.diagram.json');
  const normal = rodar('gerar.mjs', [ex, '--saida', dir]).saida.cenarios[0];
  const lento = rodar('gerar.mjs', [ex, '--saida', dir, '--velocidade', '0.5']).saida.cenarios[0];
  assert.ok((lento.ate - lento.de) > 1.6 * (normal.ate - normal.de));
  assert.equal(rodar('gerar.mjs', [ex, '--saida', dir, '--velocidade', '9']).codigo, 1);
});
test('servir: sobe galeria em 127.0.0.1 com todos os diagramas e visualizador com volta', async () => {
  const { spawn } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  for (const n of ['01-pedido', '02-agente']) {
    rodar('gerar.mjs', [join(raiz, `exemplos/${n}.diagram.json`), '--saida', dir]);
    writeFileSync(join(dir, `${n}.diagram.json`), readFileSync(join(raiz, `exemplos/${n}.diagram.json`)));
  }
  const p = spawn('node', [join(raiz, 'scripts/servir.mjs'), dir, '--porta', '47900', '--sem-abrir']);
  try {
    const linha = await new Promise((ok, falha) => { p.stdout.once('data', (b) => ok(String(b))); p.once('exit', () => falha(new Error('servidor saiu'))); });
    const info = JSON.parse(linha);
    assert.ok(info.ok); assert.match(info.url, /^http:\/\/127\.0\.0\.1:\d+\/$/); assert.equal(info.diagramas.length, 2);
    const galeria = await (await fetch(info.url)).text();
    assert.ok(galeria.includes('/ver/0') && galeria.includes('/ver/1'));
    const ver = await (await fetch(info.url + 'ver/1')).text();
    assert.ok(ver.includes('<animateMotion') && ver.includes('id="voltar"') && ver.includes('id="vel"'));
    assert.match((await fetch(info.url + 'svg/0')).headers.get('content-type'), /image\/svg\+xml/);
    assert.equal((await fetch(info.url + 'ver/9')).status, 404);
  } finally { p.kill(); }
});
test('arquivo único: SVG carrega o modelo, regenera a partir de si mesmo e a galeria o reconhece sem .diagram.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  rodar('gerar.mjs', [join(raiz, 'exemplos/01-pedido.diagram.json'), '--saida', dir, '--nome', '03-pedido', '--estatico']);
  const arq = join(dir, '03-pedido.svg');
  const svg = readFileSync(arq, 'utf8');
  assert.match(svg, /<metadata id="ude-modelo"/);
  const r = rodar('gerar.mjs', [arq, '--saida', dir]);
  assert.equal(r.codigo, 0); assert.ok(r.saida.arquivos[0].endsWith('03-pedido.svg'));
  writeFileSync(join(dir, 'outro.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><title>alheio</title></svg>');
  const l = rodar('abrir.mjs', [dir, '--listar', '--json']).saida.diagramas;
  assert.deepEqual(l.map((d) => [d.formato, d.relativo]), [['svg', '03-pedido.svg']]);
});
test('arquivo único: .md com a marca e bloco mermaid entra na galeria e abre no visualizador sem controle de velocidade', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ude-'));
  writeFileSync(join(dir, '04-fluxo.md'), '<!-- universal-diagram-engineering -->\n# Fluxo de teste\n\n```mermaid\nflowchart LR\n  A --> B\n```\n');
  writeFileSync(join(dir, 'leia-me.md'), '# Sem marca\n\n```mermaid\nflowchart LR\n  A --> B\n```\n');
  const l = rodar('abrir.mjs', [dir, '--listar', '--json']).saida.diagramas;
  assert.equal(l.length, 1); assert.equal(l[0].formato, 'md'); assert.equal(l[0].titulo, 'Fluxo de teste');
  const a = rodar('abrir.mjs', [join(dir, '04-fluxo.md'), '--sem-abrir', '--json']).saida;
  const html = readFileSync(a.aberto.visualizador, 'utf8');
  assert.ok(html.includes('mermaid.render') && html.includes('flowchart LR'));
  assert.match(html, /#pausa,#devagar,#rapido,#vel,#sep-vel\{display:none\}/);
});
