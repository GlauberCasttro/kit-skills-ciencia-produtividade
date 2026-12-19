// Tokens visuais. Portions derived from floorplan (MIT) (c) 2026 Hayden Smith
// Origem: floorplan/assets/viewer.html (temas escuro e claro, cores por tipo de nó e de ligação).

const K_ESCURO = { neutra: '#6e6e6e', http: '#7aa7ff', chamada: '#b49cff', rpc: '#8f9bff', evento: '#f19ac7', fila: '#f0c36b', dados: '#63d2b8', config: '#6b7280', falha: '#f28b8b' };
const K_CLARO = { neutra: '#50555c', http: '#1f5fd6', chamada: '#6a45d6', rpc: '#4450cf', evento: '#c43a85', fila: '#a8710c', dados: '#0b7f6b', config: '#4f5661', falha: '#c94a4a' };
const N_ESCURO = { ui: '#7cc4ff', ator: '#7cc4ff', servico: '#b49cff', worker: '#f0c36b', biblioteca: '#6fd7a8', dados: '#63d2b8', fila: '#f0c36b', teste: '#f19ac7', script: '#f5a66b', infra: '#f28b8b', externo: '#e3a6f0', estado: '#8fb4ff', decisao: '#f0c36b', outro: '#8b8b8b' };
const N_CLARO = { ui: '#1f7ac4', ator: '#1f7ac4', servico: '#7a5ad8', worker: '#a8710c', biblioteca: '#1a8a5b', dados: '#0f8a76', fila: '#a8710c', teste: '#c43c86', script: '#c06a1d', infra: '#c94a4a', externo: '#a24dbb', estado: '#3b6fd1', decisao: '#a8710c', outro: '#666666' };

export const TEMAS = {
  escuro: { bg: '#0f0f0f', grid: '#1f1f1f', surface: '#191919', ink: '255,255,255', extOp: '.1', text: '#ececec', text2: '#b4b4b4', text3: '#8b8b8b', token: '#ffffff', cardStroke: null, sombra: 'drop-shadow(0 12px 14px rgba(0,0,0,.55))', k: K_ESCURO, n: N_ESCURO },
  claro: { bg: '#f3f3f1', grid: '#d2d2ce', surface: '#ffffff', ink: '0,0,0', extOp: '.18', text: '#161616', text2: '#3f3f3f', text3: '#595959', token: '#161616', cardStroke: 'rgba(0,0,0,.1)', sombra: 'drop-shadow(0 8px 12px rgba(0,0,0,.12))', k: K_CLARO, n: N_CLARO },
};

export const TIPOS_NO = Object.keys(N_ESCURO);
export const TIPOS_ARESTA = Object.keys(K_ESCURO);

export const ROTULO_ARESTA = { neutra: 'ligação', http: 'HTTP', chamada: 'chamada', rpc: 'RPC', evento: 'evento', fila: 'fila', dados: 'dados', config: 'configuração', falha: 'falha' };

// Ícones de traço, desenhados numa caixa de 30 x 30.
export const ICONES = {
  ui: 'M8 9h14v10H8z M12 23h6',
  ator: 'M15 14a3 3 0 1 0 0-6a3 3 0 1 0 0 6 M9 22c0-4.5 12-4.5 12 0',
  servico: 'M8 8h14v5H8z M8 17h14v5H8z',
  worker: 'M9 15a6 6 0 1 0 12 0a6 6 0 1 0-12 0 M15 11.5v3.5l2.5 1.8',
  biblioteca: 'M15 7.5l6.5 3.7v7.6L15 22.5l-6.5-3.7v-7.6z',
  dados: 'M9 10.5c0-3 12-3 12 0v9c0 3-12 3-12 0z M9 10.5c0 3 12 3 12 0',
  fila: 'M8 10h14 M8 15h14 M8 20h14',
  teste: 'M12.5 8h5 M13.5 8v5l-4 8.5h11L16.5 13V8',
  script: 'M8 9h14v12H8z M11 13l3 2-3 2 M16 17.5h3',
  infra: 'M10.5 20.5a4 4 0 0 1-.4-8a5 5 0 0 1 9.6-1a4.2 4.2 0 0 1 .3 9z',
  externo: 'M15 8a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M8 15h14 M15 8c-3.2 3.4-3.2 10.6 0 14 M15 8c3.2 3.4 3.2 10.6 0 14',
  estado: 'M11 9h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z',
  decisao: 'M15 7.5l7.5 7.5-7.5 7.5L7.5 15z',
  outro: 'M15 9a6 6 0 1 0 0 12a6 6 0 1 0 0-12',
};
