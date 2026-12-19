#!/usr/bin/env node
// Lista e abre diagramas gerados pela skill universal-diagram-engineering.
//
// Uso: node scripts/abrir.mjs [alvo] [--listar] [--sem-abrir] [--json]
//   alvo = arquivo .svg, .md ou .diagram.json -> abre esse diagrama
//   alvo = pasta (padrão: diretório atual) -> procura diagramas da skill (.svg com modelo embutido, .md com Mermaid);
//          se houver um só, abre; se houver vários, lista para o usuário escolher
//   --listar     só lista, não abre
//   --sem-abrir  monta o visualizador e devolve o caminho, sem chamar o navegador
//   --json       força JSON mesmo no terminal (fora do terminal a saída já é JSON)
// Saída padrão (stdout): um JSON com { ok, diagramas?, aberto?, escolher?, erros? }.
//
// O diagrama abre num visualizador HTML (pasta temporária) que cabe na tela, com zoom:
// Tela (0), Largura (L), 100% (1), − e +. A animação continua rodando.

import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { listarDiagramas, abrirNoNavegador, montarVisualizador } from './lib/abrir.mjs';

const argv = process.argv.slice(2);
// No terminal de uma pessoa, texto legível; para a skill (stdout não é TTY) ou com --json, JSON.
const humano = process.stdout.isTTY && !argv.includes('--json');

function texto(obj) {
  if (!obj.ok) return obj.erros.map((e) => `erro: ${e}`).join('\n');
  const linhas = [];
  if (obj.diagramas && (!obj.aberto || obj.diagramas.length > 1)) {
    linhas.push(`${obj.diagramas.length} diagrama(s):`, '');
    obj.diagramas.forEach((d, i) => {
      const data = d.atualizado ? new Date(d.atualizado).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'sem SVG gerado';
      linhas.push(`  ${i + 1}. ${d.titulo}`, `     ${d.relativo} · ${d.formato === 'md' ? 'Markdown/Mermaid' : 'SVG'} · ${data}`);
    });
    if (!obj.aberto) linhas.push('', 'Para abrir: node <skill>/scripts/abrir.mjs <caminho do arquivo>');
  }
  if (obj.aberto) linhas.push(obj.aberto.comando ? `Abrindo no navegador: ${obj.aberto.arquivo}` : `Visualizador: ${obj.aberto.visualizador}`);
  return linhas.join('\n');
}

function sair(obj, codigo = 0) {
  process.stdout.write((humano ? texto(obj) : JSON.stringify(obj, null, 1)) + '\n');
  process.exit(codigo);
}

const listar = argv.includes('--listar');
const semAbrir = argv.includes('--sem-abrir');
const alvo = resolve(argv.find((a) => !a.startsWith('--')) || '.');

if (!existsSync(alvo)) sair({ ok: false, erros: [`não encontrado: ${alvo}`] }, 1);

const abrir = (arq) => {
  if (semAbrir) return { arquivo: arq, visualizador: montarVisualizador(arq) };
  return abrirNoNavegador(arq);
};

if (statSync(alvo).isFile()) {
  const arq = alvo.replace(/\.diagram\.json$/, '.svg');
  if (!/\.(svg|md)$/.test(arq) || !existsSync(arq)) sair({ ok: false, erros: [`sem diagrama para ${alvo}: rode scripts/gerar.mjs antes`] }, 1);
  sair({ ok: true, aberto: abrir(arq) });
}

const diagramas = listarDiagramas(alvo);
if (!diagramas.length) sair({ ok: false, erros: [`nenhum diagrama da skill em ${alvo} (procuro .svg com modelo embutido e .md com Mermaid)`] }, 1);
const prontos = diagramas;
if (listar || prontos.length !== 1) sair({ ok: true, diagramas, escolher: !listar && prontos.length > 1 });
sair({ ok: true, diagramas, aberto: abrir(prontos[0].arquivo) });
