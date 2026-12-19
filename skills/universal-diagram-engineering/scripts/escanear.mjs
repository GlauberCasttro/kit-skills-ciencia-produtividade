#!/usr/bin/env node
// Engenharia reversa: varre um repositório e monta o grafo de ligação entre componentes.
// Determinístico e sem dependências: lê manifestos, imports e docker-compose; não executa o código do projeto.
// Genérico: não é preso a uma linguagem. Cada ecossistema entra por dois caminhos, imports e manifesto.
//
// Uso: node scripts/escanear.mjs <raiz-do-repo> [--saida graph.json] [--esqueleto NN-slug.diagram.json]
//                                 [--nivel N] [--max-nos 18] [--incluir-testes]
// graph.json: unidades (componentes), ligacoes (com evidência arquivo:linha), externos e sinais.
// O esqueleto é um diagram.json pronto para o gerar.mjs, com descrições em branco para o modelo preencher
// depois de LER o código. O grafo diz o que liga com o quê; ele não sabe o que cada componente faz.

import { readdirSync, readFileSync, statSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, relative, dirname, basename, extname, resolve, sep, posix } from 'node:path';

const IGNORAR = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', 'target', '.venv', 'venv', 'env', '__pycache__', '.next', '.nuxt', 'vendor', 'coverage', '.gradle', '.idea', '.vscode', '.vs', 'Pods', '.dart_tool', 'floorplan', '.cache', '.superpowers', '.specify']);
const LING = { '.ts': 'ts', '.tsx': 'ts', '.mts': 'ts', '.js': 'js', '.jsx': 'js', '.mjs': 'js', '.cjs': 'js', '.py': 'py', '.cs': 'cs', '.kt': 'kt', '.kts': 'kt', '.java': 'java', '.go': 'go', '.rs': 'rs', '.php': 'php', '.rb': 'rb', '.dart': 'dart', '.c': 'c', '.h': 'c', '.cc': 'c', '.cpp': 'c', '.hpp': 'c', '.swift': 'swift' };
const MANIFESTOS = [/\.csproj$/, /^package\.json$/, /^pyproject\.toml$/, /^setup\.py$/, /^Cargo\.toml$/, /^go\.mod$/, /^build\.gradle(\.kts)?$/, /^pom\.xml$/, /^pubspec\.yaml$/, /^composer\.json$/, /\.gemspec$/, /^Package\.swift$/];
const PY_STD = new Set('os sys re json time datetime typing pathlib collections itertools functools math random logging subprocess asyncio dataclasses enum abc io uuid hashlib base64 copy shutil tempfile unittest argparse contextlib decimal fractions statistics string textwrap threading multiprocessing queue socket ssl http urllib email csv sqlite3 pickle struct traceback warnings inspect importlib types operator heapq bisect glob fnmatch platform signal secrets zlib gzip zipfile tarfile configparser pprint concurrent __future__ typing_extensions'.split(' '));
const PLATAFORMA = /^(java|javax|kotlin|kotlinx|android|androidx|System|Microsoft)\b/;

function args(argv) {
  const a = { raiz: null, saida: null, esqueleto: null, nivel: 0, maxNos: 18, testes: false };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === '--saida') a.saida = argv[++i];
    else if (v === '--esqueleto') a.esqueleto = argv[++i];
    else if (v === '--nivel') a.nivel = Number(argv[++i]);
    else if (v === '--max-nos') a.maxNos = Number(argv[++i]);
    else if (v === '--incluir-testes') a.testes = true;
    else if (!a.raiz) a.raiz = v;
  }
  return a;
}
const A = args(process.argv.slice(2));
if (!A.raiz || !existsSync(A.raiz)) { console.log(JSON.stringify({ ok: false, erros: ['uso: node scripts/escanear.mjs <raiz-do-repo> [--saida graph.json] [--esqueleto x.diagram.json] [--nivel N] [--max-nos 18] [--incluir-testes]'] })); process.exit(1); }
const RAIZ = resolve(A.raiz);
const rel = (p) => relative(RAIZ, p).split(sep).join('/');

