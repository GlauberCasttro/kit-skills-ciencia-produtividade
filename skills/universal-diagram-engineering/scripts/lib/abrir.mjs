// Abre um diagrama gerado pela skill num visualizador que cabe na tela.
// O visualizador é um HTML em pasta temporária (nunca no projeto) com o SVG embutido e controles de zoom.
// O SVG continua animado: CSS e SMIL rodam no SVG embutido no HTML.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, basename, dirname, relative } from 'node:path';
import { tmpdir, platform } from 'node:os';
import { spawn } from 'node:child_process';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const IGNORAR = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next', '.venv', 'vendor']);

export const MARCA_MD = '<!-- universal-diagram-engineering -->';
const MERMAID_CDN = 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs';

/** Diagramas da skill sob `raiz`, em arquivo único:
 *  - .svg com o modelo embutido (<metadata id="ude-modelo">), ou com .diagram.json ao lado (formato antigo);
 *  - .md que começa com a marca da skill e tem um bloco ```mermaid. */
export function listarDiagramas(raiz, profundidade = 6) {
  const achados = [];
  const vistos = new Set();
  const item = (arquivo, formato, titulo) => {
    if (vistos.has(arquivo)) return;
    vistos.add(arquivo);
    achados.push({ titulo, formato, arquivo, svg: formato === 'svg' ? arquivo : null, relativo: relative(raiz, arquivo), atualizado: statSync(arquivo).mtime.toISOString() });
  };
  const andar = (dir, nivel) => {
    if (nivel > profundidade) return;
    let itens;
    try { itens = readdirSync(dir); } catch { return; }
    for (const nome of itens) {
      if (IGNORAR.has(nome) || nome.startsWith('.')) continue;
      const p = join(dir, nome);
      let st; try { st = statSync(p); } catch { continue; }
      if (st.isDirectory()) { andar(p, nivel + 1); continue; }
      if (nome.endsWith('.svg')) {
        const txt = readFileSync(p, 'utf8');
        const legado = existsSync(p.replace(/\.svg$/, '.diagram.json'));
        if (!txt.includes('id="ude-modelo"') && !legado) continue;
        item(p, 'svg', (txt.match(/<title[^>]*>([^<]*)<\/title>/) || [])[1] || basename(p, '.svg'));
      } else if (nome.endsWith('.md') && st.size < 512 * 1024) {
        const txt = readFileSync(p, 'utf8');
        if (!txt.startsWith(MARCA_MD) || !/```mermaid/.test(txt)) continue;
        item(p, 'md', (txt.match(/^# (.+)$/m) || [])[1] || basename(p, '.md'));
      }
    }
  };
  andar(resolve(raiz), 0);
  return achados.sort((a, b) => a.relativo.localeCompare(b.relativo));
}

/** Escreve o visualizador HTML para um diagrama (.svg ou .md) e devolve o caminho. */
export function montarVisualizador(arq) {
  const nome = basename(arq).replace(/\.(svg|md)$/, '');
  const html = htmlVisualizador(readFileSync(arq, 'utf8'), nome, { formato: arq.endsWith('.md') ? 'md' : 'svg' });
  const dir = join(tmpdir(), 'ude-visualizador');
  mkdirSync(dir, { recursive: true });
  const saida = join(dir, nome + '.html');
  writeFileSync(saida, html);
  return saida;
}

/** HTML do visualizador. `conteudo` é o texto do .svg ou do .md (Mermaid, desenhado no navegador).
 *  `voltar` (opcional) põe um link para a galeria. */
export function htmlVisualizador(conteudo, nomePadrao, { voltar = null, formato = 'svg' } = {}) {
  const md = formato === 'md';
  const mermaid = md ? ((conteudo.match(/```mermaid\s*\n([\s\S]*?)```/) || [])[1] || '') : '';
  const titulo = md ? ((conteudo.match(/^# (.+)$/m) || [])[1] || nomePadrao) : ((conteudo.match(/<title[^>]*>([^<]*)<\/title>/) || [])[1] || nomePadrao);
  const fundo = md ? '#f3f3f1' : ((conteudo.match(/<rect[^>]*width="100%"[^>]*fill="([^"]+)"/) || [])[1] || '#f3f3f1');
  // O SVG sai do gerador com width="100%" e max-width; aqui quem manda no tamanho é o zoom.
  const embutido = md ? '' : conteudo.replace(/<svg ([^>]*?)width="100%" style="[^"]*"/, '<svg $1');
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<style>
  :root{--fundo:${esc(fundo)};--barra:rgba(255,255,255,.92);--tinta:#161616;--borda:rgba(0,0,0,.12)}
  html,body{margin:0;height:100%;background:var(--fundo);font:13px/1.4 Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;color:var(--tinta)}
  #barra{position:fixed;bottom:12px;right:12px;z-index:2;display:flex;gap:6px;align-items:center;padding:6px;border-radius:12px;background:var(--barra);border:1px solid var(--borda);box-shadow:0 2px 10px rgba(0,0,0,.08)}
  #barra button{font:inherit;border:1px solid var(--borda);background:#fff;border-radius:8px;padding:4px 10px;cursor:pointer}
  #barra button[aria-pressed=true]{background:#161616;color:#fff;border-color:#161616}
  #barra .sep{width:1px;align-self:stretch;background:var(--borda);margin:0 4px}
  #vel{min-width:40px;text-align:center;font-variant-numeric:tabular-nums}
  #zoom{min-width:44px;text-align:center;font-variant-numeric:tabular-nums}
  #palco{position:absolute;inset:0;overflow:auto;cursor:grab;display:grid}
  #palco.arrastando{cursor:grabbing;user-select:none}
  #palco svg{display:block;margin:auto;max-width:none}
  ${md ? '#pausa,#devagar,#rapido,#vel,#sep-vel{display:none}' : ''}
  #dica{position:fixed;bottom:12px;left:12px;color:rgba(0,0,0,.45);font-size:12px}
</style></head>
<body>
<div id="barra" role="toolbar" aria-label="Zoom">
  <button id="tela" title="Caber inteiro na tela (tecla 0)">Tela</button>
  <button id="largura" title="Ocupar a largura (tecla L)">Largura</button>
  <button id="real" title="Tamanho real (tecla 1)">100%</button>
  <button id="menos" title="Diminuir (tecla −)">−</button><span id="zoom"></span><button id="mais" title="Aumentar (tecla +)">+</button>
  <span class="sep" id="sep-vel"></span>
  <button id="pausa" title="Pausar ou continuar (espaço)">❚❚</button>
  <button id="devagar" title="Mais devagar (tecla [)">«</button><span id="vel"></span><button id="rapido" title="Mais rápido (tecla ])">»</button>
</div>
<div id="palco">${embutido}</div>
<div id="dica">pinça ou Ctrl+rolagem: zoom · arrastar: mover · 0 tela · L largura · 1 tamanho real${md ? '' : ' · espaço pausa · [ ] velocidade'}</div>
${md ? `<script type="application/json" id="fonte-mermaid">${JSON.stringify(mermaid).replace(/</g, '\\u003c')}</script>
<script type="module">
  import mermaid from '${MERMAID_CDN}';
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
  try {
    const { svg } = await mermaid.render('diagrama', JSON.parse(document.getElementById('fonte-mermaid').textContent));
    document.getElementById('palco').innerHTML = svg;
    iniciar();
  } catch (e) { document.getElementById('palco').textContent = 'Não consegui desenhar o Mermaid: ' + e.message; }
</script>` : ''}
<script>
function iniciar(){
  const svg=document.querySelector('#palco svg'),palco=document.getElementById('palco'),rotulo=document.getElementById('zoom');
  svg.removeAttribute('style');
  const vb=(svg.getAttribute('viewBox')||'0 0 1200 800').split(/[\\s,]+/).map(Number),W=vb[2],H=vb[3];
  let z=1,modo='tela';
  const ajustar=()=>{
    if(modo==='tela')z=Math.min(palco.clientWidth/W,palco.clientHeight/H);
    else if(modo==='largura')z=palco.clientWidth/W;
    svg.setAttribute('width',W*z);svg.setAttribute('height',H*z);
    rotulo.textContent=Math.round(z*100)+'%';
    for(const id of ['tela','largura','real'])document.getElementById(id).setAttribute('aria-pressed',modo===id);
  };
  const usar=(m,v)=>{modo=m;if(v!==undefined)z=Math.max(.1,Math.min(4,v));ajustar();};
  document.getElementById('tela').onclick=()=>usar('tela');
  document.getElementById('largura').onclick=()=>usar('largura');
  document.getElementById('real').onclick=()=>usar('real',1);
  document.getElementById('menos').onclick=()=>usar('livre',z/1.2);
  document.getElementById('mais').onclick=()=>usar('livre',z*1.2);
  // Velocidade da animação. SMIL não tem playbackRate: o visualizador pausa o relógio do SVG e o avança
  // ele mesmo (tempo real × velocidade). O tracejado do flow é CSS e usa playbackRate.
  const VELS=[0.25,0.5,0.75,1,1.5,2],rotVel=document.getElementById('vel'),btPausa=document.getElementById('pausa');
  const pedida=Number((location.hash.match(/v=([\\d.]+)/)||[])[1]);
  let iv=VELS.includes(pedida)?VELS.indexOf(pedida):VELS.indexOf(1),pausado=false,relogio=0,antes=performance.now();
  const temSmil=typeof svg.pauseAnimations==='function';
  if(temSmil){svg.pauseAnimations();relogio=svg.getCurrentTime();}
  const aplicarVel=()=>{
    const v=VELS[iv];rotVel.textContent=(v+'').replace('.',',')+'×';btPausa.textContent=pausado?'▶':'❚❚';
    for(const a of document.getAnimations()){a.playbackRate=v;pausado?a.pause():a.play();}
  };
  const tique=(agora)=>{
    if(temSmil&&!pausado){relogio+=(agora-antes)/1000*VELS[iv];svg.setCurrentTime(relogio);}
    antes=agora;requestAnimationFrame(tique);
  };
  btPausa.onclick=()=>{pausado=!pausado;aplicarVel();};
  document.getElementById('devagar').onclick=()=>{iv=Math.max(0,iv-1);aplicarVel();};
  document.getElementById('rapido').onclick=()=>{iv=Math.min(VELS.length-1,iv+1);aplicarVel();};
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(tique);
  aplicarVel();
  addEventListener('keydown',(e)=>{const k=e.key;if(k===' '){e.preventDefault();btPausa.click();return;}if(k==='['){document.getElementById('devagar').click();return;}if(k===']'){document.getElementById('rapido').click();return;}if(k==='0')usar('tela');else if(k==='l'||k==='L')usar('largura');else if(k==='1')usar('real',1);else if(k==='-')usar('livre',z/1.2);else if(k==='+'||k==='=')usar('livre',z*1.2);});
  // Zoom por pinça (trackpad) ou Ctrl/Cmd + rolagem, mantendo fixo o ponto sob o cursor.
  palco.addEventListener('wheel',(e)=>{
    if(!e.ctrlKey&&!e.metaKey)return;
    e.preventDefault();
    const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)/z,py=(e.clientY-r.top)/z;
    usar('livre',z*Math.exp(-e.deltaY*0.01));
    const r2=svg.getBoundingClientRect();
    palco.scrollLeft+=r2.left+px*z-e.clientX;palco.scrollTop+=r2.top+py*z-e.clientY;
  },{passive:false});
  // Arrastar para mover.
  let arrasto=null;
  palco.addEventListener('pointerdown',(e)=>{if(e.button!==0)return;arrasto={x:e.clientX,y:e.clientY,l:palco.scrollLeft,t:palco.scrollTop};palco.classList.add('arrastando');palco.setPointerCapture(e.pointerId);});
  palco.addEventListener('pointermove',(e)=>{if(!arrasto)return;palco.scrollLeft=arrasto.l-(e.clientX-arrasto.x);palco.scrollTop=arrasto.t-(e.clientY-arrasto.y);});
  const soltar=()=>{arrasto=null;palco.classList.remove('arrastando');};
  palco.addEventListener('pointerup',soltar);palco.addEventListener('pointercancel',soltar);
  addEventListener('resize',ajustar);ajustar();
}
${md ? '' : 'iniciar();'}
</script>
</body></html>
`;
  return voltar
    ? html.replace('<div id="barra" role="toolbar" aria-label="Zoom">', `<div id="barra" role="toolbar" aria-label="Zoom">\n  <a id="voltar" href="${esc(voltar)}" title="Todos os diagramas">← Todos</a><span class="sep"></span>`)
        .replace('#barra .sep{', '#voltar{color:inherit;text-decoration:none;padding:4px 8px;border-radius:8px}#voltar:hover{background:rgba(0,0,0,.06)}\n  #barra .sep{')
    : html;
}

/** Abre o arquivo no navegador padrão do sistema. Devolve o comando usado. */
export function abrirArquivo(arq) {
  const so = platform();
  const [cmd, args] = so === 'darwin' ? ['open', [arq]] : so === 'win32' ? ['cmd', ['/c', 'start', '', arq]] : ['xdg-open', [arq]];
  const p = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  p.on('error', () => {});
  p.unref();
  return `${cmd} ${args.map((a) => JSON.stringify(a)).join(' ')}`;
}

/** Monta o visualizador do SVG e abre no navegador. */
export function abrirNoNavegador(arq) {
  const visualizador = montarVisualizador(resolve(arq));
  const comando = abrirArquivo(visualizador);
  return { arquivo: resolve(arq), visualizador, comando };
}
