#!/usr/bin/env node
// Gerador de diagramas vivos da skill universal-diagram-engineering.
// Lê um diagram.json, calcula o layout com ELK e escreve um SVG autônomo, animado, sem JavaScript.
// Visual derivado do floorplan (MIT) (c) 2026 Hayden Smith - https://github.com/haydenschmitty/floorplan
//
// Uso: node scripts/gerar.mjs <modelo.diagram.json> [--saida DIR] [--nome NN-slug]
//                              [--tema escuro|claro] [--estatico] [--quadros] [--abrir] [--velocidade N]
// Saída padrão (stdout): um JSON com { ok, arquivos, avisos, erros, violacoes, quadros }.
// Código de saída: 0 ok · 1 modelo inválido · 2 gerado, mas com violação de geometria.

import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { TEMAS, ROTULO_ARESTA, ICONES } from './lib/visual.mjs';
import { validar } from './lib/modelo.mjs';
import { abrirNoNavegador } from './lib/abrir.mjs';
import { larguraTexto, quebrar, cortar } from './lib/texto.mjs';

const CARD_W = 300, PAD_X = 18, PAD_Y = 16, RAIO = 20, MARGEM = 48, VEL = 220; // px/s do ponto na velocidade 1

function sair(obj, codigo) { process.stdout.write(JSON.stringify(obj, null, 1) + '\n'); process.exit(codigo); }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n1 = (v) => Number(v.toFixed(1));

function lerArgs(argv) {
  const a = { entrada: null, saida: null, nome: null, tema: null, estatico: false, quadros: false, abrir: false, velocidade: undefined };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === '--saida') a.saida = argv[++i];
    else if (v === '--nome') a.nome = argv[++i];
    else if (v === '--tema') a.tema = argv[++i];
    else if (v === '--estatico') a.estatico = true;
    else if (v === '--quadros') a.quadros = true;
    else if (v === '--abrir') a.abrir = true;
    else if (v === '--velocidade') a.velocidade = argv[++i];
    else if (!a.entrada) a.entrada = v;
  }
  return a;
}

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Mede cada card: título em uma linha, descrição em até 2, rodapé opcional. */
function medirNo(no) {
  const titulo = cortar(no.nome, CARD_W - 2 * PAD_X - 40, 15, 600);
  const linhas = no.descricao ? quebrar(no.descricao, CARD_W - 2 * PAD_X, 13, 2) : [];
  const h = PAD_Y + 30 + (linhas.length ? 9 + linhas.length * 19 : 0) + (no.rodape ? 8 + 21 : 0) + PAD_Y;
  return { titulo, linhas, w: CARD_W, h: Math.max(h, 78) };
}