// ---------- 1. arquivos ----------
const arquivos = [], manifestos = [], settingsGradle = [], composes = [];
(function andar(dir, prof) {
  if (prof > 12) return;
  let itens; try { itens = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const it of itens) {
    if (it.name.startsWith('.') && it.name !== '.') { if (it.isDirectory()) continue; }
    const p = join(dir, it.name);
    if (it.isDirectory()) { if (!IGNORAR.has(it.name)) andar(p, prof + 1); continue; }
    if (MANIFESTOS.some((m) => m.test(it.name))) manifestos.push(rel(p));
    if (/^settings\.gradle(\.kts)?$/.test(it.name)) settingsGradle.push(posix.dirname(rel(p)));
    if (/^(docker-)?compose(\.[\w-]+)?\.ya?ml$/.test(it.name)) composes.push(rel(p));
    const ling = /\.gradle\.kts$/.test(it.name) ? null : LING[extname(it.name)];
    if (!ling) continue;
    try { if (statSync(p).size > 1_000_000) continue; } catch { continue; }
    arquivos.push({ p: rel(p), ling });
  }
})(RAIZ, 0);
if (!arquivos.length) { console.log(JSON.stringify({ ok: false, erros: ['nenhum arquivo de código reconhecido (ts, js, py, cs, kt, java, go, rs, php, rb, dart, c/c++, swift)'] })); process.exit(1); }

// ---------- 2. unidades ----------
const ehTeste = (p) => /(^|\/)(tests?|__tests__|spec|specs|e2e)(\/|$)|\.(test|spec)\.[a-z]+$|Tests?\.(cs|kt|java)$|(^|\/)test_[^/]+\.py$/i.test(p);
const dirsManifesto = [...new Set(manifestos.map((m) => posix.dirname(m)).filter((d) => d !== '.'))].sort((a, b) => b.length - a.length);
const porManifesto = dirsManifesto.length >= 2;
// raiz comum do código, para agrupar por pasta quando não há manifestos por componente
const partes = arquivos.map((f) => f.p.split('/').slice(0, -1));
let comum = partes[0] || [];
for (const q of partes) { let i = 0; while (i < comum.length && comum[i] === q[i]) i++; comum = comum.slice(0, i); }
function unidadePorPasta(p, nivel) {
  const seg = p.split('/').slice(0, -1).slice(comum.length);
  if (!seg.length) return comum.length ? comum.join('/') : '(raiz)';
  return [...comum, ...seg.slice(0, nivel)].join('/');
}
let nivel = A.nivel || 1;
if (!porManifesto && !A.nivel) {
  const conta = (n) => new Set(arquivos.map((f) => unidadePorPasta(f.p, n))).size;
  while (nivel < 4 && conta(nivel) < 4 && conta(nivel + 1) > conta(nivel)) nivel++;
}
const unidadeDe = (p) => {
  if (porManifesto && !A.nivel) { const d = dirsManifesto.find((d) => p === d || p.startsWith(d + '/')); if (d) return d; }
  return unidadePorPasta(p, nivel);
};
const unidades = new Map();
const U = (caminho) => {
  if (!unidades.has(caminho)) unidades.set(caminho, { id: '', nome: basename(caminho), caminho, arquivos: 0, linhas: 0, linguagens: {}, teste: false, sinais: { rotas: 0, banco: 0, fila: 0, http_saida: 0, exemplos: [] } });
  return unidades.get(caminho);
};
function nomeDoManifesto(dir) {
  const m = manifestos.find((x) => posix.dirname(x) === dir);
  if (!m) return null;
  try {
    const txt = readFileSync(join(RAIZ, m), 'utf8');
    if (m.endsWith('.csproj')) return basename(m, '.csproj');
    if (m.endsWith('package.json')) return JSON.parse(txt).name || null;
    if (m.endsWith('Cargo.toml') || m.endsWith('pyproject.toml')) return (txt.match(/^\s*name\s*=\s*["']([^"']+)["']/m) || [])[1] || null;
    if (m.endsWith('go.mod')) return (txt.match(/^module\s+(\S+)/m) || [])[1] || null;
    if (m.endsWith('pubspec.yaml')) return (txt.match(/^name:\s*(\S+)/m) || [])[1] || null;
    if (m.endsWith('composer.json')) return JSON.parse(txt).name || null;
    if (m.endsWith('pom.xml')) return (txt.replace(/<parent>[\s\S]*?<\/parent>/, '').match(/<artifactId>([^<]+)<\/artifactId>/) || [])[1] || null;
  } catch { /* segue */ }
  return null;
}

