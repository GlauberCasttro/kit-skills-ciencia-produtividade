// Medição aproximada de texto em Inter, sem dependência de fonte. Erra para mais, para o texto nunca vazar do card.

const ESTREITO = new Set("iljtfI.,:;|!'()[]{}· ".split(''));
const LARGO = new Set('mwMW@%—'.split(''));

/** Largura estimada, em px, de `texto` no corpo `px` e peso `peso`. */
export function larguraTexto(texto, px, peso = 400) {
  let em = 0;
  for (const ch of String(texto)) {
    if (ESTREITO.has(ch)) em += 0.3;
    else if (LARGO.has(ch)) em += 0.9;
    else if (ch >= 'A' && ch <= 'Z') em += 0.68;
    else if (ch >= '0' && ch <= '9') em += 0.62;
    else if (ch === '→' || ch === '+') em += 0.7;
    else em += 0.56;
  }
  return em * px * (peso >= 600 ? 1.04 : 1);
}

/** Corta com reticências para caber em `max` px. */
export function cortar(texto, max, px, peso = 400) {
  let t = String(texto).trim();
  if (larguraTexto(t, px, peso) <= max) return t;
  while (t.length > 1 && larguraTexto(t + '…', px, peso) > max) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

/** Quebra por palavras em até `maxLinhas` linhas de `max` px; a última ganha reticências se sobrar texto. */
export function quebrar(texto, max, px, maxLinhas = 2, peso = 400) {
  const palavras = String(texto).trim().split(/\s+/);
  const linhas = [];
  let atual = '';
  for (let i = 0; i < palavras.length; i++) {
    const tentativa = atual ? `${atual} ${palavras[i]}` : palavras[i];
    if (larguraTexto(tentativa, px, peso) <= max) { atual = tentativa; continue; }
    if (linhas.length === maxLinhas - 1) return [...linhas, cortar(`${atual} ${palavras.slice(i).join(' ')}`, max, px, peso)];
    if (atual) linhas.push(atual);
    atual = palavras[i];
  }
  if (atual) linhas.push(cortar(atual, max, px, peso));
  return linhas;
}