/** Caminho com cantos arredondados passando pelos pontos (trechos ortogonais). */
function caminho(pts, r = 14) {
  let d = `M${n1(pts[0].x)},${n1(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const d1 = Math.hypot(b.x - a.x, b.y - a.y), d2 = Math.hypot(c.x - b.x, c.y - b.y);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    if (!rr) { d += `L${n1(b.x)},${n1(b.y)}`; continue; }
    const p1 = { x: b.x + ((a.x - b.x) * rr) / d1, y: b.y + ((a.y - b.y) * rr) / d1 };
    const p2 = { x: b.x + ((c.x - b.x) * rr) / d2, y: b.y + ((c.y - b.y) * rr) / d2 };
    d += `L${n1(p1.x)},${n1(p1.y)}Q${n1(b.x)},${n1(b.y)} ${n1(p2.x)},${n1(p2.y)}`;
  }
  const z = pts[pts.length - 1];
  return d + `L${n1(z.x)},${n1(z.y)}`;
}
const comprimento = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);

/** Segmento ortogonal cruza o retângulo (com folga)? */
function cruza(a, b, r, folga = 2) {
  const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
  return x1 > r.x + folga && x0 < r.x + r.w - folga && y1 > r.y + folga && y0 < r.y + r.h - folga;
}

async function main() {
  const args = lerArgs(process.argv.slice(2));
  if (!args.entrada) sair({ ok: false, erros: ['uso: node scripts/gerar.mjs <modelo.diagram.json> [--saida DIR] [--nome NN-slug] [--tema escuro|claro] [--estatico] [--quadros] [--abrir] [--velocidade N]'] }, 1);
  let modelo;
  // A entrada pode ser o modelo (.diagram.json) ou um SVG gerado pela skill, que carrega o modelo em <metadata id="ude-modelo">.
  try {
    const bruto = readFileSync(args.entrada, 'utf8');
    if (args.entrada.endsWith('.svg')) {
      const m = bruto.match(/<metadata id="ude-modelo"[^>]*>([\s\S]*?)<\/metadata>/);
      if (!m) throw new Error('SVG sem modelo embutido (não foi gerado por esta skill)');
      modelo = JSON.parse(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
    } else modelo = JSON.parse(bruto);
  } catch (e) { sair({ ok: false, erros: [`não consegui ler o modelo: ${e.message}`] }, 1); }
  const { erros, avisos } = validar(modelo);
  if (erros.length) sair({ ok: false, erros, avisos }, 1);

  const temaNome = args.tema || modelo.tema || 'claro';
  const T = TEMAS[temaNome];
  if (!T) sair({ ok: false, erros: [`tema desconhecido: ${temaNome} (use escuro ou claro)`] }, 1);
  const vivo = !args.estatico && (modelo.flows || []).length > 0;
  const velocidade = Number(args.velocidade ?? modelo.velocidade ?? 1);
  if (!(velocidade >= 0.1 && velocidade <= 4)) sair({ ok: false, erros: [`velocidade fora do intervalo 0.1 a 4: ${args.velocidade ?? modelo.velocidade}`] }, 1);

  // ---------- layout ----------
  let ELK;
  try { ELK = (await import('elkjs/lib/elk.bundled.js')).default; }
  catch { sair({ ok: false, erros: ['dependência ausente: rode "npm install" na pasta da skill (precisa de elkjs)'] }, 1); }
  const medidas = new Map(modelo.nos.map((n) => [n.id, medirNo(n)]));
  const layout = (direcao) => new ELK().layout({
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered', 'elk.direction': direcao, 'elk.edgeRouting': 'ORTHOGONAL',
      'elk.layered.spacing.nodeNodeBetweenLayers': direcao === 'RIGHT' ? '120' : '84', 'elk.spacing.nodeNode': '36',
      'elk.spacing.edgeEdge': '14', 'elk.spacing.edgeNode': '28',
      'elk.layered.spacing.edgeNodeBetweenLayers': '28', 'elk.layered.spacing.edgeEdgeBetweenLayers': '14',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES', 'elk.layered.thoroughness': '12',
      'elk.padding': '[top=0,left=0,bottom=0,right=0]',
    },
    children: modelo.nos.map((n) => ({ id: n.id, width: medidas.get(n.id).w, height: medidas.get(n.id).h })),
    edges: modelo.arestas.map((e) => ({ id: e.id, sources: [e.de], targets: [e.para], layoutOptions: { 'elk.layered.priority.direction': e.retorno ? '0' : '10' } })),
  });
  // Direção: sempre da esquerda para a direita. De cima para baixo só quando o modelo pede ("direcao": "baixo").
  const direcao = modelo.direcao === 'baixo' ? 'DOWN' : 'RIGHT';
  const res = await layout(direcao);

  // ---------- geometria ----------
  const subt = modelo.subtitulo ? quebrar(modelo.subtitulo, 900, 13, 2) : [];
  const topo = MARGEM + 26 + (subt.length ? 8 + subt.length * 19 : 0) + 34;
  const pos = new Map(res.children.map((c) => [c.id, { x: c.x + MARGEM, y: c.y + topo, w: c.width, h: c.height }]));
  const arestas = new Map();
  for (const re of res.edges) {
    const s = re.sections?.[0];
    if (!s) continue;
    const pts = [s.startPoint, ...(s.bendPoints || []), s.endPoint].map((p) => ({ x: p.x + MARGEM, y: p.y + topo }));
    arestas.set(re.id, { pts, d: caminho(pts), len: comprimento(pts), rotulo: null });
  }
  const caixas = [...pos.values()];
  for (const e of modelo.arestas) {
    const g = arestas.get(e.id);
    if (!g || !e.rotulo) continue;
    // candidatos: meio de cada trecho, do mais longo para o mais curto; fica o primeiro que não encosta em card nem em outro rótulo
    const trechos = g.pts.slice(1).map((p, i) => ({ a: g.pts[i], b: p, len: Math.hypot(p.x - g.pts[i].x, p.y - g.pts[i].y) })).sort((x, y) => y.len - x.len);
    const tentar = (inteiro) => {
      for (const t of trechos) {
        const horizontal = Math.abs(t.a.y - t.b.y) < 0.5;
        const teto = horizontal ? Math.max(48, t.len - 28) : 170;
        if (inteiro && larguraTexto(e.rotulo, 12, 500) > teto) continue;
        const texto = cortar(e.rotulo, teto, 12, 500);
        const w = larguraTexto(texto, 12, 500) + 14, h = 18;
        if (!horizontal && t.len < h + 16) continue;
        const r = { x: (t.a.x + t.b.x) / 2 - w / 2, y: (t.a.y + t.b.y) / 2 - h / 2, w, h, text: texto };
        const bate = (o) => r.x < o.x + o.w + 4 && o.x < r.x + r.w + 4 && r.y < o.y + o.h + 2 && o.y < r.y + r.h + 2;
        if (caixas.some(bate)) continue;
        g.rotulo = r; caixas.push(r); return true;
      }
      return false;
    };
    tentar(true) || tentar(false);
  }
  const violacoes = [];
  for (const e of modelo.arestas) {
    const g = arestas.get(e.id);
    if (!g) { violacoes.push(`aresta ${e.id}: o layout não devolveu rota`); continue; }
    if (e.rotulo && !g.rotulo) avisos.push(`aresta ${e.id}: sem espaço para o rótulo "${e.rotulo}" (omitido)`);
    for (const n of modelo.nos) {
      if (n.id === e.de || n.id === e.para) continue;
      for (let i = 1; i < g.pts.length; i++) if (cruza(g.pts[i - 1], g.pts[i], pos.get(n.id))) { violacoes.push(`aresta ${e.id} atravessa o card ${n.id}`); break; }
    }
  }
  const ids = modelo.nos.map((n) => n.id);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = pos.get(ids[i]), b = pos.get(ids[j]);
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) violacoes.push(`cards sobrepostos: ${ids[i]} e ${ids[j]}`);
  }

  // ---------- cenários (animação) ----------
  const porId = new Map(modelo.arestas.map((e) => [e.id, e]));
  const nomeNo = new Map(modelo.nos.map((n) => [n.id, n.nome]));
  const anims = [];            // { id, aresta, begin, dur, fimDoCenario }
  const chegadas = new Map();  // nó -> [begin do pulso]
  const cenarios = [];         // { nome, rota, primeiro, ultimo, t0, t1 }
  let tempos = [];             // linha do tempo absoluta da primeira volta, para os quadros
  if (vivo) {
    let k = 0, relogio = 0.5, fimAnterior = null;
    const todos = modelo.flows.map((f) => f.passos.map((p) => (Array.isArray(p) ? p : [p])));
    const durDe = (id) => Math.max(0.35, arestas.get(id).len / (VEL * velocidade));
    modelo.flows.forEach((f, fi) => {
      const grupos = todos[fi];
      const t0 = relogio;
      let refAnterior = null, primeiro = null, daqui = [];
      grupos.forEach((grupo, gi) => {
        const feitos = grupo.map((aid) => ({ id: `m${++k}`, aresta: aid, dur: durDe(aid) }));
        const begin = gi === 0 ? (fi === 0 ? '0.5s;__ULTIMO__.end+1.1s' : `${fimAnterior}.end+1.1s`) : `${refAnterior}.end+0.25s`;
        if (gi > 0) relogio += 0.25;
        const maisLongo = feitos.reduce((a, b) => (b.dur > a.dur ? b : a));
        for (const m of feitos) {
          m.begin = begin; daqui.push(m);
          const alvo = porId.get(m.aresta).para;
          if (!chegadas.has(alvo)) chegadas.set(alvo, []);
          chegadas.get(alvo).push(`${m.id}.end`);
          tempos.push({ cenario: fi, t: relogio + m.dur / 2 });
        }
        if (gi === 0) {
          primeiro = feitos[0].id;
          const origem = porId.get(feitos[0].aresta).de;
          if (!chegadas.has(origem)) chegadas.set(origem, []);
          chegadas.get(origem).push(`${feitos[0].id}.begin`);
        }
        relogio += maisLongo.dur;
        refAnterior = maisLongo.id;
      });
      for (const m of daqui) m.fim = refAnterior;
      anims.push(...daqui);
      const rota = [nomeNo.get(porId.get(grupos[0][0]).de), ...grupos.map((g) => g.map((a) => nomeNo.get(porId.get(a).para)).join(' + '))];
      cenarios.push({ nome: f.nome, rota, primeiro, ultimo: refAnterior, t0, t1: relogio });
      fimAnterior = refAnterior;
      relogio += 1.1;
    });
    for (const m of anims) m.begin = m.begin.replace('__ULTIMO__', fimAnterior);
  }

  // ---------- legenda ----------
  const tiposUsados = [...new Set(modelo.arestas.map((e) => e.tipo || 'neutra'))];
  const temRetorno = modelo.arestas.some((e) => e.retorno), temProposto = modelo.nos.some((n) => n.proposto) || modelo.arestas.some((e) => e.proposto);
  const baseY = topo + res.height + 44;
  const linhasCen = cenarios.length;
  const largura = Math.max(res.width + 2 * MARGEM, 820);
  const altura = baseY + 30 + (linhasCen ? 14 + linhasCen * 22 : 0) + MARGEM - 14;

  // ---------- SVG ----------
  const o = [];
  const cor = (e) => T.k[e.tipo || 'neutra'];
  const corNo = (n) => T.n[n.tipo || 'outro'];
  o.push(`<svg viewBox="0 0 ${n1(largura)} ${n1(altura)}" width="100%" style="max-width:${n1(largura)}px;height:auto;display:block;margin:0 auto" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t d" font-family="Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif">`);
  o.push(`<title id="t">${esc(modelo.titulo)}</title>`);
  o.push(`<metadata id="ude-modelo" data-gerador="universal-diagram-engineering">${JSON.stringify(modelo).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</metadata>`);
  o.push(`<desc id="d">${esc(modelo.subtitulo || modelo.titulo)}${cenarios.length ? ' Cenários: ' + esc(cenarios.map((c) => c.nome).join('; ')) + '.' : ''}</desc>`);
  o.push('<!-- gerado por universal-diagram-engineering/scripts/gerar.mjs · visual derivado do floorplan (MIT) (c) 2026 Hayden Smith -->');
  o.push(`<style>
  .titulo{fill:${T.text};font-size:22px;font-weight:700;letter-spacing:-.02em}
  .subt{fill:${T.text2};font-size:13px}
  .card{fill:${T.surface};${T.cardStroke ? `stroke:${T.cardStroke};stroke-width:1;` : ''}filter:${T.sombra}}
  .ext{fill:none;stroke:rgba(${T.ink},${T.extOp});stroke-width:1.5}
  .prop{stroke-dasharray:6 5}
  .nome{fill:${T.text};font-size:15px;font-weight:600;letter-spacing:-.015em}
  .desc{fill:${T.text2};font-size:13px}
  .meta{fill:${T.text3};font-size:11.5px}
  .trace{fill:none;stroke-width:1.3;stroke-opacity:.5;stroke-linecap:round;stroke-linejoin:round}
  .ret{stroke-dasharray:6 6}
  .flow{fill:none;stroke-width:2;stroke-dasharray:2 10;stroke-linecap:round;animation:dash 1.1s linear infinite}
  @keyframes dash{to{stroke-dashoffset:-24}}
  .port{fill:${T.bg};stroke-width:1.5}
  .token{fill:${T.token};filter:drop-shadow(0 0 6px rgba(${T.ink},.8))}
  .rot{font-size:12px;font-weight:500}
  .leg{fill:${T.text2};font-size:12px;font-weight:500}
  .cen{fill:${T.text2};font-size:12.5px}
  .cen b,.cen .n{fill:${T.text};font-weight:600}
  @media (prefers-reduced-motion:reduce){.flow{animation:none}.token{display:none}}
</style>`);
  o.push(`<defs><pattern id="grade" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="${T.grid}"/></pattern></defs>`);
  o.push(`<rect width="100%" height="100%" fill="${T.bg}"/><rect width="100%" height="100%" fill="url(#grade)"/>`);
  o.push(`<text class="titulo" x="${MARGEM}" y="${MARGEM + 18}">${esc(modelo.titulo)}</text>`);
  subt.forEach((l, i) => o.push(`<text class="subt" x="${MARGEM}" y="${MARGEM + 46 + i * 19}">${esc(l)}</text>`));

  // arestas (traço + flow)
  o.push('<g id="arestas">');
  for (const e of modelo.arestas) {
    const g = arestas.get(e.id); if (!g) continue;
    o.push(`<g stroke="${cor(e)}"><path id="a-${e.id}" class="trace${e.retorno || e.proposto ? ' ret' : ''}" d="${g.d}"/>`);
    if (vivo) {
      const usos = anims.filter((m) => m.aresta === e.id);
      if (usos.length) o.push(`<path class="flow" opacity="0" d="${g.d}">${usos.map((m) => `<set attributeName="opacity" to=".95" begin="${m.id}.begin" end="${m.fim}.end+0.5s"/>`).join('')}</path>`);
    }
    o.push('</g>');
  }
  o.push('</g>');

  // cards
  o.push('<g id="cards">');
  for (const n of modelo.nos) {
    const p = pos.get(n.id), m = medidas.get(n.id), c = corNo(n), ext = n.tipo === 'externo';
    o.push(`<g id="n-${n.id}">`);
    o.push(`<rect class="${ext ? 'ext' : 'card'}${n.proposto ? ' prop' : ''}" x="${n1(p.x)}" y="${n1(p.y)}" width="${p.w}" height="${n1(p.h)}" rx="${RAIO}"${n.proposto && !ext ? ` stroke="${T.text3}" stroke-width="1"` : ''}/>`);
    const ix = p.x + PAD_X, iy = p.y + PAD_Y;
    o.push(`<rect x="${n1(ix)}" y="${n1(iy)}" width="30" height="30" rx="10" fill="${c}" fill-opacity=".13"/>`);
    o.push(`<path transform="translate(${n1(ix)},${n1(iy)})" d="${ICONES[n.tipo] || ICONES.outro}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`);
    o.push(`<text class="nome" x="${n1(ix + 40)}" y="${n1(iy + 20)}">${esc(m.titulo)}</text>`);
    m.linhas.forEach((l, i) => o.push(`<text class="desc" x="${n1(ix)}" y="${n1(iy + 30 + 9 + 14 + i * 19)}">${esc(l)}</text>`));
    if (n.rodape) {
      const w = larguraTexto(n.rodape, 11.5, 400) + 16, ry = p.y + p.h - PAD_Y - 21;
      o.push(`<rect x="${n1(ix)}" y="${n1(ry)}" width="${n1(w)}" height="21" rx="10.5" fill="rgb(${T.ink})" fill-opacity=".05"/><text class="meta" x="${n1(ix + 8)}" y="${n1(ry + 14.5)}">${esc(n.rodape)}</text>`);
    }
    if (vivo && chegadas.has(n.id)) {
      o.push(`<rect x="${n1(p.x)}" y="${n1(p.y)}" width="${p.w}" height="${n1(p.h)}" rx="${RAIO}" fill="none" stroke="${c}" stroke-width="1.5" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="0.7s" begin="${chegadas.get(n.id).join(';')}"/></rect>`);
    }
    o.push('</g>');
  }
  o.push('</g>');

  // rótulos, portas e setas de retorno
  o.push('<g id="portas">');
  for (const e of modelo.arestas) {
    const g = arestas.get(e.id); if (!g) continue;
    const a = g.pts[0], z = g.pts[g.pts.length - 1], y = g.pts[g.pts.length - 2];
    if (g.rotulo) {
      const r = g.rotulo;
      o.push(`<rect x="${n1(r.x)}" y="${n1(r.y)}" width="${n1(r.w)}" height="${r.h}" rx="6" fill="${T.bg}"/><text class="rot" x="${n1(r.x + r.w / 2)}" y="${n1(r.y + 13)}" text-anchor="middle" fill="${cor(e)}">${esc(r.text)}</text>`);
    }
    o.push(`<g stroke="${cor(e)}"><circle class="port" cx="${n1(a.x)}" cy="${n1(a.y)}" r="3.4"/><circle class="port" cx="${n1(z.x)}" cy="${n1(z.y)}" r="3.4"/></g>`);
    const contra = direcao === 'RIGHT' ? z.x < a.x - 1 : z.y < a.y - 1; // corre contra o sentido de leitura
    if (e.retorno || contra) {
      const ang = (Math.atan2(z.y - y.y, z.x - y.x) * 180) / Math.PI;
      o.push(`<path d="M-13,-4 L-6,0 L-13,4" fill="none" stroke="${cor(e)}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(${n1(z.x)},${n1(z.y)}) rotate(${n1(ang)})"/>`);
    }
  }
  o.push('</g>');

  // pontos que viajam
  if (vivo) {
    o.push('<g id="requisicao">');
    for (const m of anims) o.push(`<circle class="token" r="3.4" opacity="0"><set attributeName="opacity" to="1" begin="${m.id}.begin" end="${m.id}.end"/><animateMotion id="${m.id}" dur="${m.dur.toFixed(2)}s" begin="${m.begin}" calcMode="linear"><mpath href="#a-${m.aresta}"/></animateMotion></circle>`);
    o.push('</g>');
  }

  // legenda
  o.push('<g id="legenda">');
  o.push(`<line x1="${MARGEM}" y1="${n1(baseY - 16)}" x2="${n1(largura - MARGEM)}" y2="${n1(baseY - 16)}" stroke="rgb(${T.ink})" stroke-opacity=".08"/>`);
  let lx = MARGEM;
  const item = (desenho, texto) => { o.push(desenho(lx)); o.push(`<text class="leg" x="${n1(lx + 38)}" y="${n1(baseY + 8)}">${esc(texto)}</text>`); lx += 38 + larguraTexto(texto, 12, 500) + 28; };
  for (const t of tiposUsados) item((x) => `<g stroke="${T.k[t]}"><path class="trace" style="stroke-opacity:.9" d="M${x},${baseY + 4} L${x + 28},${baseY + 4}"/><circle class="port" cx="${x}" cy="${baseY + 4}" r="3.4"/><circle class="port" cx="${x + 28}" cy="${baseY + 4}" r="3.4"/></g>`, ROTULO_ARESTA[t] || t);
  if (temRetorno) item((x) => `<path class="trace ret" style="stroke-opacity:.9" stroke="${T.text3}" d="M${x},${baseY + 4} L${x + 28},${baseY + 4}"/>`, 'retorno');
  if (temProposto) item((x) => `<rect x="${x}" y="${baseY - 4}" width="28" height="16" rx="5" fill="none" stroke="${T.text3}" stroke-dasharray="4 3"/>`, 'proposto');
  if (modelo.nos.some((n) => n.tipo === 'externo')) item((x) => `<rect x="${x}" y="${baseY - 4}" width="28" height="16" rx="5" fill="none" stroke="rgba(${T.ink},.3)" stroke-width="1.5"/>`, 'externo');
  cenarios.forEach((c, i) => {
    const y = baseY + 44 + i * 22;
    const txt = `${i + 1}. ${c.nome}:  ${c.rota.join('  →  ')}`;
    o.push(`<text class="cen" x="${MARGEM}" y="${n1(y)}" opacity=".55"><tspan class="n">${esc(`${i + 1}. ${c.nome}`)}</tspan><tspan>${esc(':  ' + cortar(c.rota.join('  →  '), largura - 2 * MARGEM - larguraTexto(`${i + 1}. ${c.nome}:  `, 12.5, 600), 12.5, 400))}</tspan><set attributeName="opacity" to="1" begin="${c.primeiro}.begin" end="${c.ultimo}.end+0.5s"/></text>`);
    void txt;
  });
  o.push('</g>');
  o.push('</svg>');
  const svg = o.join('\n') + '\n';

  // ---------- escrita ----------
  const nome = args.nome || basename(args.entrada).replace(/\.diagram\.json$|\.json$|\.svg$/, '') || slug(modelo.titulo);
  const dir = resolve(args.saida || dirname(args.entrada));
  mkdirSync(dir, { recursive: true });
  const arqSvg = join(dir, `${nome}.svg`);
  writeFileSync(arqSvg, svg);
  const arquivos = [arqSvg];
  const arqModelo = join(dir, `${nome}.diagram.json`);
  if (resolve(args.entrada) !== arqModelo) { writeFileSync(arqModelo, JSON.stringify(modelo, null, 2) + '\n'); arquivos.push(arqModelo); }

  // ---------- quadros para inspeção (em pasta temporária, nunca no projeto) ----------
  let quadros = [], notaQuadros;
  if (args.quadros) {
    const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((c) => c && existsSync(c));
    if (!chrome) notaQuadros = 'Chrome/Chromium não encontrado: animação não verificada visualmente (defina CHROME=/caminho/do/chrome).';
    else {
      const tmp = mkdtempSync(join(tmpdir(), 'ude-quadros-'));
      const instantes = vivo ? cenarios.flatMap((c, i) => { const ts = tempos.filter((t) => t.cenario === i).map((t) => t.t); return [ts[0], ts[ts.length - 1]]; }) : [0.3];
      const unicos = [...new Set(instantes.map((t) => Math.round(t * 1000)))].slice(0, 8);
      for (const ms of unicos) {
        const png = join(tmp, `${nome}.t${ms}.png`);
        try {
          execFileSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--window-size=${Math.ceil(largura)},${Math.ceil(altura)}`, `--virtual-time-budget=${ms}`, `--screenshot=${png}`, pathToFileURL(arqSvg).href], { stdio: 'ignore', timeout: 60000 });
          if (existsSync(png)) quadros.push(png);
        } catch { /* segue para o próximo instante */ }
      }
      if (!quadros.length) notaQuadros = 'Chrome encontrado, mas nenhum quadro foi capturado.';
    }
  }

  // ---------- abrir no navegador (opcional) ----------
  let aberto;
  if (args.abrir) aberto = abrirNoNavegador(arqSvg);

  sair({
    ok: violacoes.length === 0, arquivos, ...(aberto ? { aberto } : {}), tema: temaNome, vivo,
    direcao: direcao === 'RIGHT' ? 'direita' : 'baixo',
    tamanho: { largura: n1(largura), altura: n1(altura), nos: modelo.nos.length, arestas: modelo.arestas.length, cenarios: cenarios.length },
    cenarios: cenarios.map((c) => ({ nome: c.nome, de: +c.t0.toFixed(2), ate: +c.t1.toFixed(2) })),
    avisos, violacoes, quadros, ...(notaQuadros ? { notaQuadros } : {}),
  }, violacoes.length ? 2 : 0);
}

main().catch((e) => sair({ ok: false, erros: [String(e && e.stack || e)] }, 1));
