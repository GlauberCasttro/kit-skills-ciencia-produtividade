#!/usr/bin/env node
// Galeria local dos diagramas gerados pela skill universal-diagram-engineering.
// Sobe um servidor HTTP só em 127.0.0.1, procura todos os diagramas da skill sob a raiz
// (.svg com modelo embutido e .md com Mermaid) e abre o navegador na galeria. Cada diagrama abre
// no visualizador com zoom, pausa e velocidade. A lista é relida a cada visita: diagrama
// gerado depois aparece ao recarregar a página.
//
// Uso: node scripts/servir.mjs [raiz] [--porta N] [--sem-abrir]
//   raiz        pasta onde procurar (padrão: diretório atual)
//   --porta N   porta inicial (padrão 4380; se ocupada, tenta as 20 seguintes)
//   --sem-abrir sobe o servidor sem abrir o navegador
// Ao subir, imprime uma linha JSON { ok, url, raiz, diagramas } e fica rodando até ser encerrado.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { listarDiagramas, htmlVisualizador, abrirArquivo } from './lib/abrir.mjs';

const argv = process.argv.slice(2);
const opc = (nome) => { const i = argv.indexOf(nome); return i >= 0 ? argv[i + 1] : undefined; };
const raiz = resolve(argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--porta') || '.');
const portaInicial = Number(opc('--porta') || 4380);
const semAbrir = argv.includes('--sem-abrir');

if (!existsSync(raiz) || !statSync(raiz).isDirectory()) {
  process.stdout.write(JSON.stringify({ ok: false, erros: [`pasta não encontrada: ${raiz}`] }) + '\n');
  process.exit(1);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const prontos = () => listarDiagramas(raiz);

function galeria(lista) {
  const data = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const cards = lista.map((d, i) => `
  <a class="card" href="/ver/${i}">
    <div class="miniatura">${d.formato === 'svg' ? `<img src="/svg/${i}" alt="" loading="lazy">` : '<span class="selo-md">Mermaid</span>'}</div>
    <div class="info"><strong>${esc(d.titulo)}</strong><span>${esc(d.relativo)}</span><span>${d.formato === 'md' ? 'Markdown' : 'SVG'} · ${esc(data(d.atualizado))}</span></div>
  </a>`).join('');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Diagramas</title>
<style>
  :root{--fundo:#f3f3f1;--card:#fff;--tinta:#161616;--tinta2:#595959;--borda:rgba(0,0,0,.12)}
  @media (prefers-color-scheme:dark){:root{--fundo:#0f0f0f;--card:#191919;--tinta:#ececec;--tinta2:#8b8b8b;--borda:rgba(255,255,255,.1)}}
  body{margin:0;background:var(--fundo);color:var(--tinta);font:14px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,sans-serif}
  main{max-width:1280px;margin:0 auto;padding:32px 16px}
  h1{font-size:22px;margin:0 0 4px;letter-spacing:-.015em}
  p.sub{margin:0 0 24px;color:var(--tinta2)}
  .grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}
  .card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--borda);border-radius:16px;overflow:hidden;color:inherit;text-decoration:none;transition:transform .15s,box-shadow .15s}
  .card:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(0,0,0,.08)}
  .miniatura{aspect-ratio:16/9;background:#f3f3f1;display:grid;place-items:center;overflow:hidden;border-bottom:1px solid var(--borda)}
  .miniatura img{max-width:100%;max-height:100%;object-fit:contain}
  .info{display:flex;flex-direction:column;gap:2px;padding:12px 14px}
  .info span{color:var(--tinta2);font-size:12.5px}
  .vazio{color:var(--tinta2)}
  .selo-md{font:600 13px/1 "JetBrains Mono",ui-monospace,monospace;color:#595959;border:1px dashed #b9b9b4;border-radius:10px;padding:10px 14px}
</style></head>
<body><main>
<h1>Diagramas</h1>
<p class="sub">${lista.length} diagrama(s) em ${esc(raiz)}. Clique para abrir com zoom e controle de velocidade.</p>
${lista.length ? `<div class="grade">${cards}</div>` : '<p class="vazio">Nenhum diagrama gerado pela skill nesta pasta ainda.</p>'}
</main></body></html>
`;
}

const servidor = createServer((req, res) => {
  const enviar = (codigo, tipo, corpo) => { res.writeHead(codigo, { 'content-type': tipo, 'cache-control': 'no-store' }); res.end(corpo); };
  const url = new URL(req.url, 'http://127.0.0.1');
  const lista = prontos();
  const m = url.pathname.match(/^\/(svg|ver)\/(\d+)$/);
  if (url.pathname === '/') return enviar(200, 'text/html; charset=utf-8', galeria(lista));
  if (m && lista[Number(m[2])]) {
    const d = lista[Number(m[2])];
    const conteudo = readFileSync(d.arquivo, 'utf8');
    if (m[1] === 'svg') return d.formato === 'svg' ? enviar(200, 'image/svg+xml; charset=utf-8', conteudo) : enviar(404, 'text/plain; charset=utf-8', 'sem miniatura');
    return enviar(200, 'text/html; charset=utf-8', htmlVisualizador(conteudo, basename(d.arquivo).replace(/\.(svg|md)$/, ''), { voltar: '/', formato: d.formato }));
  }
  enviar(404, 'text/plain; charset=utf-8', 'não encontrado');
});

let porta = portaInicial;
servidor.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && porta < portaInicial + 20) { porta += 1; servidor.listen(porta, '127.0.0.1'); return; }
  process.stdout.write(JSON.stringify({ ok: false, erros: [`não consegui subir o servidor: ${e.message}`] }) + '\n');
  process.exit(1);
});
servidor.on('listening', () => {
  const url = `http://127.0.0.1:${porta}/`;
  const lista = prontos();
  if (!semAbrir) abrirArquivo(url);
  process.stdout.write(JSON.stringify({ ok: true, url, raiz, diagramas: lista.map((d) => ({ titulo: d.titulo, relativo: d.relativo })) }) + '\n');
});
servidor.listen(porta, '127.0.0.1');
