// Validação do diagram.json. Devolve todos os erros de uma vez, mais avisos de cobertura.
import { TIPOS_NO, TIPOS_ARESTA } from './visual.mjs';

const ID = /^[a-z0-9][a-z0-9_.-]*$/i;

export function validar(m) {
  const erros = [], avisos = [];
  if (!m || typeof m !== 'object') return { erros: ['o modelo precisa ser um objeto JSON'], avisos };
  if (!m.titulo || typeof m.titulo !== 'string') erros.push('titulo: obrigatório');
  if (m.direcao && !['direita', 'baixo'].includes(m.direcao)) erros.push('direcao: use "direita" ou "baixo"');
  if (m.tema && !['escuro', 'claro'].includes(m.tema)) erros.push('tema: use "escuro" ou "claro"');
  if (!Array.isArray(m.nos) || m.nos.length < 2) erros.push('nos: precisa de pelo menos 2');
  if (!Array.isArray(m.arestas) || m.arestas.length < 1) erros.push('arestas: precisa de pelo menos 1');
  if (erros.length) return { erros, avisos };

  const nos = new Set(), arestas = new Map();
  for (const n of m.nos) {
    if (!n.id || !ID.test(n.id)) { erros.push(`nó sem id válido: ${JSON.stringify(n.id)}`); continue; }
    if (nos.has(n.id)) erros.push(`id de nó repetido: ${n.id}`);
    nos.add(n.id);
    if (!n.nome) erros.push(`nó ${n.id}: nome obrigatório`);
    if (!n.descricao) avisos.push(`nó ${n.id}: sem descricao (todo card deve explicar o que o componente faz)`);
    if (n.tipo && !TIPOS_NO.includes(n.tipo)) erros.push(`nó ${n.id}: tipo "${n.tipo}" inválido (${TIPOS_NO.join(', ')})`);
    if (n.evidencia && !['IDENTIFIED', 'INFERRED', 'PROPOSED', 'UNKNOWN'].includes(n.evidencia)) erros.push(`nó ${n.id}: evidencia inválida`);
  }
  for (const e of m.arestas) {
    if (!e.id || !ID.test(e.id)) { erros.push(`aresta sem id válido: ${JSON.stringify(e.id)}`); continue; }
    if (arestas.has(e.id) || nos.has(e.id)) erros.push(`id repetido: ${e.id}`);
    arestas.set(e.id, e);
    if (!nos.has(e.de)) erros.push(`aresta ${e.id}: "de" aponta para nó inexistente (${e.de})`);
    if (!nos.has(e.para)) erros.push(`aresta ${e.id}: "para" aponta para nó inexistente (${e.para})`);
    if (e.de === e.para) erros.push(`aresta ${e.id}: laço no próprio nó não é suportado`);
    if (e.tipo && !TIPOS_ARESTA.includes(e.tipo)) erros.push(`aresta ${e.id}: tipo "${e.tipo}" inválido (${TIPOS_ARESTA.join(', ')})`);
  }

  const usadas = new Set();
  for (const [fi, f] of (m.flows || []).entries()) {
    const onde = `flow ${f.id || fi + 1}`;
    if (!f.nome) erros.push(`${onde}: nome obrigatório`);
    if (!Array.isArray(f.passos) || !f.passos.length) { erros.push(`${onde}: passos obrigatório`); continue; }
    let chegou = null;
    f.passos.forEach((p, i) => {
      const grupo = Array.isArray(p) ? p : [p];
      const destinos = new Set();
      for (const aid of grupo) {
        const e = arestas.get(aid);
        if (!e) { erros.push(`${onde}, passo ${i + 1}: aresta inexistente (${aid})`); continue; }
        usadas.add(aid);
        if (chegou && !chegou.has(e.de)) erros.push(`${onde}, passo ${i + 1}: a aresta ${aid} sai de "${e.de}", mas a requisição estava em "${[...chegou].join('" ou "')}" (o cenário precisa ser um caminho contínuo)`);
        destinos.add(e.para);
      }
      if (destinos.size) chegou = destinos;
    });
  }
  if ((m.flows || []).length) {
    const fora = [...arestas.keys()].filter((a) => !usadas.has(a));
    if (fora.length) avisos.push(`arestas fora de qualquer cenário: ${fora.join(', ')} (acrescente um flow que passe por elas ou confirme que é intencional)`);
  } else avisos.push('sem flows: o diagrama sai estático. Para o vivo, declare ao menos um cenário.');
  if (m.nos.length > 24) avisos.push(`${m.nos.length} nós em uma visão: considere dividir (o limite prático é perto de 20)`);
  return { erros, avisos };
}