// ---------- 3. leitura dos arquivos ----------
const conteudo = new Map();
const nsParaUnidade = new Map();   // namespace/package -> Set(unidade)
const modPy = new Map();           // caminho pontuado -> arquivo
const pkgJs = new Map();           // nome do package.json -> unidade
let modGo = null;
for (const d of dirsManifesto) { const n = nomeDoManifesto(d); if (n) { pkgJs.set(n, d); } }
try { modGo = (readFileSync(join(RAIZ, 'go.mod'), 'utf8').match(/^module\s+(\S+)/m) || [])[1]; } catch { /* sem go.mod */ }
const SINAIS = [
  ['rotas', /\[(Http(Get|Post|Put|Delete|Patch)|Route)\b|\.Map(Get|Post|Put|Delete)\(|@(Get|Post|Put|Delete|Patch|Request)Mapping|@(app|router|bp)\.(get|post|put|delete|patch|route)\(|\b(app|router)\.(get|post|put|delete|patch)\(\s*['"`]\/|@(Get|Post|Put|Delete|Patch)\(/],
  ['banco', /\bDbContext\b|\bDbSet<|\bIMongoCollection\b|\bmongoose\.|\bsqlalchemy\b|\bprisma\.|\bSqlConnection\b|\bcreate_engine\(|@Entity\b|@Dao\b|\bRoomDatabase\b|\bsqlx::|\bgorm\./],
  ['fila', /\bIModel\b.*Basic(Publish|Consume)|\bBasicPublish\(|\bMassTransit\b|\bIConsumer<|\bKafka(Producer|Consumer)\b|\bProducerBuilder<|\bamqplib\b|\bpika\.|\bcelery\b|\bkafkajs\b|\bServiceBus(Client|Sender)\b|\bSqsClient\b/],
  ['http_saida', /\bHttpClient\b|\bIHttpClientFactory\b|\baxios\b|\bfetch\(\s*['"`]https?:|\brequests\.(get|post|put|delete)\(|\bhttpx\.|\bRetrofit\b|\bOkHttpClient\b|\breqwest::/],
];
for (const f of arquivos) {
  let txt; try { txt = readFileSync(join(RAIZ, f.p), 'utf8'); } catch { continue; }
  const teste = ehTeste(f.p);
  if (teste && !A.testes) continue;
  conteudo.set(f.p, txt);
  const u = U(unidadeDe(f.p));
  u.arquivos++; u.linhas += txt.split('\n').length; u.linguagens[f.ling] = (u.linguagens[f.ling] || 0) + 1;
  if (teste) u.teste = true;
  for (const [nome, re] of SINAIS) if (re.test(txt)) { u.sinais[nome]++; if (u.sinais.exemplos.length < 6) u.sinais.exemplos.push(`${nome}: ${f.p}`); }
  if (f.ling === 'cs') for (const m of txt.matchAll(/^\s*namespace\s+([\w.]+)/gm)) { if (!nsParaUnidade.has(m[1])) nsParaUnidade.set(m[1], new Set()); nsParaUnidade.get(m[1]).add(u.caminho); }
  if (f.ling === 'kt' || f.ling === 'java') { const m = txt.match(/^\s*package\s+([\w.]+)/m); if (m) { if (!nsParaUnidade.has(m[1])) nsParaUnidade.set(m[1], new Set()); nsParaUnidade.get(m[1]).add(u.caminho); } }
  if (f.ling === 'php') { const m = txt.match(/^\s*namespace\s+([\w\\]+)\s*[;{]/m); if (m) { const k = m[1].replace(/\\/g, '.'); if (!nsParaUnidade.has(k)) nsParaUnidade.set(k, new Set()); nsParaUnidade.get(k).add(u.caminho); } }
  if (f.ling === 'py') { const semExt = f.p.replace(/\.py$/, '').replace(/\/__init__$/, ''); const seg = semExt.split('/'); for (let i = 0; i < seg.length; i++) { const k = seg.slice(i).join('.'); if (!modPy.has(k)) modPy.set(k, f.p); } }
}
const temArquivo = new Set(conteudo.keys());

// ---------- 4. ligações ----------
const ligacoes = new Map(), externos = new Map();
function ligar(deArq, paraUnidade, linha, tipo = 'importa') {
  const de = unidadeDe(deArq);
  if (!paraUnidade || de === paraUnidade || !unidades.has(paraUnidade)) return;
  const k = `${de}\u0000${paraUnidade}`;
  if (!ligacoes.has(k)) ligacoes.set(k, { de, para: paraUnidade, peso: 0, tipo, evidencias: [] });
  const l = ligacoes.get(k); l.peso++;
  if (l.evidencias.length < 5) l.evidencias.push(`${deArq}:${linha}`);
}
function externo(deArq, nome) {
  if (!nome) return;
  if (!externos.has(nome)) externos.set(nome, { nome, peso: 0, usado_por: new Set() });
  const e = externos.get(nome); e.peso++; e.usado_por.add(unidadeDe(deArq));
}
const linhaDe = (txt, idx) => txt.slice(0, idx).split('\n').length;
function resolverJs(deArq, alvo) {
  const base = posix.normalize(posix.join(posix.dirname(deArq), alvo));
  const cand = [base, ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'].map((e) => base + e), ...['.ts', '.tsx', '.js', '.jsx', '.mjs'].map((e) => `${base}/index${e}`), base.replace(/\.(js|mjs)$/, '.ts'), base.replace(/\.(js|mjs)$/, '.tsx')];
  return cand.find((c) => temArquivo.has(c));
}
function maiorPrefixo(mapa, nome) {
  const seg = nome.split('.');
  for (let i = seg.length; i > 0; i--) { const k = seg.slice(0, i).join('.'); if (mapa.has(k)) return mapa.get(k); }
  return null;
}
for (const [p, txt] of conteudo) {
  const ling = LING[extname(p)];
  if (ling === 'ts' || ling === 'js') {
    for (const m of txt.matchAll(/(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|(?:require|import)\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const alvo = m[1] || m[2] || m[3], ln = linhaDe(txt, m.index);
      if (alvo.startsWith('.')) { const arq = resolverJs(p, alvo); if (arq) ligar(p, unidadeDe(arq), ln); }
      else if (alvo.startsWith('node:')) continue;
      else { const pkg = alvo.startsWith('@') ? alvo.split('/').slice(0, 2).join('/') : alvo.split('/')[0]; if (pkgJs.has(pkg)) ligar(p, pkgJs.get(pkg), ln); else externo(p, pkg); }
    }
  } else if (ling === 'py') {
    for (const m of txt.matchAll(/^[ \t]*(?:from\s+(\.*[\w.]*)\s+import\s+([\w*, \t()]+)|import\s+([\w., \t]+))/gm)) {
      const ln = linhaDe(txt, m.index);
      const nomes = m[1] !== undefined ? [m[1]] : m[3].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]);
      for (let nome of nomes) {
        if (!nome) continue;
        if (nome.startsWith('.')) { // relativo
          const sobe = nome.match(/^\.+/)[0].length, resto = nome.slice(sobe);
          const baseDir = p.split('/').slice(0, -sobe).join('/');
          const alvo = [baseDir, ...resto.split('.').filter(Boolean)].filter(Boolean).join('/');
          const arq = [alvo + '.py', alvo + '/__init__.py'].find((c) => temArquivo.has(c));
          if (arq) ligar(p, unidadeDe(arq), ln);
          continue;
        }
        const seg = nome.split('.'); let arq = null;
        for (let i = seg.length; i > 0 && !arq; i--) arq = modPy.get(seg.slice(0, i).join('.'));
        if (arq) ligar(p, unidadeDe(arq), ln); else if (!PY_STD.has(seg[0])) externo(p, seg[0]);
      }
    }
  } else if (ling === 'cs' || ling === 'kt' || ling === 'java') {
    const re = ling === 'cs' ? /^\s*(?:global\s+)?using\s+(?:static\s+)?([\w.]+)\s*;/gm : /^\s*import\s+(?:static\s+)?([\w.]+)/gm;
    for (const m of txt.matchAll(re)) {
      const alvo = maiorPrefixo(nsParaUnidade, m[1]), ln = linhaDe(txt, m.index);
      if (alvo) for (const u of alvo) ligar(p, u, ln);
      else if (!PLATAFORMA.test(m[1])) externo(p, m[1].split('.').slice(0, ling === 'cs' ? 1 : 2).join('.'));
    }
  } else if (ling === 'php') {
    for (const m of txt.matchAll(/^\s*use\s+(?:function\s+|const\s+)?([\w\\]+)/gm)) {
      const nome = m[1].replace(/^\\/, '').replace(/\\/g, '.'), alvo = maiorPrefixo(nsParaUnidade, nome), ln = linhaDe(txt, m.index);
      if (alvo) for (const u of alvo) ligar(p, u, ln); else externo(p, nome.split('.').slice(0, 2).join('/'));
    }
  } else if (ling === 'rb') {
    for (const m of txt.matchAll(/^\s*require(_relative)?\s+['"]([^'"]+)['"]/gm)) {
      const ln = linhaDe(txt, m.index);
      if (m[1] || m[2].startsWith('.')) { const b = posix.normalize(posix.join(posix.dirname(p), m[2])); const arq = [b, b + '.rb'].find((c) => temArquivo.has(c)); if (arq) ligar(p, unidadeDe(arq), ln); }
      else { const arq = [...temArquivo].find((a) => a.endsWith(`/lib/${m[2]}.rb`)); if (arq) ligar(p, unidadeDe(arq), ln); else externo(p, m[2].split('/')[0]); }
    }
  } else if (ling === 'dart') {
    for (const m of txt.matchAll(/^\s*(?:import|export)\s+['"]([^'"]+)['"]/gm)) {
      const ln = linhaDe(txt, m.index), alvo = m[1];
      if (alvo.startsWith('dart:')) continue;
      if (alvo.startsWith('package:')) { const [pkg, ...resto] = alvo.slice(8).split('/'); if (pkgJs.has(pkg)) { const arq = `${pkgJs.get(pkg)}/lib/${resto.join('/')}`; ligar(p, temArquivo.has(arq) ? unidadeDe(arq) : pkgJs.get(pkg), ln); } else externo(p, pkg); }
      else { const arq = posix.normalize(posix.join(posix.dirname(p), alvo)); if (temArquivo.has(arq)) ligar(p, unidadeDe(arq), ln); }
    }
  } else if (ling === 'c') {
    for (const m of txt.matchAll(/^\s*#\s*include\s+"([^"]+)"/gm)) {
      const ln = linhaDe(txt, m.index), local = posix.normalize(posix.join(posix.dirname(p), m[1]));
      let arq = temArquivo.has(local) ? local : null;
      if (!arq) { const c = [...temArquivo].filter((a) => a === m[1] || a.endsWith('/' + m[1])); if (c.length === 1) arq = c[0]; }
      if (arq) ligar(p, unidadeDe(arq), ln);
    }
  } else if (ling === 'go') {
    for (const m of txt.matchAll(/^\s*(?:import\s+)?(?:\w+\s+)?"([^"]+)"/gm)) {
      const ln = linhaDe(txt, m.index);
      if (modGo && m[1].startsWith(modGo + '/')) { const dir = m[1].slice(modGo.length + 1); const arq = [...temArquivo].find((a) => posix.dirname(a) === dir); if (arq) ligar(p, unidadeDe(arq), ln); }
      else if (m[1].includes('.')) externo(p, m[1].split('/').slice(0, 3).join('/'));
    }
  } else if (ling === 'rs') {
    for (const m of txt.matchAll(/^\s*(?:pub\s+)?use\s+(crate|super|[a-z_][\w]*)::([\w:]+)/gm)) {
      const ln = linhaDe(txt, m.index);
      if (m[1] === 'crate') { const raizCrate = p.includes('/src/') ? p.slice(0, p.indexOf('/src/') + 4) : 'src'; const seg = m[2].split('::'); let arq = null; for (let i = seg.length; i > 0 && !arq; i--) { const b = `${raizCrate}/${seg.slice(0, i).join('/')}`; arq = [b + '.rs', b + '/mod.rs'].find((c) => temArquivo.has(c)); } if (arq) ligar(p, unidadeDe(arq), ln); }
      else if (m[1] !== 'super' && m[1] !== 'std' && m[1] !== 'core' && m[1] !== 'alloc') externo(p, m[1]);
    }
  }
}
// referências de projeto do .NET e dependências declaradas
for (const m of manifestos.filter((x) => x.endsWith('.csproj'))) {
  let txt; try { txt = readFileSync(join(RAIZ, m), 'utf8'); } catch { continue; }
  const de = posix.dirname(m);
  if (!unidades.has(de)) continue;
  for (const r of txt.matchAll(/<ProjectReference\s+Include="([^"]+)"/g)) {
    const alvo = posix.dirname(posix.normalize(posix.join(de, r[1].replace(/\\/g, '/'))));
    if (unidades.has(alvo) && alvo !== de) { const k = `${de}\u0000${alvo}`; if (!ligacoes.has(k)) ligacoes.set(k, { de, para: alvo, peso: 0, tipo: 'referencia', evidencias: [] }); const l = ligacoes.get(k); l.tipo = 'referencia'; l.peso += 1; if (l.evidencias.length < 5) l.evidencias.unshift(`${m}:${linhaDe(txt, r.index)}`); }
  }
  for (const r of txt.matchAll(/<PackageReference\s+Include="([^"]+)"/g)) { if (!externos.has(r[1])) externos.set(r[1], { nome: r[1], peso: 0, usado_por: new Set() }); const e = externos.get(r[1]); e.peso++; e.usado_por.add(de); }
}

// dependências entre componentes declaradas nos manifestos de cada ecossistema
const ehComponente = (d) => unidades.has(d) || (porManifesto && !A.nivel && dirsManifesto.includes(d));
const componentes = () => [...new Set([...unidades.keys(), ...(porManifesto && !A.nivel ? dirsManifesto : [])])];
function ligarManifesto(de, para, evid, deTeste) {
  if (!para || de === para || !ehComponente(de) || !ehComponente(para) || (deTeste && !A.testes)) return;
  U(de); U(para); // módulo declarado no manifesto é componente mesmo sem código de produção
  const k = `${de}\u0000${para}`;
  if (!ligacoes.has(k)) ligacoes.set(k, { de, para, peso: 0, tipo: 'referencia', evidencias: [] });
  const l = ligacoes.get(k); l.tipo = 'referencia'; l.peso++; l.evidencias.unshift(evid); l.evidencias = l.evidencias.slice(0, 5);
}
const unidadeDoDir = (d) => { d = posix.normalize(d); return ehComponente(d) ? d : null; };
const artefatoMaven = new Map(manifestos.filter((x) => x.endsWith('pom.xml')).map((m) => [nomeDoManifesto(posix.dirname(m)), posix.dirname(m)]).filter(([n]) => n));
for (const m of manifestos) {
  const de = posix.dirname(m), nome = basename(m);
  let txt; try { txt = readFileSync(join(RAIZ, m), 'utf8'); } catch { continue; }
  const linhas = txt.split('\n');
  if (/^build\.gradle/.test(nome)) {
    const raizGradle = settingsGradle.filter((s) => s === '.' || de === s || de.startsWith(s + '/')).sort((a, b) => b.length - a.length)[0] || '.';
    linhas.forEach((linha, i) => {
      for (const r of linha.matchAll(/project\(\s*(?:path\s*[:=]\s*)?["'](:[\w:.-]+)["']/g)) {
        const seg = r[1].split(':').filter(Boolean), direto = posix.normalize(posix.join(raizGradle, seg.join('/')));
        let alvo = ehComponente(direto) ? direto : null;
        if (!alvo) { const c = componentes().filter((u) => (raizGradle === '.' || u.startsWith(raizGradle + '/')) && (u === seg.at(-1) || u.endsWith('/' + seg.at(-1)))); if (c.length === 1) alvo = c[0]; }
        ligarManifesto(de, alvo, `${m}:${i + 1}`, /test/i.test(linha.slice(0, r.index)));
      }
    });
  } else if (nome === 'pom.xml') {
    for (const r of txt.replace(/<parent>[\s\S]*?<\/parent>/, '').matchAll(/<dependency>[\s\S]*?<artifactId>([^<]+)<\/artifactId>[\s\S]*?<\/dependency>/g)) ligarManifesto(de, artefatoMaven.get(r[1]), `${m}:${linhaDe(txt, txt.indexOf(r[0]))}`, /<scope>test<\/scope>/.test(r[0]));
  } else if (nome === 'package.json') {
    try { const j = JSON.parse(txt); for (const [campo, teste] of [['dependencies', false], ['peerDependencies', false], ['devDependencies', true]]) for (const dep of Object.keys(j[campo] || {})) if (pkgJs.has(dep)) ligarManifesto(de, pkgJs.get(dep), `${m}:${linhas.findIndex((l) => l.includes(`"${dep}"`)) + 1}`, teste); } catch { /* json inválido */ }
  } else if (nome === 'Cargo.toml' || nome === 'pyproject.toml' || nome === 'pubspec.yaml') {
    linhas.forEach((linha, i) => { const r = linha.match(/\bpath\s*[:=]\s*["']?(\.{1,2}\/[^"'\s,}]+)/); if (r) ligarManifesto(de, unidadeDoDir(posix.join(de, r[1])), `${m}:${i + 1}`, false); });
  } else if (nome === 'go.mod') {
    linhas.forEach((linha, i) => { const r = linha.match(/=>\s*(\.{1,2}\/\S+)/); if (r) ligarManifesto(de, unidadeDoDir(posix.join(de, r[1])), `${m}:${i + 1}`, false); });
  } else if (nome === 'composer.json') {
    try { const j = JSON.parse(txt); for (const dep of Object.keys(j.require || {})) if (pkgJs.has(dep)) ligarManifesto(de, pkgJs.get(dep), `${m}:${linhas.findIndex((l) => l.includes(`"${dep}"`)) + 1}`, false); } catch { /* json inválido */ }
  }
}
// topologia de execução declarada em docker-compose (serviços e depends_on)
const compose = [];
for (const c of composes) {
  let txt; try { txt = readFileSync(join(RAIZ, c), 'utf8'); } catch { continue; }
  const servicos = []; let dentro = false, atual = null, bloco = null, indServ = -1;
  for (const bruta of txt.split('\n')) {
    if (!bruta.trim() || bruta.trim().startsWith('#')) continue;
    const ind = bruta.match(/^\s*/)[0].length, linha = bruta.trim();
    if (ind === 0) { dentro = /^services\s*:/.test(linha); atual = null; continue; }
    if (!dentro) continue;
    if (indServ < 0) indServ = ind;
    if (ind === indServ && /^[\w.-]+\s*:\s*$/.test(linha)) { atual = { nome: linha.replace(/\s*:\s*$/, ''), imagem: null, build: null, depende_de: [], portas: [] }; servicos.push(atual); bloco = null; continue; }
    if (!atual) continue;
    const kv = linha.match(/^([\w.-]+)\s*:\s*(.*)$/);
    if (ind === indServ + 2 || (kv && ind <= indServ + 2)) {
      bloco = kv ? kv[1] : null; const v = kv ? kv[2].replace(/^["']|["']$/g, '') : '';
      if (bloco === 'image' && v) atual.imagem = v;
      if (bloco === 'build' && v) atual.build = v;
      if (bloco === 'depends_on' && v.startsWith('[')) atual.depende_de.push(...v.replace(/[\[\]"']/g, '').split(',').map((x) => x.trim()).filter(Boolean));
      continue;
    }
    if (bloco === 'depends_on') { const it = linha.match(/^-\s*["']?([\w.-]+)/) || (ind === indServ + 4 && linha.match(/^([\w.-]+)\s*:/)); if (it) atual.depende_de.push(it[1]); }
    else if (bloco === 'ports') { const it = linha.match(/^-\s*["']?([^"'\s]+)/); if (it) atual.portas.push(it[1]); }
    else if (bloco === 'build' && kv && kv[1] === 'context') atual.build = kv[2].replace(/^["']|["']$/g, '');
  }
  if (servicos.length) compose.push({ arquivo: c, servicos });
}

// ---------- 5. saída ----------
const SUGESTAO = [[/test|spec/i, 'teste'], [/(^|[^a-z])(ui|web|front|frontend|mobile|android|ios|views?|screens?|pages?|telas?|console)([^a-z]|$)/i, 'ui'], [/deploy|docker|k8s|terraform|ops|pipeline/i, 'infra'], [/data|dados|repo|store|storage|persist|db|database|banco|migrations?/i, 'dados'], [/worker|job|consumer|queue|fila|scheduler|daemon/i, 'worker'], [/lib|common|shared|compartilhad|core|nucleo|utils?|contracts?|contratos?|domain|dominio|abstractions?/i, 'biblioteca'], [/script|tools?|cli|ferramentas?/i, 'script']];
const usados = new Set();
const fazerId = (caminho) => { let b = caminho.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'raiz'; let id = b, i = 2; while (usados.has(id)) id = `${b}-${i++}`; usados.add(id); return id; };
const listaU = [...unidades.values()].sort((a, b) => b.linhas - a.linhas).map((u) => {
  u.nome = (porManifesto && nomeDoManifesto(u.caminho)) || u.nome;
  u.id = fazerId(porManifesto && nomeDoManifesto(u.caminho) ? u.nome : u.caminho.split('/').slice(comum.length).join('/') || u.caminho);
  const ultimo = u.nome.split(/[\/]/).pop();
  const porNome = (SUGESTAO.find(([re]) => re.test(ultimo)) || [])[1];
  u.tipo_sugerido = u.teste ? 'teste' : porNome && porNome !== 'biblioteca' ? porNome : u.sinais.rotas ? 'servico' : u.sinais.banco ? 'dados' : u.sinais.fila ? 'worker' : porNome || 'servico';
  return u;
});
const idDe = new Map(listaU.map((u) => [u.caminho, u.id]));
const listaL = [...ligacoes.values()].map((l) => ({ de: idDe.get(l.de), para: idDe.get(l.para), peso: l.peso, tipo: l.tipo, evidencias: l.evidencias })).sort((a, b) => b.peso - a.peso);
const listaE = [...externos.values()].map((e) => ({ nome: e.nome, peso: e.peso, usado_por: [...e.usado_por].map((c) => idDe.get(c)).filter(Boolean) })).sort((a, b) => b.peso - a.peso).slice(0, 60);
// ciclos entre unidades (pares A<->B), úteis para apontar violação de arquitetura
const pares = new Set(listaL.map((l) => `${l.de}>${l.para}`));
const ciclos = listaL.filter((l) => l.de < l.para && pares.has(`${l.para}>${l.de}`)).map((l) => [l.de, l.para]);
const grafo = {
  raiz: basename(RAIZ), agrupamento: porManifesto && !A.nivel ? 'manifesto' : `pasta (nível ${nivel}, a partir de "${comum.join('/') || '.'}")`,
  totais: { arquivos: conteudo.size, unidades: listaU.length, ligacoes: listaL.length, externos: listaE.length },
  linguagens: arquivos.reduce((o, f) => ((o[f.ling] = (o[f.ling] || 0) + 1), o), {}),
  unidades: listaU.map(({ id, nome, caminho, tipo_sugerido, arquivos, linhas, linguagens, sinais }) => ({ id, nome, caminho, tipo_sugerido, arquivos, linhas, linguagens, sinais })),
  ligacoes: listaL, externos: listaE, ciclos, compose,
  limites: ['Enxerga dependência estática: imports no código (C#, TS/JS, Python, Kotlin/Java, Go, Rust, PHP, Ruby, Dart, C/C++) e dependências entre componentes nos manifestos (.NET, Gradle, Maven, npm, Cargo, pyproject, pubspec, go.mod, Composer). Swift só entra na contagem.', 'docker-compose entra em "compose" (serviços e depends_on), separado das ligações de código.', 'Não enxerga chamada HTTP entre serviços, mensagens em fila, injeção de dependência por configuração nem reflexão: confirme essas ligações lendo o código.', A.testes ? 'Testes incluídos.' : 'Testes excluídos (use --incluir-testes).'],
};
const escritos = [];
if (A.saida) { mkdirSync(dirname(resolve(A.saida)), { recursive: true }); writeFileSync(A.saida, JSON.stringify(grafo, null, 1) + '\n'); escritos.push(resolve(A.saida)); }
if (A.esqueleto) {
  const ligados = new Set(listaL.flatMap((l) => [l.de, l.para]));
  const top = listaU.filter((u) => ligados.has(u.id) || u.linhas >= 20).slice(0, A.maxNos), dentro = new Set(top.map((u) => u.id));
  const diagrama = {
    titulo: `${grafo.raiz}: componentes e dependências`,
    subtitulo: 'Engenharia reversa por análise estática. PREENCHER: descrição de cada componente, tipo das ligações e os cenários (flows).',
    nos: top.map((u) => ({ id: u.id, nome: u.nome, descricao: '', tipo: u.tipo_sugerido, rodape: `${u.arquivos} arquivo${u.arquivos === 1 ? '' : 's'}`, evidencia: 'IDENTIFIED', fonte: u.caminho })),
    arestas: listaL.filter((l) => dentro.has(l.de) && dentro.has(l.para)).map((l, i) => ({ id: `d${i + 1}`, de: l.de, para: l.para, tipo: 'neutra', evidencia: 'IDENTIFIED', fonte: l.evidencias[0] })),
    flows: [],
  };
  mkdirSync(dirname(resolve(A.esqueleto)), { recursive: true });
  writeFileSync(A.esqueleto, JSON.stringify(diagrama, null, 2) + '\n'); escritos.push(resolve(A.esqueleto));
}
console.log(JSON.stringify({
  ok: true, escritos, agrupamento: grafo.agrupamento, totais: grafo.totais, linguagens: grafo.linguagens,
  unidades: grafo.unidades.slice(0, 25).map((u) => `${u.id} (${u.tipo_sugerido}, ${u.arquivos} arq, ${u.linhas} linhas)`),
  ligacoes: listaL.slice(0, 40).map((l) => `${l.de} -> ${l.para} [${l.tipo} x${l.peso}] ${l.evidencias[0]}`),
  externos: listaE.slice(0, 20).map((e) => `${e.nome} x${e.peso}`), ciclos,
  compose: compose.flatMap((c) => c.servicos.map((x) => `${c.arquivo}: ${x.nome}${x.imagem ? ` [${x.imagem}]` : x.build ? ` [build ${x.build}]` : ''}${x.depende_de.length ? ` -> ${x.depende_de.join(', ')}` : ''}`)).slice(0, 30),
  limites: grafo.limites,
}, null, 1));
