'use strict';

const obsidian = require('obsidian');
const { Plugin, ItemView, Modal, Notice, Setting, MarkdownRenderer } = obsidian;

const VIEW_TYPE = 'rastreador-odeus-view';
const VERSAO = '1.16.19';

const PILARES = [
  { id: 'corpo', nome: 'Corpo', icone: '💪', cor: '#e0714f' },
  { id: 'mente', nome: 'Mente', icone: '🧠', cor: '#5b9bd5' },
  { id: 'espiritualidade', nome: 'Espírito', icone: '🧘', cor: '#9a74cf' }
];
const COR_PILAR = Object.fromEntries(PILARES.map(p => [p.id, p.cor]));
const ICONE_PILAR = Object.fromEntries(PILARES.map(p => [p.id, p.icone]));

function chaveHoje(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function deslocar(chave, n) {
  const [a, m, d] = chave.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return chaveHoje(dt);
}
function deslocarMes(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  const dt = new Date(a, m - 1 + n, 1);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function formatar(chave, opcoes) {
  const [a, m, d] = chave.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', opcoes).format(new Date(a, m - 1, d));
}
function diasEntre(a, b) {
  const [a1, m1, d1] = a.split('-').map(Number);
  const [a2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(a2, m2 - 1, d2) - new Date(a1, m1 - 1, d1)) / 86400000);
}
function el(tag, classe, texto) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined && texto !== null) n.textContent = String(texto);
  return n;
}
/* Capa em vídeo? (mp4/webm/mov/m4v) — decide entre <video> e <img>. */
function ehVideoCapa(nome) {
  return /\.(mp4|webm|mov|m4v)$/i.test(String(nome || ''));
}
/* Cria o elemento de capa (imagem, GIF ou vídeo em loop mudo autoplay)
   e anexa no pai. Vídeo vai para Mídias/Vídeos (recursoMidia com 'video'). */
function criarCapa(pai, nome, cls, alt, plugin) {
  if (!nome || !pai || !plugin) return null;
  const video = ehVideoCapa(nome);
  const capa = document.createElement(video ? 'video' : 'img');
  capa.className = cls;
  if (video) {
    capa.src = plugin.recursoMidia(nome, 'video');
    capa.autoplay = true;
    capa.loop = true;
    capa.muted = true;
    capa.setAttribute('playsinline', '');
    capa.setAttribute('webkit-playsinline', '');
  } else {
    capa.src = plugin.recursoMidia(nome, 'foto');
    if (alt) capa.alt = alt;
    capa.loading = 'lazy';
  }
  pai.appendChild(capa);
  return capa;
}
/* Avisos do plugin: marca o elemento com .rh-notice para o CSS aplicar
   a paleta do Sistema. Avisos de outros plugins não são afetados. */
function notificar(mensagem, timeout) {
  const aviso = timeout === undefined ? new Notice(mensagem) : new Notice(mensagem, timeout);
  try {
    const elAviso = aviso && (aviso.noticeEl || aviso.containerEl);
    if (elAviso && elAviso.classList) elAviso.classList.add('rh-notice');
  } catch (e) { /* stub de teste sem DOM: segue sem tema */ }
  return aviso;
}
function uid(prefixo) {
  return prefixo + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function mesmoMes(chave, mes) {
  return !!mes && chave.slice(0, 7) === mes;
}

function dadosPadrao() {
  // Começa ZERADO: quem instala o plugin (ex.: pelo GitHub/BRAT) monta
  // hábitos, metas, projetos e pilares do seu jeito. Os dados do Oodeus
  // ficam só no data.json local e nos backups dele — nunca no código.
  return {
    settings: {
      versao: 1,
      equilibrioMin: 70,
      atencaoMin: 40,
      metaSemanalPadrao: 7,
      metaTreinosSemana: 3,
      pilarStatusBase: 'metas',
      diasHistorico: 14,
      autoBackup: true,
      maxBackups: 8,
      fcToken: '',
      calendarioFonteId: 'ical_rastreador_habitos',
      calendarioFonteNome: 'Hábitos',
      sistemaAtivo: true,
      xpHabito: 10,
      xpQuest: 50,
      xpMeta: 100,
      xpRecompensaPrazo: 50,
      moedasRecompensaPrazo: 100,
      xpPenalidadePrazo: 25,
      fundoImagem: '',
      jogadorNome: 'JOGADOR',
      jogadorAvatar: '⚔️',
      somAtivo: true,
      somVolume: 60,
      taskForgeAtivo: true,
      taskForgeHora: '08:00',
      bibliotecaAtivo: true,
      bibliotecaHabito: 'leituraLivros',
      bibliotecaBase: {},
      teslaAtivo: true,
      teslaHabito: '',
      teslaBase: {},
      buffAtivo: true,
      buffHabito: '',
      buffBase: {},
      buffResumo: null,
      tema: 'padrao',
      balancoVisto: '',
      xpTarefaCalendario: 15
    },
    gamificacao: {
      atributos: {},
      titulos: [],
      anuncios: { nivel: 1, rank: 'E', quest: {}, missoes: {} },
      moedasBonus: 0,
      moedasGastas: 0,
      baus: {},
      premios: [],
      chefao: null,
      secreta: null,
      visitas: {},
      loja: []
    },
    habitos: [],
    tarefas: [],
    metas: [],
    projetos: [],
    pilares: [],
    registroDiario: {},
    registroTreinos: [],
    treinos: [],
    avaliacoes: [],
    bibliotecaExercicios: [],
    tarefasCalendario: []
  };
}

function mesclar(base, extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return base;
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
  for (const chave of Object.keys(extra)) {
    const v = extra[chave];
    if (v && typeof v === 'object' && !Array.isArray(v) && out[chave] && typeof out[chave] === 'object' && !Array.isArray(out[chave])) {
      out[chave] = mesclar(out[chave], v);
    } else {
      out[chave] = v;
    }
  }
  return out;
}

/* ---------- Cálculos da cadeia: dia -> tarefa -> meta -> projeto -> pilar ---------- */

function valorDia(d, data, habitoId) {
  const registro = d.registroDiario[data];
  return registro && registro[habitoId] ? registro[habitoId] : 0;
}

/* Frequência: diária | semanal (N×, com dias opcionais) | mensal (N×) */
const NOMES_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function diasSemanaPadrao(vezes) {
  const n = Math.max(1, Math.min(7, Number(vezes) || 1));
  if (n === 7) return [0, 1, 2, 3, 4, 5, 6];
  const padrao = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
  return padrao[n] || [1];
}
function diasSemanaHabito(habito) {
  if (Array.isArray(habito.diasSemana) && habito.diasSemana.length) {
    return habito.diasSemana.map(Number).filter(n => n >= 0 && n <= 6);
  }
  return diasSemanaPadrao(habito.freqVezes);
}
function alvoMensalDoHabito(habito) {
  const tipo = (habito && habito.freqTipo) || 'diaria';
  const vezes = Number(habito && habito.freqVezes) || 1;
  const porDia = Number(habito && habito.metaDiaria) || 1;
  const ocorrencias = tipo === 'mensal' ? vezes : tipo === 'semanal' ? vezes * 4 : 30;
  return ocorrencias * (porDia > 1 ? porDia : 1);
}
function ehDiaDe(habito, data) {
  if ((habito.freqTipo || 'diaria') !== 'semanal') return true;
  const [a, m, d] = data.split('-').map(Number);
  return diasSemanaHabito(habito).includes(new Date(a, m - 1, d).getDay());
}
function rotuloFrequencia(habito) {
  const tipo = habito.freqTipo || 'diaria';
  if (tipo === 'mensal') return (habito.freqVezes || 1) + '×/mês';
  if (tipo === 'semanal') {
    return (habito.freqVezes || 1) + '×/semana · ' +
      diasSemanaHabito(habito).map(d => NOMES_SEMANA[d]).join('/');
  }
  return 'diário';
}
function datasPeriodo(meta, habito) {
  const tipo = (habito && habito.freqTipo) || 'diaria';
  if (tipo === 'semanal') {
    const [a, m, d] = chaveHoje().split('-').map(Number);
    const dt = new Date(a, m - 1, d);
    dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
    const saida = [];
    for (let i = 0; i < 7; i++) {
      const x = new Date(dt);
      x.setDate(dt.getDate() + i);
      saida.push(chaveHoje(x));
    }
    return saida;
  }
  if (tipo === 'mensal') {
    const [ano, mes] = chaveHoje().split('-').map(Number);
    const total = new Date(ano, mes, 0).getDate();
    const saida = [];
    for (let i = 1; i <= total; i++) saida.push(ano + '-' + String(mes).padStart(2, '0') + '-' + String(i).padStart(2, '0'));
    return saida;
  }
  if (meta.mes) {
    const [ano, mes] = meta.mes.split('-').map(Number);
    const total = new Date(ano, mes, 0).getDate();
    const saida = [];
    for (let i = 1; i <= total; i++) saida.push(meta.mes + '-' + String(i).padStart(2, '0'));
    return saida;
  }
  const ultimos = [];
  for (let i = 6; i >= 0; i--) ultimos.push(deslocar(chaveHoje(), -i));
  return ultimos;
}
function feitoNoPeriodo(d, meta) {
  const habito = d.habitos.find(h => h.id === meta.habitoId);
  if (!habito) return 0;
  const datas = datasPeriodo(meta, habito);
  let total = 0;
  for (const data of datas) {
    const v = valorDia(d, data, habito.id);
    total += habito.tipo === 'contador' ? (Number(v) || 0) : (v ? 1 : 0);
  }
  return total;
}
function feitoMetaNoMes(d, meta, mes) {
  if (!mes) return 0;
  if (meta.origem === 'livros') return livrosNoMes(mes).length;
  if (meta.origem === 'manual') {
    return (meta.lancamentos || [])
      .filter(l => String(l.data || '').slice(0, 7) === mes)
      .reduce((s, l) => s + (Number(l.valor) || 0), 0);
  }
  const habito = d.habitos.find(h => h.id === meta.habitoId);
  if (!habito) return 0;
  const [ano, m] = mes.split('-').map(Number);
  const total = new Date(ano, m, 0).getDate();
  let soma = 0;
  for (let i = 1; i <= total; i++) {
    const chave = mes + '-' + String(i).padStart(2, '0');
    const v = Number(valorDia(d, chave, habito.id)) || 0;
    soma += habito.tipo === 'contador' ? v : (v ? 1 : 0);
  }
  return soma;
}
function feitoMeta(d, meta) {
  return feitoMetaNoMes(d, meta, meta.mes || chaveHoje().slice(0, 7));
}
function pctPeriodoMeta(d, meta, meses) {
  if (!meses.length) return 0;
  if (meta.origem === 'livros') {
    const alvo = alvoLivros(meta);
    const feito = meses.reduce((s, mes) => s + feitoMetaNoMes(d, meta, mes), 0);
    return Math.max(0, Math.min(100, Math.round(feito / alvo * 100)));
  }
  const alvo = (Number(meta.qtdMeta) || 1) * meses.length;
  const feito = meses.reduce((s, mes) => s + feitoMetaNoMes(d, meta, mes), 0);
  return alvo ? Math.max(0, Math.min(100, Math.round(feito / alvo * 100))) : 0;
}
function mesesDesde(inicio, ate) {
  const ini = String(inicio || '').slice(0, 7);
  const fim = String(ate || '').slice(0, 7);
  if (!ini || !fim || ini > fim) return [];
  const [ano, mes] = ini.split('-').map(Number);
  const saida = [];
  let dt = new Date(ano, mes - 1, 1);
  let guarda = 0;
  while (guarda++ < 600) {
    const chave = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
    if (chave > fim) break;
    saida.push(chave);
    dt = new Date(dt.getFullYear(), dt.getMonth() + 1, 1);
  }
  return saida;
}
/* ---------------- Metas de livros (integração com a Biblioteca) ----------------
   Uma meta pode acompanhar os livros concluídos da Biblioteca dentro de uma
   janela (data de início → prazo final) em vez de hábito/lançamentos.
   Conclusão de um livro = Data de Término na nota; se as páginas chegaram ao
   total e a data está vazia, usa a data do arquivo (a Biblioteca carimba a
   Data de Término ao concluir; o fallback cobre livros antigos). */
const PROP_LIVRO = {
  lidas: 'Páginas Lidas',
  total: 'Páginas Total',
  termino: 'Data de Término'
};
function chaveFrontmatter(fm, nome) {
  if (!fm || typeof fm !== 'object') return undefined;
  if (nome in fm) return fm[nome];
  const alvo = String(nome).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const k of Object.keys(fm)) {
    if (String(k).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === alvo) return fm[k];
  }
  return undefined;
}
function valorNumerico(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return isNaN(v) ? null : v;
  const n = parseFloat(String(v).replace(',', '.').replace(/[^\d.-]/g, ''));
  return isNaN(n) ? null : n;
}
function chaveDataValor(v) {
  if (!v) return '';
  if (v instanceof Date && !isNaN(v.getTime())) return chaveHoje(v);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{2})[\/.](\d{2})[\/.](\d{4})$/);
  if (m) return m[3] + '-' + m[2] + '-' + m[1];
  return '';
}
let CACHE_LIVROS_CONCLUIDOS = [];
function atualizarCacheLivros(app) {
  if (!app || !app.vault || !app.metadataCache) { CACHE_LIVROS_CONCLUIDOS = []; return; }
  const livros = [];
  for (const file of app.vault.getMarkdownFiles()) {
    const fm = app.metadataCache.getFileCache(file)?.frontmatter;
    if (!fm) continue;
    if (![].concat(fm.tipo ?? []).map(String).includes('Livros')) continue;
    if ([].concat(chaveFrontmatter(fm, 'Excluso') ?? []).map(String).includes('Template Livros')) continue;
    if (/(^|[\\/])Templates[\\/]/i.test(file.path)) continue;
    let data = chaveDataValor(chaveFrontmatter(fm, PROP_LIVRO.termino));
    const total = valorNumerico(chaveFrontmatter(fm, PROP_LIVRO.total));
    const lidas = valorNumerico(chaveFrontmatter(fm, PROP_LIVRO.lidas)) || 0;
    // Concluído = páginas chegaram ao total; sem total, só a data explícita diz.
    // Data preenchida com páginas incompletas (ex.: previsão de término) NÃO conta.
    if (total && lidas < total) continue;
    if (!total && !data) continue;
    if (!data) data = chaveHoje(new Date(file.stat.mtime));
    livros.push({ titulo: file.basename, caminho: file.path, data });
  }
  livros.sort((a, b) => String(a.data).localeCompare(String(b.data)));
  CACHE_LIVROS_CONCLUIDOS = livros;
}
function janelaLivros(meta) {
  const inicio = chaveDataValor(meta.dataInicio) || '0000-01-01';
  const fim = chaveDataValor(meta.dataFim) || chaveHoje();
  return { inicio, fim };
}
function livrosDaJanela(meta) {
  const { inicio, fim } = janelaLivros(meta);
  return CACHE_LIVROS_CONCLUIDOS.filter(l => l.data >= inicio && l.data <= fim);
}
function livrosNoMes(mes) {
  return CACHE_LIVROS_CONCLUIDOS.filter(l => String(l.data).slice(0, 7) === mes);
}
function alvoLivros(meta) {
  return Number(meta.metaFinal) || Number(meta.qtdMeta) || 1;
}
function calcMetaFinal(d, meta) {
  const alvo = Number(meta.metaFinal) || 0;
  if (!alvo) return null;
  if (meta.origem === 'livros') {
    // Livros: conta os concluídos dentro da janela (início → prazo final).
    const feito = livrosDaJanela(meta).length;
    const cru = Math.round(feito / alvo * 100);
    return { feito, alvo, cru, pct: Math.max(0, Math.min(100, cru)), atingida: feito >= alvo };
  }
  const inicio = meta.dataInicio || (meta.mes ? meta.mes + '-01' : chaveHoje().slice(0, 7) + '-01');
  const feito = mesesDesde(inicio, chaveHoje())
    .reduce((s, mes) => s + feitoMetaNoMes(d, meta, mes), 0);
  const cru = Math.round(feito / alvo * 100);
  return { feito, alvo, cru, pct: Math.max(0, Math.min(100, cru)), atingida: feito >= alvo };
}
/* Avalia uma meta no momento de arquivar: cumprida (sucesso) ou não (fracasso).
   Se houver Meta final, é ela que decide (o objetivo real); senão, o alvo mensal. */
function avaliarMeta(d, meta) {
  const finalCalc = calcMetaFinal(d, meta);
  const calc = calcMeta(d, meta);
  const atingida = finalCalc ? finalCalc.atingida : calc.atingida;
  return atingida ? 'sucesso' : 'fracasso';
}
/* Arquiva/desarquiva uma meta pelo checkbox (card) ou toggle (detalhe).
   Arquivada: sai do progresso do projeto e ganha selo do resultado.
   Se tinha prazo final: concluir no prazo paga recompensa (XP + moedas);
   concluir atrasada mantém a penalidade já aplicada e não paga nada. */
async function definirConclusaoMeta(plugin, meta, concluida) {
  const d = plugin.dados;
  meta.concluida = !!concluida;
  if (meta.concluida) {
    meta.concluidaEm = chaveHoje();
    meta.resultado = avaliarMeta(d, meta);
    // Concluiu atrasada e a penalidade ainda não tinha sido aplicada: aplica
    // agora (prazo é prazo), uma única vez.
    if (meta.dataFim && meta.concluidaEm > meta.dataFim && !meta.avaliacaoPrazo) {
      meta.avaliacaoPrazo = { em: meta.concluidaEm, resultado: 'vencida' };
      meta.penalidadePrazo = { xp: -Math.abs(Number(d.settings.xpPenalidadePrazo) || 0), em: meta.concluidaEm };
    }
    const dentroDoPrazo = meta.dataFim && meta.concluidaEm <= meta.dataFim && !meta.penalidadePrazo;
    if (meta.resultado === 'sucesso' && dentroDoPrazo) {
      const xp = Math.abs(Number(d.settings.xpRecompensaPrazo) || 0);
      const moedas = Math.abs(Number(d.settings.moedasRecompensaPrazo) || 0);
      meta.recompensaPrazo = { xp, moedas, em: meta.concluidaEm };
      if (!d.gamificacao) d.gamificacao = {};
      d.gamificacao.moedasBonus = (Number(d.gamificacao.moedasBonus) || 0) + moedas;
      notificar('🏆 Meta cumprida NO PRAZO: ' + meta.nome + ' (+' + xp + ' XP, +' + moedas + ' moedas)');
    } else {
      notificar(meta.resultado === 'sucesso'
        ? '🏆 Meta cumprida e arquivada: ' + meta.nome + (meta.dataFim ? ' (fora do prazo)' : '')
        : '💀 Meta arquivada como fracassada: ' + meta.nome);
    }
  } else {
    meta.concluidaEm = '';
    meta.resultado = '';
    // Desarquivar devolve a recompensa de prazo: XP sai e as moedas voltam
    if (meta.recompensaPrazo) {
      const moedas = Number(meta.recompensaPrazo.moedas) || 0;
      if (moedas && d.gamificacao) {
        d.gamificacao.moedasBonus = Math.max(0, (Number(d.gamificacao.moedasBonus) || 0) - moedas);
      }
      meta.recompensaPrazo = null;
    }
  }
  await plugin.salvar();
}
/* Prazo final venceu sem conclusão? */
function metaVencida(meta) {
  return !!(meta && meta.avaliacaoPrazo && meta.avaliacaoPrazo.resultado === 'vencida');
}
/* Ano de uma meta arquivada: pela data de início (é o que marca quando começou);
   sem ela, pelo mês, pela conclusão ou sem ano. */
function anoDaMeta(m) {
  const data = (m && (m.dataInicio || (m.mes ? m.mes + '-01' : '') || m.concluidaEm)) || '';
  return String(data).slice(0, 4) || 'sem ano';
}
/* Avalia prazos vencidos uma única vez por meta (idempotente): meta ativa,
   com dataFim no passado e sem avaliação registrada ganha o selo VENCIDA e
   uma penalidade em XP gravada na própria meta. Retorna as recém-vencidas. */
function avaliarPrazosMetas(d) {
  const hoje = chaveHoje();
  const xpPenal = Math.abs(Number(d.settings.xpPenalidadePrazo) || 0);
  const vencidas = [];
  for (const m of d.metas || []) {
    if (m.concluida || !m.dataFim || m.dataFim >= hoje || m.avaliacaoPrazo) continue;
    m.avaliacaoPrazo = { em: hoje, resultado: 'vencida' };
    m.penalidadePrazo = { xp: -xpPenal, em: hoje };
    vencidas.push(m);
  }
  return vencidas;
}
/* XP das recompensas/penalidades de prazo (entra no xpTotal). */
function xpMetasPrazo(d) {
  let total = 0;
  for (const m of d.metas || []) {
    if (m.recompensaPrazo) total += Number(m.recompensaPrazo.xp) || 0;
    if (m.penalidadePrazo) total += Number(m.penalidadePrazo.xp) || 0;
  }
  return total;
}
/* Renegocia o prazo UMA vez sem punição: estende o dataFim e devolve a
   penalidade aplicada (o XP volta), limpando o selo de vencida. */
async function renegociarPrazoMeta(plugin, meta, novaData) {
  if (!meta || meta.prazoEstendido) return false;
  meta.dataFim = novaData;
  meta.prazoEstendido = true;
  meta.avaliacaoPrazo = null;
  meta.penalidadePrazo = null;
  await plugin.salvar();
  notificar('⏳ Prazo renegociado para ' + novaData + ' (sem penalidade, dessa vez)');
  return true;
}
function calcMeta(d, meta, mes) {
  // A meta é única e serve para todos os meses. O progresso que interessa é
  // sempre o do mês corrente — obtido dos registros diários do hábito.
  const feito = feitoMetaNoMes(d, meta, mes || chaveHoje().slice(0, 7));
  const alvo = Number(meta.qtdMeta) || 1;
  const cru = Math.round((feito / alvo) * 100);
  return {
    feito, alvo, cru,
    pct: Math.max(0, Math.min(100, cru)),
    atingida: feito >= alvo
  };
}

/* Agregações para os gráficos de metas */
const NOMES_MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function ultimosMeses(n) {
  const [ano, mes] = chaveHoje().split('-').map(Number);
  const saida = [];
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(ano, mes - 1 - i, 1);
    saida.push(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'));
  }
  return saida;
}
function rotuloPeriodo(meses) {
  if (!meses.length) return '';
  const ini = meses[0].split('-');
  const fim = meses[meses.length - 1].split('-');
  if (ini[0] === fim[0] && ini[1] === fim[1]) return NOMES_MESES[Number(ini[1]) - 1] + '/' + ini[0];
  return NOMES_MESES[Number(ini[1]) - 1] + '–' + NOMES_MESES[Number(fim[1]) - 1] + '/' + fim[0];
}
function gruposPeriodos(meses, passo) {
  const saida = [];
  for (let i = 0; i < meses.length; i += passo) saida.push(meses.slice(i, i + passo));
  return saida;
}
function metasDoProjeto(d, projeto) {
  return (projeto.metaIds || []).map(id => d.metas.find(m => m.id === id)).filter(Boolean);
}
/* Meta arquivada (concluída): não conta mais no progresso de projeto/pilar.
   Se o projeto só tem metas arquivadas, ele conta como concluído (100%). */
function metasAtivas(metas) {
  return metas.filter(m => !m.concluida);
}
function progressoDasMetas(d, metas, mes) {
  if (!metas.length) return 0;
  const ativas = metasAtivas(metas);
  if (!ativas.length) return 100;
  return Math.round(ativas.reduce((s, m) => s + calcMeta(d, m, mes).cru, 0) / ativas.length);
}
function calcProjeto(d, projeto) {
  const metas = metasDoProjeto(d, projeto);
  const cru = progressoDasMetas(d, metas);
  return { metas, cru, pct: Math.max(0, Math.min(100, cru)) };
}
function pctProjetoNoPeriodo(d, projeto, meses) {
  const metas = metasDoProjeto(d, projeto);
  if (!metas.length) return 0;
  const ativas = metasAtivas(metas);
  if (!ativas.length) return 100;
  return Math.round(ativas.reduce((s, m) => s + pctPeriodoMeta(d, m, meses), 0) / ativas.length);
}
function calcPilarNoMes(d, pilar, mes) {
  const mesAtual = mes || chaveHoje().slice(0, 7);
  const progressoProjeto = p => {
    const metas = metasDoProjeto(d, p);
    if (!metas.length) return 0;
    const cru = progressoDasMetas(d, metas, mesAtual);
    return Math.max(0, Math.min(100, cru));
  };
  const projetos = (pilar.projetoIds || []).map(id => d.projetos.find(p => p.id === id)).filter(Boolean);
  const vistos = new Set();
  const metas = [];
  for (const projeto of projetos) {
    for (const meta of metasDoProjeto(d, projeto)) {
      if (!vistos.has(meta.id)) { vistos.add(meta.id); metas.push(meta); }
    }
  }
  const comMetas = projetos.filter(p => metasDoProjeto(d, p).length);
  const base = comMetas.length ? comMetas : projetos;
  const cru = base.length
    ? Math.round(base.reduce((s, p) => s + progressoProjeto(p), 0) / base.length)
    : 0;
  const pct = Math.max(0, Math.min(100, cru));
  return { metas, projetos, cru, pct };
}
function calcPilar(d, pilar) {
  // Cadeia rígida: o pilar é a média do progresso dos PROJETOS vinculados,
  // e cada projeto vale 1, independentemente do número de metas.
  // A meta é ÚNICA e atemporal: serve para todos os meses. O acompanhamento
  // vem dos registros do mês corrente — o pilar é um termômetro do agora.
  return calcPilarNoMes(d, pilar, chaveHoje().slice(0, 7));
}
function statusPilar(pct, settings) {
  if (pct >= (settings.equilibrioMin ?? 70)) return { classe: 'ok', texto: '🟢 EM EQUILÍBRIO' };
  if (pct >= (settings.atencaoMin ?? 40)) return { classe: 'atencao', texto: '🟡 ATENÇÃO' };
  return { classe: 'ruim', texto: '🔴 EM DESEQUILÍBRIO' };
}
function habitosDeHojeNoPilar(d, pilar) {
  const data = chaveHoje();
  const habs = d.habitos.filter(h => h.ativo !== false && h.pilar === pilar.id && ehDiaDe(h, data));
  const feitos = habs.filter(h => Number(valorDia(d, data, h.id)) > 0);
  return { habs, feitos, pct: habs.length ? Math.round(feitos.length / habs.length * 100) : 0 };
}
function pctStatusPilar(d, pilar, calc) {
  if (d.settings.pilarStatusBase === 'hoje') return habitosDeHojeNoPilar(d, pilar).pct;
  return calc.pct;
}
function pctComplementarPilar(d, pilar, calc) {
  if (d.settings.pilarStatusBase === 'hoje') return calc.pct;
  return habitosDeHojeNoPilar(d, pilar).pct;
}
function rotuloComplementar(d, pilar, calc) {
  if (d.settings.pilarStatusBase === 'hoje') {
    return 'metas: ' + calc.pct + '% · ' + calc.metas.length + ' metas';
  }
  const hoje = habitosDeHojeNoPilar(d, pilar);
  return 'hoje: ' + hoje.feitos.length + '/' + hoje.habs.length + ' hábitos';
}
function sequencia(d, habito, ate) {
  let data = ate || chaveHoje();
  if (!valorDia(d, data, habito.id)) data = deslocar(data, -1);
  let atual = 0, guarda = 0;
  while (guarda++ < 400) {
    if (!ehDiaDe(habito, data)) { data = deslocar(data, -1); continue; }
    if (!valorDia(d, data, habito.id)) break;
    atual++;
    data = deslocar(data, -1);
  }
  const marcados = Object.keys(d.registroDiario)
    .filter(chave => valorDia(d, chave, habito.id))
    .sort();
  let recorde = 0, corrida = 0, anterior = null;
  if (marcados.length) {
    let cursor = marcados[0];
    const fim = marcados[marcados.length - 1];
    let passos = 0;
    while (cursor <= fim && passos++ < 5000) {
      if (ehDiaDe(habito, cursor)) {
        if (valorDia(d, cursor, habito.id)) {
          corrida = anterior ? corrida + 1 : 1;
          recorde = Math.max(recorde, corrida);
          anterior = cursor;
        } else {
          corrida = 0;
          anterior = null;
        }
      }
      cursor = deslocar(cursor, 1);
    }
  }
  return { atual, recorde };
}

/* ---------- O SISTEMA — gamificação estilo Solo Leveling ---------- */

const ATRIBUTOS = [
  { id: 'forca', nome: 'Força', icone: '💪', pilar: 0 },
  { id: 'vigor', nome: 'Vigor', icone: '❤️', pilar: 0 },
  { id: 'inteligencia', nome: 'Inteligência', icone: '🧠', pilar: 1 },
  { id: 'percepcao', nome: 'Percepção', icone: '👁️', pilar: 1 },
  { id: 'vontade', nome: 'Vontade', icone: '🔥', pilar: 2 },
  { id: 'fe', nome: 'Fé', icone: '✨', pilar: 2 }
];

function xpPorNivel(n) { return 100 + (n - 1) * 50; }

function progressoNivel(xp) {
  let n = 1, resto = Math.max(0, Math.round(xp));
  while (n < 999 && resto >= xpPorNivel(n)) { resto -= xpPorNivel(n); n++; }
  return { nivel: n, atual: resto, proximo: xpPorNivel(n), pct: Math.min(100, Math.round(resto / xpPorNivel(n) * 100)) };
}

function rankDeNivel(nivel) {
  if (nivel >= 80) return { letra: 'MONARCA', nome: 'Monarca das Sombras', ordem: 7, classe: 'monarca' };
  if (nivel >= 60) return { letra: 'N', nome: 'Ranque Nacional', ordem: 6, classe: 'nacional' };
  if (nivel >= 50) return { letra: 'S', nome: 'Rank S', ordem: 5, classe: 's' };
  if (nivel >= 40) return { letra: 'A', nome: 'Rank A', ordem: 4, classe: 'a' };
  if (nivel >= 30) return { letra: 'B', nome: 'Rank B', ordem: 3, classe: 'b' };
  if (nivel >= 20) return { letra: 'C', nome: 'Rank C', ordem: 2, classe: 'c' };
  if (nivel >= 10) return { letra: 'D', nome: 'Rank D', ordem: 1, classe: 'd' };
  return { letra: 'E', nome: 'Rank E', ordem: 0, classe: 'e' };
}

function questDoDia(d, chave) {
  const programados = (d.habitos || []).filter(h => h.ativo !== false && ehDiaDe(h, chave));
  const feitos = programados.filter(h => Number(valorDia(d, chave, h.id)) > 0);
  return { programados, feitos, completa: programados.length > 0 && feitos.length === programados.length };
}

function xpDoDia(d, chave) {
  const s = d.settings || {};
  const xpH = Number(s.xpHabito) || 10;
  const xpQ = Number(s.xpQuest) || 50;
  const marcados = (d.habitos || []).filter(h => h.ativo !== false && Number(valorDia(d, chave, h.id)) > 0);
  const q = questDoDia(d, chave);
  return marcados.length * xpH + (q.completa ? xpQ : 0);
}

function metasBatidas(d) {
  return (d.metas || []).filter(m => (Number(m.qtdMeta) || 0) > 0 && Number(feitoMeta(d, m)) >= Number(m.qtdMeta));
}

function xpTotal(d) {
  let total = (d.tarefas || []).reduce((s, t) => s + (Number(t.xp) || 0), 0);
  const hoje = chaveHoje();
  for (const chave of Object.keys(d.registroDiario || {})) {
    if (chave > hoje) continue;
    total += xpDoDia(d, chave);
  }
  total += metasBatidas(d).length * (Number(d.settings.xpMeta) || 100);
  total += xpMetasPrazo(d);
  total += xpMissoes(d);
  // XP das tarefas recorrentes concluídas no calendário (TaskNotes/Full Calendar).
  // Contado uma vez por conclusão, via lista persistida em tarefasCalendario.
  const porTarefa = Number(d.settings.xpTarefaCalendario) || 0;
  const vistasCal = new Set();
  for (const t of (d.tarefasCalendario || [])) {
    if (!t.concluida) continue;
    if (String(t.data).slice(0, 10) > hoje) continue;
    const chave = (t.id || '').split('|')[0] + '|' + t.data;
    if (vistasCal.has(chave)) continue;
    vistasCal.add(chave);
    total += porTarefa;
  }
  // Bônus (ou perda) do Rank de Treino: derivado do rank ATUAL pela sequência.
  // Subiu o rank, o bônus entra; vacilou e caiu, o bônus sai junto — e como
  // nível e moedas derivam do XP total, os dois lados mexem em tudo.
  total += xpRankTreino(d);
  return total;
}

function pontosGanhos(nivel) { return Math.max(0, (nivel - 1) * 3); }

function atributoInfo(d, attr) {
  const g = (d.gamificacao && d.gamificacao.atributos) || {};
  const gasto = Number(g[attr.id]) || 0;
  const pilar = (d.pilares || [])[attr.pilar];
  let bonus = 0;
  if (pilar) bonus = Math.floor((pctStatusPilar(d, pilar, calcPilar(d, pilar)) || 0) / 10);
  return { base: 5, gasto, bonus, total: 5 + gasto + bonus };
}

function pontosDisponiveis(d) {
  const nivel = progressoNivel(xpTotal(d)).nivel;
  const g = (d.gamificacao && d.gamificacao.atributos) || {};
  const gastos = Object.values(g).reduce((s, v) => s + (Number(v) || 0), 0);
  return pontosGanhos(nivel) - gastos;
}

function maxSequencia(d) {
  let max = 0;
  for (const h of (d.habitos || [])) if (h.ativo !== false) max = Math.max(max, sequencia(d, h).atual);
  return max;
}

function temQuestCompleta(d) {
  const hoje = chaveHoje();
  for (const chave of Object.keys(d.registroDiario || {})) {
    if (chave > hoje) continue;
    if (questDoDia(d, chave).completa) return true;
  }
  return false;
}

function rankPortao(alvo) {
  const a = Number(alvo) || 0;
  if (a >= 500) return 'S';
  if (a >= 300) return 'A';
  if (a >= 150) return 'B';
  if (a >= 60) return 'C';
  if (a >= 30) return 'D';
  return 'E';
}

const TITULOS = [
  { id: 'iniciado', icone: '🔰', nome: 'Iniciado', desc: 'Complete uma quest diária inteira', test: temQuestCompleta },
  { id: 'persistente', icone: '🔥', nome: 'Persistente', desc: '7 dias seguidos num hábito', test: d => maxSequencia(d) >= 7 },
  { id: 'inabalavel', icone: '⚔️', nome: 'Inabalável', desc: '30 dias seguidos num hábito', test: d => maxSequencia(d) >= 30 },
  { id: 'meta-uma', icone: '🎯', nome: 'Caçador de Metas', desc: 'Bata uma meta', test: d => metasBatidas(d).length >= 1 },
  { id: 'meta-cinco', icone: '🏹', nome: 'Maratona de Metas', desc: '5 metas batidas ao mesmo tempo', test: d => metasBatidas(d).length >= 5 },
  { id: 'nivel-5', icone: '⚡', nome: 'Ascendente', desc: 'Alcance o nível 5', test: d => progressoNivel(xpTotal(d)).nivel >= 5 },
  { id: 'nivel-10', icone: '🌟', nome: 'Veterano', desc: 'Alcance o nível 10', test: d => progressoNivel(xpTotal(d)).nivel >= 10 },
  { id: 'nivel-25', icone: '👑', nome: 'Elite', desc: 'Alcance o nível 25', test: d => progressoNivel(xpTotal(d)).nivel >= 25 },
  { id: 'nivel-50', icone: '💠', nome: 'Lenda', desc: 'Alcance o nível 50', test: d => progressoNivel(xpTotal(d)).nivel >= 50 },
  { id: 'rank-d', icone: '🥉', nome: 'Caçador de Rank D', desc: 'Alcance o rank D', test: d => rankDeNivel(progressoNivel(xpTotal(d)).nivel).ordem >= 1 },
  { id: 'rank-c', icone: '🥈', nome: 'Caçador de Rank C', desc: 'Alcance o rank C', test: d => rankDeNivel(progressoNivel(xpTotal(d)).nivel).ordem >= 2 },
  { id: 'rank-b', icone: '🥇', nome: 'Caçador de Rank B', desc: 'Alcance o rank B', test: d => rankDeNivel(progressoNivel(xpTotal(d)).nivel).ordem >= 3 },
  { id: 'rank-a', icone: '💎', nome: 'Caçador de Rank A', desc: 'Alcance o rank A', test: d => rankDeNivel(progressoNivel(xpTotal(d)).nivel).ordem >= 4 },
  { id: 'rank-s', icone: '🌙', nome: 'Sombras do Monarca', desc: 'Alcance o rank S', test: d => rankDeNivel(progressoNivel(xpTotal(d)).nivel).ordem >= 5 },
  { id: 'treino-10', icone: '🏋️', nome: 'Guerreiro', desc: 'Registre 10 treinos', test: d => (d.registroTreinos || []).length >= 10 },
  { id: 'treino-50', icone: '💀', nome: 'Lenda da Calistenia', desc: 'Registre 50 treinos', test: d => (d.registroTreinos || []).length >= 50 },
  { id: 'avaliacao', icone: '📐', nome: 'Observador', desc: 'Registre uma avaliação corporal', test: d => (d.avaliacoes || []).length >= 1 },
  { id: 'missao-1', icone: '🗡️', nome: 'Caçador de Missões', desc: 'Conclua uma Missão Principal (projeto a 100%)', test: d => (d.projetos || []).some(p => missaoConcluida(d, p)) },
  { id: 'missao-s', icone: '🐉', nome: 'Domador de Dragões', desc: 'Conclua uma missão de rank S', test: d => (d.projetos || []).some(p => missaoConcluida(d, p) && rankMissao(d, p).ordem >= 5) }
];

function avaliarTitulos(d) {
  const g = d.gamificacao || {};
  const desbloqueados = new Set((g.titulos || []).map(t => t.id));
  return TITULOS.filter(t => !desbloqueados.has(t.id) && t.test(d));
}

/* ---------- Moedas do Sistema (Loja) ----------
   Regra de ouro: a base das moedas vem do XP (derivado dos registros);
   só o que é ganho por fora (baús, chefões, missões secretas) e o que
   é gasto fica persistido — nunca o XP. */

function moedas(d) {
  const g = d.gamificacao || {};
  const base = Math.floor(xpTotal(d) / 10);
  const bonus = Number(g.moedasBonus) || 0;
  const gasto = Number(g.moedasGastas) || 0;
  return Math.max(0, base + bonus - gasto);
}

/* ---------- Efeitos sonoros (Web Audio, sintetizados) ---------- */

let _audioCtx = null;
function tocarSom(tipo) {
  try {
    const d = (typeof window !== 'undefined' && window._rhDados) || null;
    const ativo = !d || d.settings.somAtivo !== false;
    if (!ativo) return;
    const vol = Math.max(0, Math.min(100, Number(d && d.settings.somVolume) || 60)) / 100;
    if (vol === 0) return;
    const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    if (!_audioCtx) _audioCtx = new AC();
    const ctx = _audioCtx;
    if (ctx.state === 'suspended') ctx.resume();
    const receitas = {
      levelup:  [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4]],
      rankup:   [[392, 0], [523, 0.14], [659, 0.28], [880, 0.44]],
      quest:    [[660, 0], [880, 0.13], [1100, 0.28]],
      titulo:   [[740, 0], [988, 0.12], [1245, 0.26]],
      compra:   [[880, 0], [1175, 0.1], [1568, 0.22]],
      bau:      [[523, 0], [660, 0.1], [784, 0.2], [1047, 0.34]],
      chefao:   [[165, 0], [131, 0.18], [98, 0.38]],
      vitoria:  [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [1319, 0.52]],
      secreta:  [[622, 0], [740, 0.12], [932, 0.26], [1245, 0.42]],
      falha:    [[330, 0], [247, 0.16], [196, 0.34]]
    };
    const notas = receitas[tipo] || receitas.quest;
    const agora = ctx.currentTime;
    for (const [freq, atraso] of notas) {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      osc.type = tipo === 'chefao' || tipo === 'falha' ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      const t0 = agora + atraso;
      ganho.gain.setValueAtTime(0.0001, t0);
      ganho.gain.exponentialRampToValueAtTime(0.22 * vol, t0 + 0.02);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      osc.connect(ganho).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    }
  } catch (e) { /* áudio é cosmético — nunca quebra o plugin */ }
}

/* ---------- Chefão semanal ----------
   Segunda a domingo. O dano é o XP ganho na semana (derivado);
   falhar na semana seguinte faz o chefão voltar mais forte (×1.25). */

function chefaoDaSemana(d) {
  const g = d.gamificacao;
  const seg = chaveSegunda(chaveHoje());
  if (!g.chefao || g.chefao.semana !== seg) {
    // virou a semana: se o anterior não foi derrubado, ele volta mais forte
    if (g.chefao && !g.chefao.derrotado) {
      g.chefao.fracassos = (Number(g.chefao.fracassos) || 0) + 1;
    }
    const fracassos = Number(g.chefao && g.chefao.fracassos) || 0;
    const hp = Math.round(500 * Math.pow(1.25, Math.min(fracassos, 8)));
    const nomes = ['GOLEM DE PEDRA', 'REI GOBLIN', 'HIDRA DAS SOMBRAS', 'COLOSSO DE GELO', 'DRAGÃO ANCESTRAL', 'ESPECTRO DO VAU'];
    const idx = (Number(seg.slice(8, 10)) + Number(seg.slice(5, 7))) % nomes.length;
    g.chefao = {
      semana: seg,
      segunda: seg,
      nome: nomes[idx],
      hpMax: hp,
      fracassos: fracassos,
      derrotado: false,
      anunciado: false
    };
  }
  return g.chefao;
}
function chaveSegunda(chave) {
  const [a, m, d] = chave.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  const dow = dt.getDay(); // 0=dom..6=sáb
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setDate(dt.getDate() + diff);
  return chaveHoje(dt);
}
function xpSemana(d) {
  const seg = chaveSegunda(chaveHoje());
  let total = 0;
  for (let i = 0; i < 7; i++) total += xpDoDia(d, deslocar(seg, i));
  return total;
}
function danoChefao(d) { return Math.min(xpSemana(d), chefaoDaSemana(d).hpMax); }
function semanaCorrida(d) {
  const c = chefaoDaSemana(d);
  return { dano: danoChefao(d), restante: Math.max(0, c.hpMax - danoChefao(d)), ...c };
}

/* ---------- Missão secreta diária ----------
   Sorteio determinístico pela data (sem ledger): o teste é sempre
   derivado dos registros ou de uma visita registrada no dia. */

const MISSOES_SECRETAS = [
  { id: 'treino', icone: '🏋️', desc: 'Registre um treino hoje', test: d => (d.registroTreinos || []).some(r => r.data === chaveHoje()) },
  { id: 'status', icone: '◈', desc: 'Abra o Status do Jogador', test: d => !!((d.gamificacao.visitas || {}).status === chaveHoje()) },
  { id: 'hist', icone: '📜', desc: 'Navegue no Histórico', test: d => !!((d.gamificacao.visitas || {}).historico === chaveHoje()) },
  { id: 'metas', icone: '🎯', desc: 'Abra a aba Metas', test: d => !!((d.gamificacao.visitas || {}).metas === chaveHoje()) },
  { id: 'treinos-aba', icone: '🚪', desc: 'Abra a aba Treinos', test: d => !!((d.gamificacao.visitas || {}).treinos === chaveHoje()) },
  { id: 'perfeito', icone: '💎', desc: 'Conclua a quest diária inteira', test: d => questDoDia(d, chaveHoje()).completa }
];
function missaoSecretaDoDia(d) {
  const g = d.gamificacao;
  const hoje = chaveHoje();
  if (!g.secreta || g.secreta.data !== hoje) {
    let s = 0;
    for (const ch of hoje) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const m = MISSOES_SECRETAS[s % MISSOES_SECRETAS.length];
    g.secreta = { data: hoje, id: m.id, feita: false, moedas: 0 };
  }
  return MISSOES_SECRETAS.find(m => m.id === g.secreta.id) || MISSOES_SECRETAS[0];
}
function checarMissaoSecreta(d) {
  const g = d.gamificacao;
  const m = missaoSecretaDoDia(d);
  if (g.secreta.feita) return null;
  if (!m.test(d)) return null;
  g.secreta.feita = true;
  g.secreta.moedas = 25;
  g.moedasBonus = (Number(g.moedasBonus) || 0) + 25;
  return m;
}

/* ---------- Nível do pilar (área de treinamento) ---------- */

function nivelPilar(d, pilar) {
  const calc = calcPilar(d, pilar);
  const pct = pctStatusPilar(d, pilar, calc);
  const nivel = Math.floor(pct / 10) + 1;          // 1..11
  const pctNivel = Math.min(100, (pct % 10) * 10); // progresso dentro do nível
  return { nivel: Math.min(10, nivel), pct, pctNivel, bônus: Math.floor(pct / 10) };
}

/* ---------- Trilha de Ranks ---------- */

const RANKS_TRILHO = [
  { letra: 'E', min: 1, nome: 'Rank E', classe: 'e' },
  { letra: 'D', min: 10, nome: 'Rank D', classe: 'd' },
  { letra: 'C', min: 20, nome: 'Rank C', classe: 'c' },
  { letra: 'B', min: 30, nome: 'Rank B', classe: 'b' },
  { letra: 'A', min: 40, nome: 'Rank A', classe: 'a' },
  { letra: 'S', min: 50, nome: 'Rank S', classe: 's' },
  { letra: 'N', min: 60, nome: 'Ranque Nacional', classe: 'nacional' },
  { letra: 'M', min: 80, nome: 'Monarca das Sombras', classe: 'monarca' }
];

/* ---------- Base de todos os modais: aplica o tema do Sistema ----------
   Os modais do Obsidian são renderizados FORA de .rh-view, então não
   herdam as variáveis do tema. RhModal marca o contentEl/containerEl com
   .rh-modal E com a classe rh-tema-* escolhida, igual à view. */
const TEMAS_RH = ['abismo', 'necromante', 'eter-azul', 'crepusculo'];
function temaAtual() {
  try {
    const d = (typeof window !== 'undefined' && window._rhDados) || null;
    const t = d && d.settings && d.settings.tema;
    return TEMAS_RH.includes(t) ? t : 'padrao';
  } catch (e) { return 'padrao'; }
}
class RhModal extends Modal {
  constructor(...args) {
    super(...args);
    this.__marcaRh();
  }
  open() {
    if (super.open) super.open();   // cria o DOM e chama onOpen()
    this.__marcaRh();               // refaz a marcação depois do onOpen (segurança)
  }
  __marcaRh() {
    try {
      const tema = temaAtual();
      for (const no of [this.contentEl, this.containerEl]) {
        if (!no) continue;
        no.classList.add('rh-modal');
        for (const t of TEMAS_RH) no.classList.remove('rh-tema-' + t);
        if (tema !== 'padrao') no.classList.add('rh-tema-' + tema);
      }
    } catch (e) { /* stub de teste sem DOM */ }
  }
}

/* ---------- Modal: confirmação (substitui window.confirm, pouco confiável no mobile) ---------- */
class ConfirmModal extends RhModal {
  constructor(app, texto, onConfirm, titulo) {
    super(app);
    this.texto = texto;
    this.onConfirm = onConfirm;
    this.tituloModal = titulo || 'Confirmar ação';
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.createEl('h2', { text: this.tituloModal });
    contentEl.createEl('p', { cls: 'rh-confirm-texto', text: this.texto });
    const linha = contentEl.createDiv({ cls: 'rh-confirm-acoes' });
    const cancelar = el('button', 'rh-botao', 'Cancelar');
    cancelar.addEventListener('click', () => this.close());
    const confirmar = el('button', 'rh-botao primario', 'Confirmar');
    confirmar.addEventListener('click', async () => {
      this.close();
      if (this.onConfirm) await this.onConfirm();
    });
    linha.appendChild(cancelar);
    linha.appendChild(confirmar);
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Modal: Loja do Sistema ---------- */

class LojaModal extends RhModal {
  constructor(app, view) {
    super(app);
    this.view = view;
  }
  onOpen() {
    const c = this.contentEl;
    c.empty();
    c.classList.add('sl-sistema');
    const d = this.view.plugin.dados;
    const g = d.gamificacao;
    if (!g.visitas) g.visitas = {};
    g.visitas.loja = chaveHoje();
    this.view.plugin.salvar();
    this.desenhar();
  }
  desenhar() {
    const c = this.contentEl;
    c.empty();
    const d = this.view.plugin.dados;
    const g = d.gamificacao;
    const saldo = moedas(d);
    const painel = c.createDiv({ cls: 'sl-painel' });
    painel.createDiv({ cls: 'sl-painel-cab', text: '[ LOJA DO SISTEMA ]' });
    const saldoLinha = painel.createDiv({ cls: 'sl-painel-linha' });
    saldoLinha.createSpan({ text: 'SALDO: ' });
    saldoLinha.createSpan({ cls: 'sl-moedas', text: '🪙 ' + saldo + ' moedas' });
    painel.createDiv({ cls: 'sl-painel-linha', text: 'Base: 1 moeda a cada 10 XP acumulados + bônus de baús, chefões e missões secretas − compras.' })
      .style.fontSize = '11px';

    painel.createDiv({ cls: 'sl-sub', text: 'RECOMPENSAS — troque moedas por coisas boas da vida real' });
    for (const item of (g.loja || [])) {
      const linha = painel.createDiv({ cls: 'sl-loja-item' });
      const esq = linha.createDiv({ cls: 'sl-loja-esq' });
      esq.createDiv({ cls: 'sl-loja-nome', text: item.nome });
      esq.createDiv({ cls: 'sl-loja-preco', text: '🪙 ' + item.preco });
      const pode = saldo >= item.preco;
      const btn = linha.createEl('button', { cls: 'sl-botao' + (pode ? '' : ' desligado'), text: pode ? 'RESGATAR' : 'SALDO INSUFICIENTE' });
      if (!pode) btn.disabled = true;
      else btn.addEventListener('click', () => {
        new ConfirmModal(this.app, 'Resgatar "' + item.nome + '" por 🪙 ' + item.preco + '?', () => {
          g.moedasGastas = (Number(g.moedasGastas) || 0) + item.preco;
          this.view.plugin.salvar();
          tocarSom('compra');
          new SistemaModal(this.app, ['COMPRA CONFIRMADA — ' + item.nome + ' (−' + item.preco + ' 🪙). Bom jogo!']).open();
          this.desenhar();
        }, 'Resgatar item').open();
      });
      const apagar = linha.createEl('button', { cls: 'sl-loja-apagar', text: '✖' });
      apagar.title = 'Remover da loja';
      apagar.addEventListener('click', () => {
        g.loja = g.loja.filter(x => x.id !== item.id);
        this.view.plugin.salvar();
        this.desenhar();
      });
    }
    if (!(g.loja || []).length) painel.createDiv({ cls: 'sl-painel-linha', text: 'Loja vazia — cadastre uma recompensa abaixo.' });

    painel.createDiv({ cls: 'sl-sub', text: 'CADASTRAR RECOMPENSA' });
    const form = painel.createDiv({ cls: 'sl-loja-form' });
    const inpNome = form.createEl('input', { cls: 'rh-input', placeholder: 'Nome da recompensa' });
    inpNome.style.flex = '1';
    const inpPreco = form.createEl('input', { cls: 'rh-input', placeholder: 'Preço' });
    inpPreco.type = 'number';
    inpPreco.min = '1';
    const add = form.createEl('button', { cls: 'sl-botao', text: '＋ ADICIONAR' });
    add.addEventListener('click', () => {
      const nome = inpNome.value.trim();
      const preco = Number(inpPreco.value);
      if (!nome || !preco || preco < 1) return;
      g.loja = g.loja || [];
      g.loja.push({ id: uid('loj'), nome, preco });
      this.view.plugin.salvar();
      this.desenhar();
    });

    if ((g.premios || []).length) {
      painel.createDiv({ cls: 'sl-sub', text: 'PRÊMIOS DE BAÚ — resgate grátis' });
      for (const p of g.premios) {
        const linha = painel.createDiv({ cls: 'sl-loja-item' });
        linha.createDiv({ cls: 'sl-loja-nome', text: '🎁 ' + p.nome });
        const btn = linha.createEl('button', { cls: 'sl-botao', text: 'USAR' });
        btn.addEventListener('click', () => {
          g.premios = g.premios.filter(x => x !== p);
          this.view.plugin.salvar();
          this.desenhar();
        });
      }
    }

    const rodape = painel.createDiv({ cls: 'sl-painel-rodape' });
    const botao = rodape.createEl('button', { cls: 'sl-botao', text: 'FECHAR' });
    botao.addEventListener('click', () => this.close());
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Modal: Relatório semanal ---------- */

class RelatorioSemanalModal extends RhModal {
  constructor(app, linhas) {
    super(app);
    this.linhas = linhas;
  }
  onOpen() {
    const c = this.contentEl;
    c.empty();
    c.classList.add('sl-sistema');
    const painel = c.createDiv({ cls: 'sl-painel' });
    painel.createDiv({ cls: 'sl-painel-cab', text: '[ RELATÓRIO SEMANAL DO SISTEMA ]' });
    for (const l of this.linhas) painel.createDiv({ cls: 'sl-painel-linha', text: l });
    const rodape = painel.createDiv({ cls: 'sl-painel-rodape' });
    const botao = rodape.createEl('button', { cls: 'sl-botao', text: 'CONFIRMAR' });
    botao.addEventListener('click', () => this.close());
    botao.focus();
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Modal: notificação do Sistema ---------- */

class SistemaModal extends RhModal {
  constructor(app, linhas) {
    super(app);
    this.linhas = linhas;
  }
  onOpen() {
    const c = this.contentEl;
    c.empty();
    c.classList.add('sl-sistema');
    const painel = c.createDiv({ cls: 'sl-painel' });
    painel.createDiv({ cls: 'sl-painel-cab', text: '[ NOTIFICAÇÃO DO SISTEMA ]' });
    for (const l of this.linhas) painel.createDiv({ cls: 'sl-painel-linha', text: l });
    const rodape = painel.createDiv({ cls: 'sl-painel-rodape' });
    const botao = rodape.createEl('button', { cls: 'sl-botao', text: 'CONFIRMAR' });
    botao.addEventListener('click', () => this.close());
    botao.focus();
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Modal: Status do Jogador ---------- */

class SistemaStatusModal extends RhModal {
  constructor(app, view) {
    super(app);
    this.view = view;
  }
  onOpen() {
    const c = this.contentEl;
    c.empty();
    c.classList.add('sl-sistema');
    const d = this.view.plugin.dados;
    if (!d.gamificacao.visitas) d.gamificacao.visitas = {};
    d.gamificacao.visitas.status = chaveHoje();
    this.view.plugin.salvar();
    const xp = xpTotal(d);
    const prog = progressoNivel(xp);
    const rank = rankDeNivel(prog.nivel);
    const pontos = pontosDisponiveis(d);
    const painel = c.createDiv({ cls: 'sl-painel' });
    painel.createDiv({ cls: 'sl-painel-cab', text: '[ STATUS DO JOGADOR ]' });

    const cab = painel.createDiv({ cls: 'sl-status-cab' });
    cab.createDiv({ cls: 'sl-status-nome', text: (d.settings.jogadorAvatar || '⚔️') + ' ' + (d.settings.jogadorNome || 'JOGADOR') });
    cab.createDiv({ cls: 'sl-rank-badge ' + rank.classe, text: rank.letra });

    painel.createDiv({ cls: 'sl-status-linha', text: 'NÍVEL ' + prog.nivel + ' — ' + rank.nome });
    const barra = painel.createDiv({ cls: 'sl-barra' });
    const fill = barra.createDiv({ cls: 'sl-barra-fill' });
    fill.style.width = prog.pct + '%';
    painel.createDiv({ cls: 'sl-status-xp', text: '⚡ ' + prog.atual + ' / ' + prog.proximo + ' XP (' + prog.pct + '%) · 🪙 ' + moedas(d) + ' moedas' });

    // Trilha de Ranks — E → Monarca
    painel.createDiv({ cls: 'sl-sub', text: 'TRILHA DE RANKS' });
    const trilho = painel.createDiv({ cls: 'sl-trilho' });
    for (const r of RANKS_TRILHO) {
      const no = trilho.createDiv({
        cls: 'sl-trilho-no ' + r.classe + (prog.nivel >= r.min ? ' alcancado' : '') +
          (rank.letra === r.letra ? ' atual' : ''),
        text: r.letra
      });
      no.title = r.nome + ' — nível ' + r.min + '+';
      if (rank.letra === r.letra) no.classList.add('pulsa');
    }
    painel.createDiv({ cls: 'sl-status-xp', text: 'Você está em ' + rank.nome + ' (nível ' + prog.nivel + ').' })
      .style.fontSize = '10px';

    const attrCab = painel.createDiv({ cls: 'sl-sub', text: 'ATRIBUTOS — ' + pontos + ' ponto(s) disponível(is)' });
    attrCab.title = 'Cada nível dá 3 pontos. O bônus do pilar vem do progresso do pilar correspondente (a cada 10% = +1).';
    for (const attr of ATRIBUTOS) {
      const info = atributoInfo(d, attr);
      const linha = painel.createDiv({ cls: 'sl-attr' });
      linha.createSpan({ cls: 'sl-attr-icone', text: attr.icone });
      linha.createSpan({ cls: 'sl-attr-nome', text: attr.nome });
      linha.createSpan({ cls: 'sl-attr-valor', text: String(info.total) })
        .title = 'base 5 + ' + info.gasto + ' ponto(s) investido(s) + ' + info.bonus + ' do pilar';
      if (pontos > 0) {
        const mais = linha.createEl('button', { cls: 'sl-mais', text: '+' });
        mais.title = 'Gastar 1 ponto em ' + attr.nome;
        mais.addEventListener('click', async () => {
          const g = this.view.plugin.dados.gamificacao;
          g.atributos[attr.id] = (Number(g.atributos[attr.id]) || 0) + 1;
          await this.view.plugin.salvar();
          this.onOpen();
        });
      }
    }

    painel.createDiv({ cls: 'sl-sub', text: 'TÍTULOS — ' + (d.gamificacao.titulos || []).length + ' / ' + TITULOS.length });
    const grade = painel.createDiv({ cls: 'sl-titulos' });
    const obtidos = new Set((d.gamificacao.titulos || []).map(t => t.id));
    for (const t of TITULOS) {
      const chip = grade.createDiv({
        cls: 'sl-titulo-chip' + (obtidos.has(t.id) ? ' obtido' : ' trancado'),
        text: t.icone + ' ' + t.nome
      });
      chip.title = obtidos.has(t.id) ? t.desc : '???: ' + t.desc;
    }

    const curva = curvaNivel(d);
    if (curva.length > 1) {
      painel.createDiv({ cls: 'sl-sub', text: 'CURVA DE NÍVEL — XP mês a mês' });
      painel.appendChild(desenharCurva(curva));
    } else {
      painel.createDiv({ cls: 'sl-sub', text: 'CURVA DE NÍVEL' });
      painel.createDiv({ cls: 'sl-painel-linha', text: 'A curva aparece a partir do segundo mês com registros.' });
    }

    const rodape = painel.createDiv({ cls: 'sl-painel-rodape' });
    const botao = rodape.createEl('button', { cls: 'sl-botao', text: 'FECHAR' });
    botao.addEventListener('click', () => this.close());
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Overlay de LEVEL UP ---------- */

function mostrarLevelUp(nivel, rank) {
  const fundo = el('div', 'sl-levelup');
  const caixa = el('div', 'sl-levelup-caixa');
  caixa.appendChild(el('div', 'sl-levelup-eyebrow', '[ NOTIFICAÇÃO DO SISTEMA ]'));
  caixa.appendChild(el('div', 'sl-levelup-titulo', 'LEVEL UP!'));
  caixa.appendChild(el('div', 'sl-levelup-nivel', 'NÍVEL ' + nivel));
  caixa.appendChild(el('div', 'sl-levelup-rank', '⚔ ' + rank.nome + ' ⚔'));
  fundo.appendChild(caixa);
  document.body.appendChild(fundo);
  setTimeout(() => fundo.classList.add('saindo'), 2300);
  setTimeout(() => fundo.remove(), 2900);
}

/* ---------- Missões Principais (projetos) ---------- */

function rankMissao(d, projeto) {
  const n = metasDoProjeto(d, projeto).length;
  if (n >= 10) return { letra: 'S', ordem: 5, classe: 's' };
  if (n >= 8) return { letra: 'A', ordem: 4, classe: 'a' };
  if (n >= 6) return { letra: 'B', ordem: 3, classe: 'b' };
  if (n >= 4) return { letra: 'C', ordem: 2, classe: 'c' };
  if (n >= 3) return { letra: 'D', ordem: 1, classe: 'd' };
  return { letra: 'E', ordem: 0, classe: 'e' };
}
function xpMissao(d, projeto) { return 100 + rankMissao(d, projeto).ordem * 100; }
function missaoConcluida(d, projeto) { return calcProjeto(d, projeto).pct >= 100; }
function xpMissoes(d) {
  let total = 0;
  for (const p of (d.projetos || [])) if (missaoConcluida(d, p)) total += xpMissao(d, p);
  return total;
}

/* ---------- Rank do mês (Histórico) ---------- */

function rankDeMes(pct) {
  if (pct >= 95) return { letra: 'S', nome: 'Mês lendário', classe: 's' };
  if (pct >= 85) return { letra: 'A', nome: 'Mês excelente', classe: 'a' };
  if (pct >= 70) return { letra: 'B', nome: 'Mês forte', classe: 'b' };
  if (pct >= 55) return { letra: 'C', nome: 'Mês consistente', classe: 'c' };
  if (pct >= 40) return { letra: 'D', nome: 'Mês em construção', classe: 'd' };
  return { letra: 'E', nome: 'Mês de recomeço', classe: 'e' };
}

/* ---------- Curva de nível ---------- */

function curvaNivel(d) {
  const hoje = chaveHoje();
  const xpM = Number(d.settings.xpMeta) || 100;
  const porMes = {};
  for (const chave of Object.keys(d.registroDiario || {})) {
    if (chave > hoje) continue;
    const mes = chave.slice(0, 7);
    porMes[mes] = (porMes[mes] || 0) + xpDoDia(d, chave);
  }
  for (const m of (d.metas || [])) {
    if ((Number(m.qtdMeta) || 0) > 0 && m.mes && Number(feitoMeta(d, m)) >= Number(m.qtdMeta)) {
      porMes[m.mes] = (porMes[m.mes] || 0) + xpM;
    }
  }
  const meses = Object.keys(porMes).sort();
  if (!meses.length) return [];
  const serie = [];
  let mes = meses[0];
  const ultimo = meses[meses.length - 1];
  while (mes <= ultimo) { serie.push(mes); mes = deslocarMes(mes, 1); }
  let acumulado = (d.tarefas || []).reduce((s, t) => s + (Number(t.xp) || 0), 0);
  return serie.map(m => {
    acumulado += porMes[m] || 0;
    return { mes: m, xp: acumulado, nivel: progressoNivel(acumulado).nivel };
  });
}

function desenharCurva(curva) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 300 100');
  svg.setAttribute('class', 'sl-curva');
  const maxN = Math.max(1, ...curva.map(c => c.nivel));
  const coords = curva.map((c, i) => ({
    x: 14 + i * (272 / Math.max(1, curva.length - 1)),
    y: 84 - (c.nivel / maxN) * 64,
    ...c
  }));
  const defs = document.createElementNS(ns, 'defs');
  const grad = document.createElementNS(ns, 'linearGradient');
  grad.setAttribute('id', 'sl-curva-grad');
  grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0');
  grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
  const p1 = document.createElementNS(ns, 'stop');
  p1.setAttribute('offset', '0%'); p1.setAttribute('stop-color', '#4fc3f7'); p1.setAttribute('stop-opacity', '0.45');
  const p2 = document.createElementNS(ns, 'stop');
  p2.setAttribute('offset', '100%'); p2.setAttribute('stop-color', '#4fc3f7'); p2.setAttribute('stop-opacity', '0.03');
  grad.append(p1, p2); defs.appendChild(grad); svg.appendChild(defs);

  const area = document.createElementNS(ns, 'path');
  area.setAttribute('d', 'M ' + coords[0].x + ',84 L ' +
    coords.map(p => p.x + ',' + p.y).join(' L ') +
    ' L ' + coords[coords.length - 1].x + ',84 Z');
  area.setAttribute('fill', 'url(#sl-curva-grad)');
  svg.appendChild(area);

  const linha = document.createElementNS(ns, 'polyline');
  linha.setAttribute('points', coords.map(p => p.x + ',' + p.y).join(' '));
  linha.setAttribute('fill', 'none');
  linha.setAttribute('stroke', '#4fc3f7');
  linha.setAttribute('stroke-width', '2');
  svg.appendChild(linha);

  for (const p of coords) {
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
    dot.setAttribute('r', '2');
    dot.setAttribute('fill', '#0c1c38');
    dot.setAttribute('stroke', '#4fc3f7');
    dot.setAttribute('stroke-width', '1.5');
    dot.appendChild(document.createElementNS(ns, 'title')).textContent =
      formatar(p.mes + '-01', { month: 'short', year: 'numeric' }) + ' — nível ' + p.nivel + ' (' + p.xp + ' XP)';
    svg.appendChild(dot);
  }
  const ultimo = coords[coords.length - 1];
  const rotulo = document.createElementNS(ns, 'text');
  rotulo.setAttribute('x', Math.min(284, ultimo.x + 6));
  rotulo.setAttribute('y', Math.max(12, ultimo.y - 6));
  rotulo.setAttribute('fill', '#ffd166');
  rotulo.setAttribute('font-size', '11');
  rotulo.setAttribute('font-weight', 'bold');
  rotulo.textContent = 'Nv ' + ultimo.nivel;
  svg.appendChild(rotulo);

  const primeiro = document.createElementNS(ns, 'text');
  primeiro.setAttribute('x', '12'); primeiro.setAttribute('y', '96');
  primeiro.setAttribute('fill', 'var(--text-muted)'); primeiro.setAttribute('font-size', '8');
  primeiro.textContent = formatar(curva[0].mes + '-01', { month: 'short', year: 'numeric' });
  svg.appendChild(primeiro);
  const fim = document.createElementNS(ns, 'text');
  fim.setAttribute('x', '288'); fim.setAttribute('y', '96');
  fim.setAttribute('text-anchor', 'end');
  fim.setAttribute('fill', 'var(--text-muted)'); fim.setAttribute('font-size', '8');
  fim.textContent = formatar(curva[curva.length - 1].mes + '-01', { month: 'short', year: 'numeric' });
  svg.appendChild(fim);
  return svg;
}

/* ---------- Modal genérico de formulário ---------- */

/* Seletor de mídia com miniaturas — aberto ao digitar [[ */
class MidiasPickerModal extends RhModal {
  constructor(app, onEscolher) {
    super(app);
    this.onEscolher = onEscolher;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Escolher mídia do cofre' });
    contentEl.createEl('p', { cls: 'rh-card-sub', text: 'Fotos em Mídias/Imagens e vídeos em Mídias/Vídeos. Clique para inserir a wikilink.' });
    const busca = contentEl.createEl('input', { cls: 'rh-picker-busca', type: 'text', placeholder: 'Buscar por nome...' });
    const grade = contentEl.createDiv({ cls: 'rh-picker-grade' });
    const arquivos = this.app.vault.getFiles().filter(f =>
      /^M[íi]dias\/(Imagens|V[íi]deos)\//.test(f.path) &&
      /\.(png|jpe?g|gif|webp|svg|mp4|webm|mov|mkv)$/i.test(f.extension));
    const desenhar = (filtro) => {
      grade.empty();
      const lista = arquivos.filter(f => !filtro || f.basename.toLowerCase().includes(filtro) || f.path.toLowerCase().includes(filtro));
      if (!lista.length) {
        grade.createEl('p', { text: arquivos.length ? 'Nenhum arquivo com esse nome.' : 'Nenhuma mídia encontrada em Mídias/Imagens ou Mídias/Vídeos.' });
        return;
      }
      for (const arquivo of lista) {
        const item = grade.createDiv({ cls: 'rh-picker-item' });
        const caminho = this.app.vault.adapter.getResourcePath(arquivo.path);
        if (arquivo.extension === 'mp4' || arquivo.extension === 'webm' || arquivo.extension === 'mov' || arquivo.extension === 'mkv') {
          const video = item.createEl('video', { cls: 'rh-picker-thumb' });
          video.setAttribute('src', caminho + '#t=0.1');
          video.setAttribute('muted', '');
          video.setAttribute('preload', 'metadata');
        } else {
          item.createEl('img', { cls: 'rh-picker-thumb', attr: { src: caminho } });
        }
        item.createEl('span', { cls: 'rh-picker-nome', text: arquivo.basename });
        item.addEventListener('click', () => { this.onEscolher(arquivo.basename); this.close(); });
      }
    };
    busca.addEventListener('input', () => desenhar(busca.value.trim().toLowerCase()));
    desenhar('');
  }
  onClose() { this.contentEl.empty(); }
}

class FormModal extends RhModal {
  constructor(app, titulo, campos, onSubmit) {
    super(app);
    this.titulo = titulo;
    this.campos = campos;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: this.titulo });
    const ligarPicker = (text, campo) => {
      const entrada = text.inputEl;
      entrada.addEventListener('input', () => {
        const valor = entrada.value;
        if (/\[\[$/.test(valor)) {
          new MidiasPickerModal(this.app, nome => {
            const novo = valor.replace(/\[\[$/, '[[' + nome + ']]');
            text.setValue(novo);
            campo._v = novo;
          }).open();
        }
      });
    };
    for (const campo of this.campos) {
      if (campo.type === 'multiselect') {
        contentEl.createEl('div', { cls: 'rh-campo-label', text: campo.label });
        const selecionados = new Set(Array.isArray(campo.value) ? campo.value : []);
        const linha = contentEl.createDiv({ cls: 'rh-multiselect' });
        for (const opcao of campo.options) {
          const botao = linha.createEl('button', {
            cls: 'rh-ms-chip' + (selecionados.has(opcao) ? ' ativo' : ''),
            type: 'button', text: opcao
          });
          botao.addEventListener('click', () => {
            if (selecionados.has(opcao)) { selecionados.delete(opcao); botao.classList.remove('ativo'); }
            else { selecionados.add(opcao); botao.classList.add('ativo'); }
            campo._v = [...selecionados];
          });
        }
        campo._v = [...selecionados];
        continue;
      }
      const s = new Setting(contentEl).setName(campo.label);
      if (campo.descricao) s.setDesc(campo.descricao);
      if (campo.type === 'select') {
        s.addDropdown(drop => {
          for (const op of campo.options) drop.addOption(String(op.value), String(op.label));
          drop.setValue(String(campo.value ?? ''));
          campo._controle = drop;
          campo._v = drop.getValue ? String(drop.getValue()) : String(campo.value ?? '');
          drop.onChange(v => { campo._v = v; });
        });
      } else if (campo.type === 'checkbox') {
        s.addToggle(toggle => {
          toggle.setValue(!!campo.value);
          campo._controle = toggle;
          campo._v = !!campo.value;
          toggle.onChange(v => { campo._v = v; });
        });
      } else if (campo.type === 'textarea') {
        s.addTextArea(text => {
          text.setValue(String(campo.value ?? ''));
          campo._controle = text;
          campo._v = String(campo.value ?? '');
          text.onChange(v => { campo._v = v; });
          ligarPicker(text, campo);
        });
      } else {
        s.addText(text => {
          if (campo.type === 'number') text.inputEl.type = 'number';
          if (campo.type === 'date') text.inputEl.type = 'date';
          text.setValue(String(campo.value ?? ''));
          campo._controle = text;
          campo._v = String(campo.value ?? '');
          text.setPlaceholder(campo.placeholder ?? '');
          text.onChange(v => { campo._v = v; });
          if (campo.type !== 'number' && campo.type !== 'date') ligarPicker(text, campo);
        });
      }
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('Salvar').setCta().onClick(async () => {
        const valores = {};
        for (const campo of this.campos) {
          // Alguns controles/selects mobile não dispararam onChange de forma
          // confiável; ao salvar, lê o valor atual do próprio controle.
          let atual;
          try {
            const controle = campo._controle;
            if (controle && typeof controle.getValue === 'function') atual = controle.getValue();
          } catch (e) { /* mantém o _v */ }
          valores[campo.key] = atual !== undefined ? atual : (campo._v !== undefined ? campo._v : campo.value);
        }
        await this.onSubmit(valores);
        this.close();
      }))
      .addButton(b => b.setButtonText('Cancelar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

class VincularModal extends RhModal {
  constructor(app, pilar, dados, onSalvar) {
    super(app);
    this.pilar = pilar;
    this.dados = dados;
    this.onSalvar = onSalvar;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Vínculos de ' + this.pilar.nome });
    contentEl.createEl('p', {
      text: 'Marque os projetos que alimentam este pilar. O progresso do pilar é a média do progresso de cada projeto — cada projeto pesa 1, mesmo com metas diferentes (cadeia: hábitos → metas → projetos → pilar).'
    });
    const escolhidasProjetos = new Set(this.pilar.projetoIds || []);
    contentEl.createEl('h3', { text: 'Metas (chegam pelos projetos)' });
    const vistas = new Set();
    for (const id of this.pilar.projetoIds || []) {
      const projeto = this.dados.projetos.find(p => p.id === id);
      if (!projeto) continue;
      for (const meta of metasDoProjeto(this.dados, projeto)) {
        if (vistas.has(meta.id)) continue;
        vistas.add(meta.id);
        contentEl.createEl('p', { text: '• ' + meta.nome + ' — ' + (projeto.nome) });
      }
    }
    if (!vistas.size) contentEl.createEl('p', { text: 'Nenhuma meta ainda: vincule um projeto que tenha metas.' });
    contentEl.createEl('h3', { text: 'Projetos' });
    for (const projeto of this.dados.projetos) {
      new Setting(contentEl).setName(projeto.nome).addToggle(t => {
        t.setValue(escolhidasProjetos.has(projeto.id));
        t.onChange(v => v ? escolhidasProjetos.add(projeto.id) : escolhidasProjetos.delete(projeto.id));
      });
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('Salvar').setCta().onClick(async () => {
        this.pilar.metaIds = [];
        this.pilar.projetoIds = [...escolhidasProjetos];
        await this.onSalvar();
        this.close();
      }))
      .addButton(b => b.setButtonText('Cancelar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Pop-up do dia ---------- */

class DiaModal extends RhModal {
  constructor(app, data, view) {
    super(app);
    this.data = data;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    contentEl.createEl('h2', {
      text: formatar(this.data, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    });
    const programados = d.habitos.filter(h => h.ativo !== false && ehDiaDe(h, this.data));
    const feitos = programados.filter(h => Number(valorDia(d, this.data, h.id)) > 0);
    contentEl.createEl('p', { text: feitos.length + ' de ' + programados.length + ' hábitos programados concluídos neste dia.' });

    for (const pilar of d.pilares) {
      const habs = programados.filter(h => h.pilar === pilar.id);
      if (!habs.length) continue;
      contentEl.createEl('h3', { text: ICONE_PILAR[pilar.id] + ' ' + pilar.nome });
      for (const h of habs) {
        const v = Number(valorDia(d, this.data, h.id)) || 0;
        const linha = contentEl.createDiv({ cls: 'rh-pop-linha' + (v ? ' feito' : '') });
        linha.createEl('span', {
          text: (v ? '✅' : '⬜') + ' ' + h.nome + (h.tipo === 'contador' ? ' (' + v + ')' : '')
        });
        linha.createEl('span', { cls: 'rh-pop-freq', text: rotuloFrequencia(h) });
      }
    }

    const treinos = d.registroTreinos.filter(t => t.data === this.data);
    if (treinos.length) {
      contentEl.createEl('h3', { text: '🏋 Treinos' });
      for (const t of treinos) {
        contentEl.createEl('p', { text: t.treino + ' · ' + t.duracao + ' min · ' + t.dificuldade + (t.observacao ? ' — ' + t.observacao : '') });
      }
    }
    if (!programados.length && !treinos.length) {
      contentEl.createEl('p', { text: 'Nenhum hábito programado e nenhum treino neste dia.' });
    }

    new Setting(contentEl)
      .addButton(b => b.setButtonText('Abrir este dia no Rastreador').setCta().onClick(() => {
        this.view.dataSelecionada = this.data;
        this.view.aba = 'hoje';
        this.view.pilarAberto = null;
        this.view.refresh();
        this.close();
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* Gráficos de linha reutilizáveis (metas e projetos) */
/* ---------- Curva dos Pilares (Histórico): 3 linhas no mesmo gráfico ---------- */
function renderizarCurvaPilares(contentEl, series) {
  const cores = ['#4fc3f7', '#ffd166', '#b48ef0']; // Corpo, Mente, Espírito
  const ns = 'http://www.w3.org/2000/svg';
  const rotulos = series[0]?.pontos.map(p => p.rotulo) || [];
  const n = rotulos.length;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 320 140');
  svg.setAttribute('class', 'rh-chart-linha rh-curva-pilares');
  // linhas de referência (100%, 70% equilíbrio, 40% atenção, 0%)
  for (const [valor, cor, trace] of [[100, '#2e9e6b', '4 3'], [70, '#86b2d6', '3 4'], [40, '#d9a441', '3 4'], [0, '#55799a', '4 3']]) {
    const y = 118 - valor * 1.02;
    const linha = document.createElementNS(ns, 'line');
    linha.setAttribute('x1', '12'); linha.setAttribute('x2', '310');
    linha.setAttribute('y1', String(y)); linha.setAttribute('y2', String(y));
    linha.setAttribute('stroke', cor); linha.setAttribute('stroke-opacity', '0.45');
    linha.setAttribute('stroke-width', '1'); linha.setAttribute('stroke-dasharray', trace);
    svg.appendChild(linha);
    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', '13'); txt.setAttribute('y', String(Math.max(9, y - 3)));
    txt.setAttribute('fill', cor); txt.setAttribute('font-size', '7');
    txt.textContent = valor + '%';
    svg.appendChild(txt);
  }
  const x = i => 26 + i * (280 / Math.max(1, n - 1));
  const y = v => 118 - v * 1.02;
  series.forEach((s, si) => {
    const pontos = s.pontos.map((p, i) => ({ x: x(i), y: y(p.valor) }));
    const linha = document.createElementNS(ns, 'polyline');
    linha.setAttribute('points', pontos.map(p => p.x + ',' + p.y).join(' '));
    linha.setAttribute('fill', 'none');
    linha.setAttribute('stroke', cores[si % cores.length]);
    linha.setAttribute('stroke-width', '2');
    svg.appendChild(linha);
    pontos.forEach((p, i) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', String(p.x)); c.setAttribute('cy', String(p.y));
      c.setAttribute('r', i === pontos.length - 1 ? '4' : '2.5');
      c.setAttribute('fill', cores[si % cores.length]);
      const tit = document.createElementNS(ns, 'title');
      tit.textContent = s.nome + ' · ' + s.pontos[i].rotulo + ': ' + s.pontos[i].valor + '%';
      c.appendChild(tit); svg.appendChild(c);
    });
  });
  contentEl.appendChild(svg);
  const legenda = contentEl.createDiv({ cls: 'rh-curva-legenda' });
  series.forEach((s, si) => {
    const chip = legenda.createEl('span', { cls: 'rh-curva-chip' });
    chip.style.borderColor = cores[si % cores.length];
    chip.createEl('i', { cls: 'rh-curva-ponto' }).style.background = cores[si % cores.length];
    chip.appendChild(document.createTextNode(s.nome + ' ' + (s.pontos[s.pontos.length - 1]?.valor ?? 0) + '%'));
  });
  contentEl.createEl('div', {
    cls: 'rh-chart-nota',
    text: 'Cada mês é avaliado com a mesma cadeia (hábitos → metas → projetos → pilar). Linha tracejada: 100% alvo, 70% equilíbrio, 40% atenção.'
  });
}
function renderizarGraficos(contentEl, series) {
  const corDaSerie = pontos => {
    const atual = pontos[pontos.length - 1].valor;
    const anterior = pontos.length > 1 ? pontos[pontos.length - 2].valor : atual;
    if (atual >= 100 || atual > anterior) return '#4caf7d';
    if (atual < anterior) return '#e06c6c';
    return '#d9a441';
  };
  const seta = (atual, anterior) => atual > anterior ? '▲' : atual < anterior ? '▼' : '—';

  const desenhar = (detalhes, id, pontos) => {
    const cor = corDaSerie(pontos);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 300 110');
    svg.setAttribute('class', 'rh-chart-linha');

    const defs = document.createElementNS(ns, 'defs');
    const grad = document.createElementNS(ns, 'linearGradient');
    grad.setAttribute('id', 'rh-grad-' + id);
    grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0');
    grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
    const p1 = document.createElementNS(ns, 'stop');
    p1.setAttribute('offset', '0%'); p1.setAttribute('stop-color', cor); p1.setAttribute('stop-opacity', '0.45');
    const p2 = document.createElementNS(ns, 'stop');
    p2.setAttribute('offset', '100%'); p2.setAttribute('stop-color', cor); p2.setAttribute('stop-opacity', '0.03');
    grad.append(p1, p2); defs.appendChild(grad); svg.appendChild(defs);

    const coords = pontos.map((item, i) => ({
      x: 20 + i * (260 / Math.max(1, pontos.length - 1)),
      y: 100 - item.valor * 0.8,
      valor: item.valor
    }));
    const area = document.createElementNS(ns, 'path');
    area.setAttribute('d', 'M ' + coords[0].x + ',100 L ' +
      coords.map(p => p.x + ',' + p.y).join(' L ') +
      ' L ' + coords[coords.length - 1].x + ',100 Z');
    area.setAttribute('fill', 'url(#rh-grad-' + id + ')');
    svg.appendChild(area);

    const alvo = document.createElementNS(ns, 'line');
    alvo.setAttribute('x1', '12'); alvo.setAttribute('y1', '20');
    alvo.setAttribute('x2', '288'); alvo.setAttribute('y2', '20');
    alvo.setAttribute('stroke', 'var(--text-muted)');
    alvo.setAttribute('stroke-width', '1');
    alvo.setAttribute('stroke-dasharray', '4 3');
    svg.appendChild(alvo);
    const txtAlvo = document.createElementNS(ns, 'text');
    txtAlvo.setAttribute('x', '14'); txtAlvo.setAttribute('y', '15');
    txtAlvo.setAttribute('fill', 'var(--text-muted)');
    txtAlvo.setAttribute('font-size', '8');
    txtAlvo.textContent = 'alvo 100%';
    svg.appendChild(txtAlvo);

    const linha = document.createElementNS(ns, 'polyline');
    linha.setAttribute('points', coords.map(p => p.x + ',' + p.y).join(' '));
    linha.setAttribute('fill', 'none');
    linha.setAttribute('stroke', cor);
    linha.setAttribute('stroke-width', '2');
    svg.appendChild(linha);

    coords.forEach((p, i) => {
      const circulo = document.createElementNS(ns, 'circle');
      const ultimo = i === coords.length - 1;
      circulo.setAttribute('cx', String(p.x));
      circulo.setAttribute('cy', String(p.y));
      circulo.setAttribute('r', ultimo ? '5' : '3');
      circulo.setAttribute('fill', cor);
      circulo.setAttribute('stroke', 'var(--background-primary)');
      circulo.setAttribute('stroke-width', '1');
      svg.appendChild(circulo);
      if (p.valor >= 100) {
        const check = document.createElementNS(ns, 'text');
        check.setAttribute('x', String(p.x - 3));
        check.setAttribute('y', String(Math.max(10, p.y - 8)));
        check.setAttribute('fill', '#4caf7d');
        check.setAttribute('font-size', '10');
        check.textContent = '✓';
        svg.appendChild(check);
      }
    });
    detalhes.appendChild(svg);

    const setas = detalhes.createDiv({ cls: 'rh-chart-setas' });
    for (let i = 0; i < pontos.length; i++) {
      const delta = i > 0 ? pontos[i].valor - pontos[i - 1].valor : 0;
      const simbolo = i === 0 ? '•' : seta(pontos[i].valor, pontos[i - 1].valor);
      const classe = i === 0 ? '' : delta > 0 ? ' subiu' : delta < 0 ? ' desceu' : '';
      setas.createEl('span', {
        cls: 'rh-chart-seta' + classe,
        text: pontos[i].rotulo + ' ' + simbolo + ' ' + pontos[i].valor + '%'
      });
    }
    detalhes.createEl('div', {
      cls: 'rh-chart-nota',
      text: 'Linha tracejada = alvo (100%). ✓ = meta atingida no período. Setas mostram a variação.'
    });
  };

  for (const serie of series) {
    const pontos = serie.pontos;
    const atual = pontos[pontos.length - 1].valor;
    const anterior = pontos.length > 1 ? pontos[pontos.length - 2].valor : atual;
    const detalhes = contentEl.createEl('details', { cls: 'rh-chart-card' });
    if (serie.aberto) detalhes.open = true;
    const resumo = detalhes.createEl('summary', { cls: 'rh-chart-sumario' });
    resumo.createEl('span', { cls: 'rh-chart-titulo', text: serie.titulo });
    resumo.createEl('span', { cls: 'rh-chart-atual', text: atual + '% ' + seta(atual, anterior) });
    desenhar(detalhes, serie.id, pontos);
  }
}

/* ---------- Formulário de pilar (permite criar/editar em cofre novo) ---------- */

class PilarModal extends RhModal {
  constructor(app, pilar, view) {
    super(app);
    this.pilar = pilar;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    // Pilar novo: objeto provisório criado já, para a capa (imagem/GIF) poder
    // ser anexada na mesma tela. Cancelar sem salvar remove o provisório.
    let p = this.pilar;
    let temporario = null;
    if (!p) {
      temporario = {
        id: uid('pilar'), nome: '', descricao: '',
        icone: '⭐', cor: '#4fc3f7', metaIds: [], projetoIds: [], capa: ''
      };
      p = temporario;
      d.pilares.push(p);
    }
    let salvou = false;
    contentEl.createEl('h2', { text: this.pilar ? 'Editar pilar' : 'Novo pilar' });
    if (p.capa) {
      criarCapa(contentEl, p.capa, 'rh-detalhe-capa', 'Capa do pilar ' + (p.nome || ''), this.view.plugin);
    }
    contentEl.createEl('h3', { text: 'Capa do pilar (imagem, GIF ou vídeo em loop)' });
    const acoesCapa = contentEl.createDiv({ cls: 'rh-calendario-acoes' });
    const btnCapa = el('button', 'rh-botao primario', '📷 Anexar/trocar capa (imagem/GIF/vídeo)');
    btnCapa.addEventListener('click', () => {
      this.view.plugin.anexarArquivo('capa', p, 'capa', () => this.onOpen());
    });
    acoesCapa.appendChild(btnCapa);
    const btnRemover = el('button', 'rh-botao', '⊘ Remover capa');
    btnRemover.disabled = !p.capa;
    btnRemover.addEventListener('click', async () => {
      p.capa = '';
      await this.view.plugin.salvar();
      this.onOpen();
    });
    acoesCapa.appendChild(btnRemover);
    const campos = [
      { key: 'nome', label: 'Nome', value: p.nome || '' },
      { key: 'descricao', label: 'Descrição', value: p.descricao || '' },
      { key: 'icone', label: 'Ícone (emoji)', value: p.icone || '⭐' },
      { key: 'cor', label: 'Cor (ex.: #4fc3f7)', value: p.cor || '#4fc3f7' }
    ];
    for (const campo of campos) {
      const s = new Setting(contentEl).setName(campo.label);
      s.addText(text => {
        text.setValue(String(campo.value ?? ''));
        text.onChange(v => { p[campo.key] = v; });
      });
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('Salvar').setCta().onClick(async () => {
        salvou = true;
        if (!p.capa) p.capa = '';
        await this.view.plugin.salvar();
        this.close();
        this.view.refresh();
      }))
      .addButton(b => b.setButtonText('Cancelar').onClick(() => {
        // Cancelar um pilar novo sem capa: remove o provisório (não fica órfão)
        if (temporario && !salvou && !temporario.capa) {
          const idx = d.pilares.indexOf(temporario);
          if (idx >= 0) d.pilares.splice(idx, 1);
        }
        this.close();
      }));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de um hábito (abre ao clicar no nome, bom no celular) ---------- */

class HabitoModal extends RhModal {
  constructor(app, habito, view) {
    super(app);
    this.habito = habito;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    const h = this.habito;
    const seq = sequencia(d, h);
    const tarefa = (d.tarefas || []).find(t => t.habitoId === h.id);
    const pilar = PILARES.find(p => p.id === h.pilar);
    contentEl.createEl('h2', { text: (h.ativo === false ? '○ ' : '') + h.nome });
    const campos = [
      ['Pilar', (ICONE_PILAR[h.pilar] || '') + ' ' + (pilar ? pilar.nome : h.pilar)],
      ['Tipo', h.tipo === 'contador' ? 'Contador' : 'Checkbox'],
      ['Frequência', rotuloFrequencia(h)],
      ['Meta diária', String(Number(h.metaDiaria) || 1)],
      ['Qtd. Feito (acumulado)', String(tarefa?.quantidade || 0)],
      ['Sequência atual', seq.atual + ' 🔥'],
      ['Recorde', String(seq.recorde)],
      ['Status', h.ativo === false ? 'Inativo' : 'Ativo']
    ];
    for (const [rotulo, valor] of campos) new Setting(contentEl).setName(rotulo).setDesc(valor);
    const n = Math.max(7, Math.min(14, Number(d.settings.diasHistorico) || 14));
    contentEl.createEl('h3', { text: 'Últimos ' + n + ' dias' });
    const faixa = contentEl.createDiv({ cls: 'rh-meta-faixa' });
    for (let i = n - 1; i >= 0; i--) {
      const data = deslocar(chaveHoje(), -i);
      const v = valorDia(d, data, h.id);
      const cel = faixa.createDiv({ cls: 'rh-meta-dia' + (v ? ' ativo' : '') });
      cel.title = data + ': ' + (v ? (h.tipo === 'contador' ? v + 'x' : 'feito') : 'sem registro');
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('✎ Editar').setCta().onClick(() => {
        this.close();
        this.view.modalHabito(h);
      }))
      .addButton(b => b.setButtonText('Excluir').setWarning().onClick(() => {
        new ConfirmModal(this.app, 'Excluir o hábito "' + h.nome + '"?', () => {
          const dd = this.view.plugin.dados;
          dd.habitos = dd.habitos.filter(x => x.id !== h.id);
          dd.tarefas = dd.tarefas.filter(t => t.habitoId !== h.id);
          this.view.plugin.salvar();
          this.close();
          this.view.refresh();
        }, 'Excluir hábito').open();
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de uma meta ---------- */

class MetaModal extends RhModal {
  constructor(app, meta, view) {
    super(app);
    this.meta = meta;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    const meta = this.meta;
    const calc = calcMeta(d, meta);
    const projeto = d.projetos.find(p => p.id === meta.projetoId);
    const habito = d.habitos.find(h => h.id === meta.habitoId);

    contentEl.createEl('h2', { text: meta.nome });
    if (meta.capa) {
      criarCapa(contentEl, meta.capa, 'rh-detalhe-capa', 'Capa de ' + meta.nome, this.view.plugin);
    }
    const cabecalho = contentEl.createDiv({ cls: 'rh-meta-detalhe-topo' });
    cabecalho.createEl('span', { cls: 'rh-grande', text: calc.pct + '%' });
    cabecalho.createEl('span', {
      cls: 'rh-card-sub',
      text: calc.feito + ' / ' + calc.alvo + ' · mês ' + (meta.mes || '—') +
        (meta.origem === 'livros' ? ' (livros no mês)' : '')
    });
    if (calc.atingida) cabecalho.createEl('span', { cls: 'rh-status ok', text: '🎯 META ATINGIDA' });
    const barra = contentEl.createDiv({ cls: 'rh-barra' });
    const preenchimento = barra.createDiv({ cls: 'rh-barra-preenchimento' + (calc.atingida ? ' sucesso' : '') });
    preenchimento.style.width = calc.pct + '%';

    const finalCalc = calcMetaFinal(d, meta);
    if (finalCalc) {
      contentEl.createEl('h3', { text: 'Objetivo final' });
      const topoFinal = contentEl.createDiv({ cls: 'rh-meta-detalhe-topo' });
      topoFinal.createEl('span', { cls: 'rh-grande', text: finalCalc.pct + '%' });
      topoFinal.createEl('span', {
        cls: 'rh-card-sub',
        text: meta.origem === 'livros'
          ? finalCalc.feito + ' / ' + finalCalc.alvo + ' · janela ' +
            (meta.dataInicio || 'início') + ' → ' + (meta.dataFim || 'hoje')
          : finalCalc.feito + ' / ' + finalCalc.alvo + ' desde ' +
            (meta.dataInicio || (meta.mes ? meta.mes + '-01' : '—'))
      });
      if (finalCalc.atingida) topoFinal.createEl('span', { cls: 'rh-status ok', text: '🎯 FINALIZADO' });
      const barraFinal = contentEl.createDiv({ cls: 'rh-barra' });
      const preenchimentoFinal = barraFinal.createDiv({
        cls: 'rh-barra-preenchimento' + (finalCalc.atingida ? ' sucesso' : '')
      });
      preenchimentoFinal.style.width = finalCalc.pct + '%';
      contentEl.createEl('div', {
        cls: 'rh-chart-nota',
        text: 'Acumulado desde a data de início, somando o Qtd. Feito de cada mês.'
      });
    }

    contentEl.createEl('h3', { text: 'Definição' });
    const linhas = [
      ['Origem do Qtd. Feito', meta.origem === 'manual' ? 'Lançamento manual'
        : meta.origem === 'livros' ? 'Livros concluídos (Biblioteca)' : 'Contador do hábito'],
      ['Hábito', habito ? habito.nome : '—'],
      ['Qtd. Meta', String(calc.alvo)],
      ['Meta final', meta.metaFinal ? String(meta.metaFinal) : '—'],
      ['Data de início', meta.dataInicio || (meta.mes ? meta.mes + '-01' : '—')],
      ['Prazo final', meta.dataFim || '—'],
      ['Situação do prazo', meta.dataFim
        ? (metaVencida(meta) ? '⏰ VENCIDA em ' + meta.dataFim
          : (meta.concluida
            ? (meta.concluidaEm <= meta.dataFim ? '✅ concluída no prazo' : '⌛ concluída fora do prazo')
            : '⏳ em andamento (vence ' + meta.dataFim + ')'))
        : 'sem prazo (meta fixa)'],
      ['Recompensa de prazo', meta.recompensaPrazo
        ? '+' + meta.recompensaPrazo.xp + ' XP · +' + meta.recompensaPrazo.moedas + ' moedas (' + meta.recompensaPrazo.em + ')'
        : '—'],
      ['Penalidade de prazo', meta.penalidadePrazo
        ? meta.penalidadePrazo.xp + ' XP (' + meta.penalidadePrazo.em + ')'
        : '—'],
      ['Mês', meta.mes || '—'],
      ['Projeto', projeto ? projeto.nome : '—'],
      ['Tipo', meta.tipo || '—'],
      ['Recompensa', meta.recompensa || '—']
    ];
    for (const [rotulo, valor] of linhas) new Setting(contentEl).setName(rotulo).setDesc(valor);

    if (meta.origem === 'livros') {
      const mesChave = meta.mes || chaveHoje().slice(0, 7);
      const noMes = livrosNoMes(mesChave);
      contentEl.createEl('h3', { text: 'Livros concluídos no mês (' + mesChave + ')' });
      if (!noMes.length) contentEl.createEl('p', { cls: 'rh-card-sub', text: 'Nenhum livro concluído neste mês ainda.' });
      for (const l of noMes) {
        const linhaMes = contentEl.createDiv({ cls: 'rh-pop-linha feito' });
        linhaMes.createEl('span', { text: l.data + ' · ' + l.titulo });
      }
      contentEl.createEl('h3', { text: 'Livros concluídos na janela' });
      const naJanela = livrosDaJanela(meta);
      if (!naJanela.length) {
        contentEl.createEl('p', {
          cls: 'rh-card-sub',
          text: 'Nenhum livro concluído dentro da janela ainda. Conclua um livro na Biblioteca (páginas = total) ou preencha a Data de Término na nota.'
        });
      }
      for (const l of naJanela) {
        const linha = contentEl.createDiv({ cls: 'rh-pop-linha feito' });
        linha.createEl('span', { text: l.data + ' · ' + l.titulo });
      }
      if (CACHE_LIVROS_CONCLUIDOS.length > naJanela.length) {
        contentEl.createEl('p', {
          cls: 'rh-card-sub',
          text: (CACHE_LIVROS_CONCLUIDOS.length - naJanela.length) + ' livro(s) concluído(s) fora da janela.'
        });
      }
    } else {
      contentEl.createEl('h3', { text: 'Acompanhamento do mês' });
      const mes = meta.mes || chaveHoje().slice(0, 7);
      const [ano, m] = mes.split('-').map(Number);
      const totalDias = new Date(ano, m, 0).getDate();
      const faixa = contentEl.createDiv({ cls: 'rh-meta-faixa' });
      let acumulado = 0;
      for (let dia = 1; dia <= totalDias; dia++) {
        const chave = mes + '-' + String(dia).padStart(2, '0');
        let valorDiaMeta = 0;
        if (meta.origem === 'manual') {
          valorDiaMeta = (meta.lancamentos || []).filter(l => l.data === chave)
            .reduce((s, l) => s + (Number(l.valor) || 0), 0);
        } else if (habito) {
          valorDiaMeta = Number(valorDia(d, chave, habito.id)) || 0;
        }
        acumulado += valorDiaMeta;
        const nivel = calc.alvo ? Math.min(100, Math.round(acumulado / calc.alvo * 100)) : 0;
        const celula = faixa.createDiv({ cls: 'rh-meta-dia' + (valorDiaMeta ? ' ativo' : '') });
        celula.style.setProperty('--nivel', nivel + '%');
        celula.title = chave + ': ' + (valorDiaMeta ? '+' + valorDiaMeta : 'sem registro') +
          ' · acumulado ' + acumulado + '/' + calc.alvo;
      }
      contentEl.createEl('p', {
        cls: 'rh-card-sub',
        text: 'Cada quadrado é um dia do mês; quanto mais escuro, maior o acumulado em relação ao alvo.'
      });
    }

    if (meta.origem === 'manual') {
      contentEl.createEl('h3', { text: 'Lançamentos' });
      const lancamentos = (meta.lancamentos || []).slice().reverse();
      if (!lancamentos.length) contentEl.createEl('p', { text: 'Nenhum lançamento ainda.' });
      for (const l of lancamentos) {
        const linha = contentEl.createDiv({ cls: 'rh-pop-linha feito' });
        linha.createEl('span', {
          text: l.data + ' · +' + l.valor + (l.observacao ? ' — ' + l.observacao : '')
        });
      }
    }

    this.adicionarGraficos(contentEl, meta, d);
    if (meta.origem !== 'livros') this.adicionarHistoricoMensal(contentEl, meta, d);

    new Setting(contentEl)
      .setName('Meta concluída (arquivar)')
      .setDesc(meta.concluida
        ? 'Arquivada em ' + (meta.concluidaEm || '—') + ' · ' +
          (meta.resultado === 'sucesso' ? '🏆 cumprida' : '💀 fracassada') +
          ' · fora do progresso do projeto'
        : 'Marque quando não for mais trabalhar nela: sai do progresso e recebe o selo de cumprida ou fracassada')
      .addToggle(t => t.setValue(!!meta.concluida).onChange(async valor => {
        await definirConclusaoMeta(this.view.plugin, meta, valor);
        this.onOpen();
      }));
    if (metaVencida(meta) && !meta.prazoEstendido) {
      new Setting(contentEl)
        .setName('Prazo vencido')
        .setDesc('Renegocie o prazo uma vez sem punição: a penalidade de XP é devolvida.')
        .addButton(b => b.setButtonText('⏳ Renegociar prazo').onClick(() => {
          new FormModal(this.app, 'Renegociar prazo — ' + meta.nome, [
            { key: 'dataFim', label: 'Novo prazo final (AAAA-MM-DD)', type: 'date', value: deslocar(chaveHoje(), 30) }
          ], async v => {
            await renegociarPrazoMeta(this.view.plugin, meta, v.dataFim);
            this.onOpen();
          }).open();
        }));
    }

    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar/trocar capa (imagem/vídeo)').onClick(() => {
        this.view.plugin.anexarArquivo('capa', meta, 'capa', () => this.onOpen());
      }))
      .addButton(b => b.setButtonText('⊘ Remover capa').setDisabled(!meta.capa).onClick(async () => {
        meta.capa = '';
        await this.view.plugin.salvar();
        this.onOpen();
      }))
      .addButton(b => b.setButtonText('✎ Editar definição').setCta().onClick(() => {
        this.close();
        this.view.modalMeta(meta);
      }))
      .addButton(b => b.setButtonText('＋ Lançar').setDisabled(meta.origem !== 'manual').onClick(() => {
        this.close();
        this.view.modalLancamento(meta);
      }))
      .addButton(b => b.setButtonText('Abrir projeto').setDisabled(!projeto).onClick(() => {
        this.view.aba = 'projetos';
        this.view.refresh();
        this.close();
      }))
      .addButton(b => b.setButtonText('Excluir').setWarning().onClick(() => {
        new ConfirmModal(this.app, 'Excluir a meta "' + meta.nome + '"?', () => {
          const dd = this.view.plugin.dados;
          dd.metas = dd.metas.filter(x => x.id !== meta.id);
          for (const p of dd.projetos) p.metaIds = (p.metaIds || []).filter(id => id !== meta.id);
          for (const t of dd.tarefas) t.metaIds = (t.metaIds || []).filter(id => id !== meta.id);
          for (const p of dd.pilares) p.metaIds = (p.metaIds || []).filter(id => id !== meta.id);
          this.view.plugin.salvar();
          this.close();
          this.view.refresh();
        }, 'Excluir meta').open();
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }

  adicionarGraficos(contentEl, meta, d) {
    contentEl.createEl('h3', { text: 'Acompanhamento da meta' });
    const meses = ultimosMeses(12);
    const porGrupo = grupos => grupos.map(g => ({
      rotulo: g.length === 1 ? NOMES_MESES[Number(g[0].slice(5)) - 1] : rotuloPeriodo(g),
      valor: pctPeriodoMeta(d, meta, g)
    }));
    renderizarGraficos(contentEl, [
      { id: 'meta-mensal', titulo: '📊 Mensal',
        pontos: meses.map(m => ({ rotulo: NOMES_MESES[Number(m.slice(5)) - 1], valor: pctPeriodoMeta(d, meta, [m]) })),
        aberto: true },
      { id: 'meta-bimestral', titulo: '🥧 Bimestral', pontos: porGrupo(gruposPeriodos(meses, 2)), aberto: false },
      { id: 'meta-trimestral', titulo: '📈 Trimestral', pontos: porGrupo(gruposPeriodos(meses, 3)), aberto: false }
    ]);
  }

  adicionarHistoricoMensal(contentEl, meta, d) {
    const inicio = meta.dataInicio || (meta.mes ? meta.mes + '-01' : chaveHoje().slice(0, 7) + '-01');
    const mesAtual = chaveHoje().slice(0, 7);
    const meses = mesesDesde(inicio, mesAtual).filter(m => m < mesAtual);
    const detalhes = contentEl.createEl('details', { cls: 'rh-chart-card' });
    const resumo = detalhes.createEl('summary', { cls: 'rh-chart-sumario' });
    const alvo = Number(meta.qtdMeta) || 1;
    const batidas = meses.filter(m => feitoMetaNoMes(d, meta, m) >= alvo).length;
    resumo.createEl('span', {
      cls: 'rh-chart-titulo',
      text: '🗓 Histórico mensal — ' + batidas + '/' + meses.length + ' metas batidas'
    });
    if (!meses.length) {
      detalhes.createEl('p', { text: 'Nenhum mês concluído ainda. O histórico aparece aqui após a virada do mês.' });
      return;
    }
    const porAno = {};
    for (const mes of meses) {
      const ano = mes.slice(0, 4);
      (porAno[ano] = porAno[ano] || []).push(mes);
    }
    for (const [ano, lista] of Object.entries(porAno)) {
      detalhes.createEl('h3', { text: ano });
      for (const mes of lista) {
        const feito = feitoMetaNoMes(d, meta, mes);
        const pct = Math.min(100, Math.round(feito / alvo * 100));
        const batida = feito >= alvo;
        const linha = detalhes.createDiv({ cls: 'rh-pop-linha' + (batida ? ' feito' : '') });
        linha.createEl('span', {
          text: NOMES_MESES[Number(mes.slice(5)) - 1] + ' — ' + feito + '/' + alvo + ' (' + pct + '%)'
        });
        linha.createEl('span', {
          cls: 'rh-status ' + (batida ? 'ok' : 'ruim'),
          text: batida ? '✅ BATIDA' : '❌ NÃO BATIDA'
        });
      }
    }
  }

  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de um projeto ---------- */

function prazoInfo(projeto) {
  if (!projeto.inicio || !projeto.fim) return null;
  const total = diasEntre(projeto.inicio, projeto.fim);
  const passados = diasEntre(projeto.inicio, chaveHoje());
  const restantes = diasEntre(chaveHoje(), projeto.fim);
  const decorrido = total > 0
    ? Math.max(0, Math.min(100, Math.round(passados / total * 100))) : 0;
  return { total, passados, restantes, decorrido };
}
function statusProjetoAuto(d, projeto) {
  const calc = calcProjeto(d, projeto);
  if (calc.pct >= 100) return { texto: '🏁 Concluído', classe: 'ok' };
  if (!projeto.inicio && !projeto.fim) {
    return { texto: projeto.status || 'Em andamento', classe: 'atencao' };
  }
  if (projeto.fim && chaveHoje() > projeto.fim) return { texto: '⚠ Atrasado', classe: 'ruim' };
  if (projeto.inicio && chaveHoje() < projeto.inicio) return { texto: 'Não iniciado', classe: 'atencao' };
  return { texto: 'Em andamento', classe: 'ok' };
}
function ritmoProjeto(projeto, calc, info) {
  if (!info) return null;
  if (calc.pct >= 100) return { texto: '✅ Meta cumprida antes do prazo', classe: 'ok' };
  if (calc.pct >= info.decorrido) return { texto: '✅ No ritmo do prazo', classe: 'ok' };
  return { texto: '⚠ Atrás do prazo', classe: 'ruim' };
}

class ProjetoModal extends RhModal {
  constructor(app, projeto, view) {
    super(app);
    this.projeto = projeto;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    const projeto = this.projeto;
    const calc = calcProjeto(d, projeto);
    const info = prazoInfo(projeto);
    const status = statusProjetoAuto(d, projeto);
    const ritmo = ritmoProjeto(projeto, calc, info);
    const pilar = d.pilares.find(p => (p.projetoIds || []).includes(projeto.id));

    contentEl.createEl('h2', { text: projeto.nome });
    if (projeto.capa) {
      criarCapa(contentEl, projeto.capa, 'rh-detalhe-capa', 'Capa de ' + projeto.nome, this.view.plugin);
    }
    const topo = contentEl.createDiv({ cls: 'rh-meta-detalhe-topo' });
    topo.createEl('span', { cls: 'rh-grande', text: calc.pct + '%' });
    topo.createEl('span', { cls: 'rh-card-sub', text: calc.metas.length + ' metas · ' + (projeto.areas || []).join(' · ') });
    topo.createEl('span', { cls: 'rh-status ' + status.classe, text: status.texto });
    const barra = contentEl.createDiv({ cls: 'rh-barra' });
    const preenchimento = barra.createDiv({ cls: 'rh-barra-preenchimento' + (calc.pct >= 100 ? ' sucesso' : '') });
    preenchimento.style.width = calc.pct + '%';

    contentEl.createEl('h3', { text: 'Prazo e ritmo' });
    contentEl.createEl('p', {
      text: (projeto.inicio ? formatar(projeto.inicio, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—') +
        ' → ' + (projeto.fim ? formatar(projeto.fim, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—')
    });
    if (info) {
      contentEl.createEl('p', { text: 'Prazo decorrido: ' + info.decorrido + '% · ' +
        (info.restantes >= 0 ? 'faltam ' + info.restantes + ' dias' : 'venceu há ' + Math.abs(info.restantes) + ' dias') });
      if (ritmo) contentEl.createEl('span', { cls: 'rh-status ' + ritmo.classe, text: ritmo.texto });
      const linhaPrazo = contentEl.createDiv({ cls: 'rh-barra' });
      const barraPrazo = linhaPrazo.createDiv({ cls: 'rh-barra-preenchimento prazo' });
      barraPrazo.style.width = info.decorrido + '%';
      contentEl.createEl('div', { cls: 'rh-chart-nota', text: 'Barra cinza = tempo decorrido; barra colorida acima = progresso das metas.' });
    }

    contentEl.createEl('h3', { text: 'Definição' });
    const linhas = [
      ['Áreas', (projeto.areas || []).join(', ') || '—'],
      ['Status cadastrado', projeto.status || '—'],
      ['Vision Board', projeto.visionBoard || '—'],
      ['Início', projeto.inicio || '—'],
      ['Fim', projeto.fim || '—']
    ];
    for (const [rotulo, valor] of linhas) new Setting(contentEl).setName(rotulo).setDesc(valor);

    new Setting(contentEl).setName('Pilar vinculado').addDropdown(drop => {
      for (const op of [{ value: '', label: '— nenhum —' }]
        .concat(d.pilares.map(x => ({ value: x.id, label: x.nome })))) {
        drop.addOption(op.value, op.label);
      }
      drop.setValue(pilar ? pilar.id : '');
      drop.onChange(async id => {
        for (const x of d.pilares) {
          x.projetoIds = (x.projetoIds || []).filter(pid => pid !== projeto.id);
        }
        if (id) {
          const destino = d.pilares.find(x => x.id === id);
          if (destino) destino.projetoIds = [...(destino.projetoIds || []), projeto.id];
        }
        await this.view.plugin.salvar();
        this.close();
        new ProjetoModal(this.app, projeto, this.view).open();
      });
    });

    contentEl.createEl('h3', { text: 'Metas do projeto' });
    if (!calc.metas.length) contentEl.createEl('p', { text: 'Nenhuma meta vinculada a este projeto.' });
    for (const meta of calc.metas) {
      const mc = calcMeta(d, meta);
      const linha = contentEl.createDiv({ cls: 'rh-meta-link' + (mc.atingida ? ' concluida' : '') });
      linha.createEl('span', { text: meta.nome + ' — ' + mc.feito + '/' + mc.alvo + ' (' + mc.pct + '%)' });
      linha.createEl('span', { cls: 'rh-meta-link-seta', text: '›' });
      linha.addEventListener('click', () => { this.close(); new MetaModal(this.app, meta, this.view).open(); });
    }

    this.adicionarGraficoProjeto(contentEl, projeto, d);

    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar/trocar capa (imagem/vídeo)').onClick(() => {
        this.view.plugin.anexarArquivo('capa', projeto, 'capa', () => this.onOpen());
      }))
      .addButton(b => b.setButtonText('⊘ Remover capa').setDisabled(!projeto.capa).onClick(async () => {
        projeto.capa = '';
        await this.view.plugin.salvar();
        this.onOpen();
      }))
      .addButton(b => b.setButtonText('✎ Editar definição').setCta().onClick(() => {
        this.close();
        this.view.modalProjeto(projeto);
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }

  adicionarGraficoProjeto(contentEl, projeto, d) {
    contentEl.createEl('h3', { text: 'Acompanhamento do projeto' });
    const meses = ultimosMeses(12);
    const porGrupo = grupos => grupos.map(g => ({
      rotulo: g.length === 1 ? NOMES_MESES[Number(g[0].slice(5)) - 1] : rotuloPeriodo(g),
      valor: pctProjetoNoPeriodo(d, projeto, g)
    }));
    renderizarGraficos(contentEl, [
      { id: 'proj-mensal', titulo: '📊 Mensal',
        pontos: meses.map(m => ({ rotulo: NOMES_MESES[Number(m.slice(5)) - 1], valor: pctProjetoNoPeriodo(d, projeto, [m]) })),
        aberto: true },
      { id: 'proj-bimestral', titulo: '🥧 Bimestral', pontos: porGrupo(gruposPeriodos(meses, 2)), aberto: false },
      { id: 'proj-trimestral', titulo: '📈 Trimestral', pontos: porGrupo(gruposPeriodos(meses, 3)), aberto: false }
    ]);
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de um exercício ---------- */

class ExercicioModal extends RhModal {
  constructor(app, exercicio, view) {
    super(app);
    this.exercicio = exercicio;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const ex = this.exercicio;
    contentEl.createEl('h2', { text: ex.nome });
    for (const grupo of (ex.grupos || [])) {
      contentEl.createEl('span', { cls: 'rh-chip', text: grupo });
    }
    const treino = (this.view.plugin.dados.treinos || []).find(t => t.id === ex.treinoId ||
      (t.exercicios || []).some(x => x.nome === ex.nome));
    new Setting(contentEl).setName('Treino').setDesc(treino ? treino.nome : '—');
    new Setting(contentEl).setName('Séries').setDesc(String(ex.series ?? '—'));
    new Setting(contentEl).setName('Repetições').setDesc(String(ex.repeticoes ?? '—'));
    new Setting(contentEl).setName('Peso').setDesc(String(ex.peso || '—'));
    new Setting(contentEl).setName('Observação').setDesc(String(ex.observacao || '—'));

    if (ex.fotoArquivo) {
      contentEl.createEl('h3', { text: 'Foto' });
      const img = contentEl.createEl('img', { cls: 'rh-midia-preview' });
      img.src = this.view.plugin.recursoMidia(ex.fotoArquivo, 'foto');
    }
    if (ex.videoArquivo) {
      contentEl.createEl('h3', { text: 'Vídeo (arquivo)' });
      const video = contentEl.createEl('video', { cls: 'rh-midia-preview' });
      video.src = this.view.plugin.recursoMidia(ex.videoArquivo, 'video');
      video.setAttribute('controls', '');
    }
    if (ex.videoUrl) {
      contentEl.createEl('h3', { text: 'Vídeo (link)' });
      const link = contentEl.createEl('a', { href: ex.videoUrl, text: ex.videoUrl });
      link.setAttribute('target', '_blank');
    }

    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar foto').onClick(() => {
        this.view.plugin.anexarArquivo('foto', ex, 'fotoArquivo');
      }))
      .addButton(b => b.setButtonText('🎬 Anexar vídeo').onClick(() => {
        this.view.plugin.anexarArquivo('video', ex, 'videoArquivo');
      }))
      .addButton(b => b.setButtonText('✎ Editar').onClick(() => {
        this.close();
        this.view.modalEditarExercicio(ex);
      }))
      .addButton(b => b.setButtonText('Excluir').setWarning().onClick(() => {
        this.view.excluirExercicio(ex);
        this.close();
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de um registro do diário ---------- */

class RegistroModal extends RhModal {
  constructor(app, registro, view) {
    super(app);
    this.registro = registro;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    const r = this.registro;
    const data = r.data || '';
    const ficha = (d.treinos || []).find(t => t.id === r.treino);

    contentEl.createEl('h2', {
      text: r.nome || '@' + formatar(data, { day: 'numeric', month: 'long', year: 'numeric' })
    });

    const linhas = [
      ['Nome', r.nome || '@' + data],
      ['Data', data],
      ['Treino', ficha ? ficha.nome : 'Treino ' + (r.treino || '—')],
      ['Duração (Minutos)', String(r.duracao ?? '—')],
      ['Dificuldade', r.dificuldade || '—'],
      ['(PES) Tarefas', r.tarefa || 'Fazer calistenia'],
      ['Relacionado a (PES) Calendário de Treinos', data]
    ];
    for (const [rotulo, valor] of linhas) new Setting(contentEl).setName(rotulo).setDesc(valor);
    if (r.observacao) new Setting(contentEl).setName('Observação').setDesc(r.observacao);

    if (ficha) {
      contentEl.createEl('h3', { text: 'Exercícios do ' + ficha.nome + ' (clique para abrir)' });
      if (!(ficha.exercicios || []).length) contentEl.createEl('p', { text: 'Nenhum exercício nesta ficha.' });
      for (const ex of (ficha.exercicios || [])) {
        const livro = (d.bibliotecaExercicios || []).find(x => x.nome === ex.nome) || ex;
        const botao = contentEl.createEl('button', {
          cls: 'rh-exercicio-linha',
          text: '› ' + ex.nome + ' — ' + ex.series + '×' + ex.repeticoes +
            (ex.peso ? ' · ' + ex.peso : '') +
            (livro.fotoArquivo ? ' 📷' : '') + (livro.videoArquivo || livro.videoUrl ? ' 🎬' : '')
        });
        botao.title = 'Abrir detalhe de ' + ex.nome + ' (observação, fotos e vídeos)';
        botao.addEventListener('click', () => new ExercicioModal(this.app, livro, this.view).open());
      }
    }

    contentEl.createEl('h3', { text: 'Hábitos marcados neste dia' });
    const habs = (d.habitos || []).filter(h => h.ativo !== false && Number(valorDia(d, data, h.id)) > 0);
    if (!habs.length) contentEl.createEl('p', { text: 'Nenhum hábito marcado neste dia.' });
    for (const h of habs) {
      contentEl.createEl('p', { text: '✅ ' + h.nome + (h.tipo === 'contador' ? ' (' + valorDia(d, data, h.id) + ')' : '') });
    }

    new Setting(contentEl)
      .addButton(b => b.setButtonText('✎ Editar registro').setCta().onClick(() => {
        this.close();
        this.view.modalEditarRegistro(r);
      }))
      .addButton(b => b.setButtonText('📅 Abrir dia no Rastreador').onClick(() => {
        this.view.dataSelecionada = data;
        this.view.aba = 'hoje';
        this.view.pilarAberto = null;
        this.view.refresh();
        this.close();
      }))
      .addButton(b => b.setButtonText('🏋 Abrir ficha do treino').setDisabled(!ficha).onClick(() => {
        this.view.aba = 'treinos';
        this.view.refresh();
        this.close();
      }))
      .addButton(b => b.setButtonText('Excluir').setWarning().onClick(() => {
        new ConfirmModal(this.app, 'Excluir o registro de ' + data + '?', () => {
          this.view.plugin.dados.diarioTreinos = (d.diarioTreinos || []).filter(x => x.id !== r.id);
          this.view.plugin.dados.registroTreinos = (d.registroTreinos || []).filter(x => x.id !== r.id);
          this.view.plugin.salvar();
          this.close();
          this.view.refresh();
        }, 'Excluir registro').open();
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de um grupo muscular ---------- */

class GrupoModal extends RhModal {
  constructor(app, grupo, view) {
    super(app);
    this.grupo = grupo;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const d = this.view.plugin.dados;
    const grupo = this.grupo;
    contentEl.createEl('h2', { text: grupo.nome + ' · ' + (grupo.regiao || '—') });
    if (grupo.imagem) {
      const img = contentEl.createEl('img', { cls: 'rh-midia-preview' });
      img.src = this.view.plugin.recursoMidia(grupo.imagem, 'foto');
    } else {
      contentEl.createEl('p', { cls: 'rh-card-sub', text: 'Sem imagem. Use "📷 Anexar imagem" para adicionar uma foto do grupo.' });
    }
    const exercicios = (d.bibliotecaExercicios || [])
      .filter(ex => (ex.grupos || []).includes(grupo.nome));
    contentEl.createEl('h3', { text: 'Exercícios (' + exercicios.length + ')' });
    if (!exercicios.length) contentEl.createEl('p', { text: 'Nenhum exercício deste grupo ainda.' });
    for (const ex of exercicios) {
      const linha = contentEl.createDiv({ cls: 'rh-pop-linha feito' });
      linha.createEl('span', { text: '• ' + ex.nome });
      linha.style.cursor = 'pointer';
      linha.addEventListener('click', () => { this.close(); new ExercicioModal(this.app, ex, this.view).open(); });
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar imagem').onClick(() => {
        this.view.plugin.anexarArquivo('foto', grupo, 'imagem');
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Detalhes de uma avaliação corporal ---------- */

class AvaliacaoModal extends RhModal {
  constructor(app, avaliacao, view) {
    super(app);
    this.avaliacao = avaliacao;
    this.view = view;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const a = this.avaliacao;
    contentEl.createEl('h2', { text: a.nome || 'Avaliação Nº X' });
    if (a.fotoPrincipal) {
      contentEl.createEl('h3', { text: 'Foto de capa' });
      const img = contentEl.createEl('img', { cls: 'rh-midia-preview' });
      img.src = this.view.plugin.recursoMidia(a.fotoPrincipal, 'foto');
    } else {
      contentEl.createEl('p', { cls: 'rh-card-sub', text: 'Sem capa. Use "📷 Anexar capa" para adicionar.' });
    }
    if ((a.imagens || []).length) {
      contentEl.createEl('h3', { text: 'Outras imagens (' + a.imagens.length + ')' });
      const grade = contentEl.createDiv({ cls: 'rh-mini-galeria' });
      a.imagens.forEach((nome, i) => {
        const item = grade.createDiv({ cls: 'rh-mini-item' });
        const img = item.createEl('img', { cls: 'rh-mini-img' });
        img.src = this.view.plugin.recursoMidia(nome, 'foto');
        item.createEl('span', { cls: 'rh-mini-legenda', text: nome });
      });
    }
    const linhas = [
      ['Data', a.data || '—'],
      ['Peso (Kg)', String(a.peso ?? '—')],
      ['PGC (%)', String(a.pgc ?? '—')],
      ['Gordura Corporal (kg)', String(a.gordura ?? '—')],
      ['IMC (kg/m²)', String(a.imc ?? '—')],
      ['Status', a.status || '—'],
      ['Observação', a.observacao || '—']
    ];
    for (const [rotulo, valor] of linhas) new Setting(contentEl).setName(rotulo).setDesc(valor);
    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar capa').onClick(() => {
        this.view.plugin.anexarArquivo('foto', a, 'fotoPrincipal', () => this.onOpen());
      }))
      .addButton(b => b.setButtonText('＋ Anexar imagem').onClick(() => {
        const holder = { arquivo: '' };
        this.view.plugin.anexarArquivo('foto', holder, 'arquivo', nome => {
          if (nome) {
            if (!Array.isArray(a.imagens)) a.imagens = [];
            a.imagens.push(nome);
            this.view.plugin.salvar();
            this.onOpen();
          }
        });
      }))
      .addButton(b => b.setButtonText('✎ Editar').setCta().onClick(() => {
        this.close();
        this.view.modalAvaliacao(a);
      }))
      .addButton(b => b.setButtonText('Excluir').setWarning().onClick(() => {
        new ConfirmModal(this.app, 'Excluir a avaliação de ' + a.data + '?', () => {
          // por referência: avaliações antigas sem id não apagam as vizinhas
          this.view.plugin.dados.avaliacoes = (this.view.plugin.dados.avaliacoes || [])
            .filter(x => x !== a);
          this.view.plugin.salvar();
          this.close();
          this.view.refresh();
        }, 'Excluir avaliação').open();
      }))
      .addButton(b => b.setButtonText('Fechar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Formulário de avaliação com capa + várias imagens ---------- */

class AvaliacaoFormModal extends RhModal {
  constructor(app, avaliacao, view, onSalvar) {
    super(app);
    this.view = view;
    this.onSalvar = onSalvar;
    this.rascunho = avaliacao
      ? avaliacao
      : { id: uid('av'), data: chaveHoje(), nome: 'Avaliação Nº X', peso: 0, pgc: 0,
        gordura: 0, imc: 0, observacao: '', status: '', fotoPrincipal: '', imagens: [] };
    if (!Array.isArray(this.rascunho.imagens)) this.rascunho.imagens = [];
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const a = this.rascunho;
    const plugin = this.view.plugin;
    contentEl.createEl('h2', { text: a.nome || 'Nova avaliação corporal' });

    const campos = [
      ['data', 'Data', 'date'], ['nome', 'Nome', 'text'],
      ['peso', 'Peso (kg)', 'number'], ['pgc', 'PGC (%)', 'number'],
      ['gordura', 'Gordura corporal (kg)', 'number'], ['imc', 'IMC', 'number'],
      ['status', 'Status', 'text'], ['observacao', 'Observação', 'textarea']
    ];
    for (const [chave, rotulo, tipo] of campos) {
      const s = new Setting(contentEl).setName(rotulo);
      if (tipo === 'textarea') {
        s.addTextArea(t => { t.setValue(String(a[chave] ?? '')); t.onChange(v => { a[chave] = v; }); });
      } else {
        s.addText(t => {
          if (tipo === 'number' || tipo === 'date') t.inputEl.type = tipo;
          t.setValue(String(a[chave] ?? ''));
          t.onChange(v => { a[chave] = tipo === 'number' ? (Number(v) || 0) : v; });
        });
      }
    }

    contentEl.createEl('h3', { text: 'Foto de capa' });
    if (a.fotoPrincipal) {
      const img = contentEl.createEl('img', { cls: 'rh-midia-preview' });
      img.src = plugin.recursoMidia(a.fotoPrincipal, 'foto');
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar capa').onClick(() => {
        plugin.anexarArquivo('foto', a, 'fotoPrincipal', () => this.onOpen());
      }));

    contentEl.createEl('h3', { text: 'Outras imagens (' + a.imagens.length + ')' });
    if (a.imagens.length) {
      const grade = contentEl.createDiv({ cls: 'rh-mini-galeria' });
      a.imagens.forEach((nome, i) => {
        const item = grade.createDiv({ cls: 'rh-mini-item' });
        const img = item.createEl('img', { cls: 'rh-mini-img' });
        img.src = plugin.recursoMidia(nome, 'foto');
        const legenda = item.createDiv({ cls: 'rh-mini-legenda', text: nome });
        legenda.title = nome;
        const remover = item.createEl('button', { cls: 'rh-mini-remover', text: '×' });
        remover.title = 'Remover imagem';
        remover.addEventListener('click', () => {
          a.imagens.splice(i, 1);
          this.onOpen();
        });
      });
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('＋ Anexar imagem').onClick(() => {
        const holder = { arquivo: '' };
        plugin.anexarArquivo('foto', holder, 'arquivo', nome => {
          if (nome) a.imagens.push(nome);
          this.onOpen();
        });
      }));

    new Setting(contentEl)
      .addButton(b => b.setButtonText('Salvar').setCta().onClick(async () => {
        await this.onSalvar(a);
        this.close();
      }))
      .addButton(b => b.setButtonText('Cancelar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- Formulário de exercício com botões de mídia ---------- */

class ExercicioFormModal extends RhModal {
  constructor(app, exercicio, view, onSalvar) {
    super(app);
    this.view = view;
    this.onSalvar = onSalvar;
    this.rascunho = exercicio
      ? exercicio
      : { id: uid('ex'), nome: '', grupos: [], treinoId: '', series: '', repeticoes: '',
        peso: '', observacao: '', videoUrl: '', videoArquivo: '', fotoArquivo: '' };
    if (!Array.isArray(this.rascunho.grupos)) this.rascunho.grupos = [];
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const ex = this.rascunho;
    const d = this.view.plugin.dados;
    contentEl.createEl('h2', { text: 'Exercício — ' + (ex.nome || 'novo') });

    const texto = (rotulo, chave) => {
      new Setting(contentEl).setName(rotulo).addText(t => {
        t.setValue(String(ex[chave] ?? ''));
        t.onChange(v => { ex[chave] = v; });
      });
    };
    texto('Exercício', 'nome');
    texto('Séries', 'series');
    texto('Repetições', 'repeticoes');
    texto('Peso', 'peso');

    contentEl.createEl('div', { cls: 'rh-campo-label', text: 'Grupos musculares (clique para selecionar vários)' });
    const selecionados = new Set(ex.grupos);
    const chips = contentEl.createDiv({ cls: 'rh-multiselect' });
    const opcoes = [...new Set((d.gruposMusculares || []).map(g => g.nome).concat(ex.grupos))];
    for (const opcao of opcoes) {
      const botao = chips.createEl('button', {
        cls: 'rh-ms-chip' + (selecionados.has(opcao) ? ' ativo' : ''),
        type: 'button', text: opcao
      });
      botao.addEventListener('click', () => {
        if (selecionados.has(opcao)) { selecionados.delete(opcao); botao.classList.remove('ativo'); }
        else { selecionados.add(opcao); botao.classList.add('ativo'); }
        ex.grupos = [...selecionados];
      });
    }

    new Setting(contentEl).setName('Treino responsável').addDropdown(drop => {
      drop.addOption('', '— nenhum —');
      for (const t of treinosOrdenados(d.treinos)) drop.addOption(t.id, t.nome);
      drop.setValue(ex.treinoId || '');
      drop.onChange(v => { ex.treinoId = v; });
    });

    new Setting(contentEl).setName('Observação').addTextArea(t => {
      t.setValue(String(ex.observacao || ''));
      t.onChange(v => { ex.observacao = v; });
    });

    contentEl.createEl('h3', { text: 'Mídia' });
    if (ex.fotoArquivo) {
      const img = contentEl.createEl('img', { cls: 'rh-midia-preview' });
      img.src = this.view.plugin.recursoMidia(ex.fotoArquivo, 'foto');
    }
    if (ex.videoArquivo) {
      const video = contentEl.createEl('video', { cls: 'rh-midia-preview' });
      video.src = this.view.plugin.recursoMidia(ex.videoArquivo, 'video');
      video.setAttribute('controls', '');
    }
    if (ex.videoUrl) {
      const link = contentEl.createEl('a', { href: ex.videoUrl, text: '🔗 ' + ex.videoUrl });
      link.setAttribute('target', '_blank');
    }
    new Setting(contentEl)
      .addButton(b => b.setButtonText('📷 Anexar imagem').onClick(() => {
        this.view.plugin.anexarArquivo('foto', ex, 'fotoArquivo', () => this.onOpen());
      }))
      .addButton(b => b.setButtonText('🎬 Anexar vídeo').onClick(() => {
        this.view.plugin.anexarArquivo('video', ex, 'videoArquivo', () => this.onOpen());
      }))
      .addButton(b => b.setButtonText('🔗 Adicionar link').onClick(() => {
        new FormModal(this.app, 'Link do vídeo', [
          { key: 'url', label: 'URL', value: ex.videoUrl || '' }
        ], v => { ex.videoUrl = v.url || ''; this.onOpen(); }).open();
      }));

    new Setting(contentEl)
      .addButton(b => b.setButtonText('Salvar').setCta().onClick(async () => {
        await this.onSalvar(ex);
        this.close();
      }))
      .addButton(b => b.setButtonText('Cancelar').onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); }
}

/* ---------- View ---------- */

const ABAS = [
  ['hoje', 'Hoje'], ['habitos', 'Hábitos'], ['metas', 'Metas'], ['projetos', 'Projetos'],
  ['treinos', 'Treinos'], ['historico', 'Histórico'], ['ajustes', 'Ajustes']
];

class RastreadorView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.aba = 'hoje';
    this.dataSelecionada = chaveHoje();
    this.mesCalendario = chaveHoje().slice(0, 7);
    this.mesHistorico = chaveHoje().slice(0, 7);
    this.histFim = chaveHoje();
    this.filtroDiario = 'todos';
    this.pilarAberto = null;
  }
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'RANK UP'; }
  getIcon() { return 'list-checks'; }
  async onOpen() {
    this.contentEl.classList.add('rh-view');
    for (const t of ['abismo', 'necromante', 'eter-azul', 'crepusculo']) {
      this.contentEl.classList.remove('rh-tema-' + t);
    }
    const tema = this.dados().settings.tema;
    if (tema && tema !== 'padrao') this.contentEl.classList.add('rh-tema-' + tema);
    this.raiz = this.contentEl.createDiv({ cls: 'rh-root' });
    this.cabecalho = this.raiz.createDiv({ cls: 'rh-cabecalho' });
    this.banner = this.raiz.createDiv({ cls: 'rh-banner' });
    this.nav = this.raiz.createDiv({ cls: 'rh-menu-rpg' });
    const icones = {
      hoje: '⚔️', habitos: '📜', metas: '🚪', projetos: '🗡️',
      treinos: '🏋️', historico: '📊', ajustes: '⚙️'
    };
    const cabeçaMenu = this.nav.createDiv({ cls: 'rh-menu-rpg-head' });
    cabeçaMenu.appendChild(el('span', 'rh-menu-rpg-ponto', ''));
    cabeçaMenu.appendChild(el('span', '', 'MENU DO SISTEMA'));
    for (const [id, nome] of ABAS) {
      const botao = el('button', 'rh-aba' + (id === this.aba ? ' ativa' : ''));
      botao.dataset.aba = id;
      botao.appendChild(el('span', 'rh-aba-ico', icones[id] || '◈'));
      botao.appendChild(el('span', '', nome));
      botao.addEventListener('click', () => {
        this.pilarAberto = null;
        this.aba = id;
        notificar('▸ ' + nome + ' — acessando o Sistema');
        this.refresh();
      });
      this.nav.appendChild(botao);
    }
    this.conteudo = this.raiz.createDiv({ cls: 'rh-conteudo' });
    this.refresh();
  }
  async onClose() { this._pararFala(); }
  aplicarFundo() {
    if (!this.contentEl) return;
    const nome = this.dados().settings.fundoImagem || '';
    const url = nome ? this.plugin.recursoMidia(nome, 'foto') : '';
    if (url) {
      this.contentEl.classList.add('rh-com-fundo');
      this.contentEl.style.setProperty('--rh-fundo-img', 'url("' + url + '")');
    } else {
      this.contentEl.classList.remove('rh-com-fundo');
      this.contentEl.style.removeProperty('--rh-fundo-img');
    }
  }
  refresh() {
    if (!this.raiz || !this.raiz.isConnected) return;
    atualizarCacheLivros(this.app);
    this.aplicarFundo();
    // Registro de visitas para a Missão Secreta (só salva quando muda o dia)
    const d0 = this.dados();
    if (d0.settings.sistemaAtivo !== false && d0.gamificacao) {
      const g0 = d0.gamificacao;
      if (!g0.visitas) g0.visitas = {};
      const hoje0 = chaveHoje();
      const mapa0 = { metas: this.aba === 'metas', treinos: this.aba === 'treinos', historico: this.aba === 'historico' };
      let mudou0 = false;
      for (const [k, ativo] of Object.entries(mapa0)) {
        if (ativo && g0.visitas[k] !== hoje0) { g0.visitas[k] = hoje0; mudou0 = true; }
      }
      if (mudou0) {
        // Salva a visita e já checa a Missão Secreta: abrir a aba é a missão
        // ("Abra a aba Treinos"), então ela conclui na hora, sem depender de
        // outra ação. O segundo refresh (disparado pelo salvar) não repete,
        // porque a visita já está marcada com a data de hoje.
        const p = this.plugin;
        Promise.resolve()
          .then(() => p.salvar())
          .then(() => (typeof p.verificarSistema === 'function' ? p.verificarSistema() : null))
          .catch(e => console.warn('RANK UP: checagem da Missão Secreta:', e));
      }
    }
    this.nav.querySelectorAll('.rh-aba').forEach(b =>
      b.classList.toggle('ativa', !this.pilarAberto && b.dataset.aba === this.aba));
    this.renderFalaSistema();
    this.renderCabecalho();
    // Painel dos Pilares: só na aba Hoje (as outras abas mostram só o delas)
    if (this.aba === 'hoje') this.renderBanner();
    else if (this.banner && this.banner.empty) this.banner.empty();
    this.conteudo.classList.toggle('rh-modo-quest', this.aba === 'hoje' && !this.pilarAberto);
    this.conteudo.classList.toggle('rh-aba-treinos', this.aba === 'treinos');
    this.conteudo.empty();
    if (this.pilarAberto) {
      const pilar = this.dados().pilares.find(p => p.id === this.pilarAberto);
      if (pilar) this.renderPilarDetalhe(pilar);
      else { this.pilarAberto = null; this.renderAba(); }
      return;
    }
    this.renderAba();
  }
  renderAba() {
    const renderizadores = {
      hoje: () => this.renderHoje(),
      habitos: () => this.renderHabitos(),
      metas: () => this.renderMetas(),
      projetos: () => this.renderProjetos(),
      treinos: () => this.renderTreinos(),
      historico: () => this.renderHistorico(),
      ajustes: () => this.renderAjustes()
    };
    (renderizadores[this.aba] || renderizadores.hoje)();
  }
  // Frases do Sistema — todas lidas dos dados reais do jogador.
  mensagensSistema() {
    const d = this.dados();
    const hoje = chaveHoje();
    const q = questDoDia(d, hoje);
    const prog = progressoNivel(xpTotal(d));
    const rank = rankDeNivel(prog.nivel);
    const chef = chefaoDaSemana(d);
    const dano = danoChefao(d);
    const restante = Math.max(0, chef.hpMax - dano);
    const faltam = Math.max(0, q.programados.length - q.feitos.length);
    if (!d.habitos.length) return [
      'Sistema online. Crie seu primeiro hábito para começar a evoluir.',
      'Eu acompanho cada passo seu. Vamos evoluir juntos.'
    ];
    const msgs = [];
    if (faltam === 0) msgs.push('Quest Diária concluída! Bônus de ' + (Number(d.settings.xpQuest) || 50) + ' XP liberado — você está evoluindo.');
    else msgs.push('Faltam ' + faltam + ' item(ns) para fechar a Quest Diária — você consegue.');
    if (dano > 0 && restante > 0) msgs.push('Chefão ' + chef.nome + ' com ' + restante + ' HP restante. Continue atacando.');
    else if (dano > 0) msgs.push('Chefão ' + chef.nome + ' derrotado esta semana. XP extra liberado!');
    msgs.push(rank.nome + ' · Nível ' + prog.nivel + '. Faltam ' + Math.max(0, prog.proximo - prog.atual) + ' XP para o próximo nível.');
    const rtMsg = rankTreino(d);
    msgs.push('Treino: ' + rtMsg.atual.icone + ' ' + rtMsg.atual.nome + ' · ' + rtMsg.semanas + ' semana(s) efetivas' +
      (rtMsg.proximo ? ' — faltam ' + rtMsg.faltam + ' para ' + rtMsg.proximo.icone + ' ' + rtMsg.proximo.nome + '.' : ' — título máximo de treino! 👑'));
    const concluidasHoje = (d.tarefasCalendario || []).filter(t => t.concluida && String(t.data).slice(0, 10) === hoje).length;
    if (concluidasHoje) msgs.push(concluidasHoje + ' tarefa(s) do calendário concluída(s) hoje — XP contabilizado.');
    msgs.push('Você tem ' + d.habitos.length + ' hábitos sob responsabilidade. Cada um conta.');
    return msgs;
  }
  _pararFala() {
    if (this._falaTimer) { clearInterval(this._falaTimer); this._falaTimer = null; }
    if (this._falaEspera) { clearTimeout(this._falaEspera); this._falaEspera = null; }
  }
  // Digita a frase atual; quando termina, espera e passa para a próxima.
  _digitarFala() {
    if (!this.falaTexto || !this._falaMsgs || !this._falaMsgs.length) return;
    const texto = this._falaMsgs[this._falaIdx % this._falaMsgs.length];
    if (typeof setInterval !== 'function' || typeof setTimeout !== 'function') {
      this.falaTexto.textContent = texto;
      return;
    }
    this.falaTexto.textContent = '';
    let i = 0;
    this._falaTimer = setInterval(() => {
      i++;
      this.falaTexto.textContent = texto.slice(0, i);
      if (i >= texto.length) {
        clearInterval(this._falaTimer);
        this._falaTimer = null;
        this._falaEspera = setTimeout(() => {
          this._falaEspera = null;
          this._falaIdx++;
          this._digitarFala();
        }, 3000);
      }
    }, 45);
  }
  // O Sistema "fala" e fica alternando frases — como no protótipo.
  renderFalaSistema() {
    if (!this.falaSistema) {
      this.falaSistema = this.raiz.createDiv({ cls: 'rh-fala-sistema' });
      this.falaSistema.appendChild(el('span', 'rh-fala-avatar', '◈'));
      this.falaTexto = this.falaSistema.createSpan({ cls: 'rh-fala-texto' });
      if (this.raiz.insertBefore) this.raiz.insertBefore(this.falaSistema, this.nav);
      else this.raiz.appendChild(this.falaSistema);
    }
    const mensagens = this.mensagensSistema();
    const chave = mensagens.join('\u0001');
    if (chave === this._ultimaFalaChave) return; // dados não mudaram: deixa o ciclo continuar
    this._ultimaFalaChave = chave;
    this._pararFala();
    this._falaMsgs = mensagens;
    this._falaIdx = 0;
    this._digitarFala();
  }
  irPara(aba) { this.pilarAberto = null; this.hojeAberto = null; this.aba = aba; this.refresh(); }
  abrirPilar(id) { this.pilarAberto = id; this.refresh(); }

  dados() { return this.plugin.dados; }
  salvar() { return this.plugin.salvar(); }

  renderCabecalho() {
    this.cabecalho.empty();
    const esq = el('div', 'rh-cabecalho-esq');
    esq.appendChild(el('span', 'rh-marca', 'RANK UP'));
    esq.appendChild(el('span', 'rh-versao', 'v' + VERSAO));
    const dir = el('div', 'rh-cabecalho-dir');
    const anterior = el('button', 'rh-nav-btn', '‹');
    anterior.addEventListener('click', () => this.navegarData(-1));
    const dataInput = el('input', 'rh-data-input');
    dataInput.type = 'date';
    dataInput.value = this.dataSelecionada;
    dataInput.addEventListener('change', () => { if (dataInput.value) { this.hojeAberto = null; this.dataSelecionada = dataInput.value; this.sincronizarCalendarioParaData(); this.refresh(); } });
    const proximo = el('button', 'rh-nav-btn', '›');
    proximo.addEventListener('click', () => this.navegarData(1));
    const hojeBtn = el('button', 'rh-nav-hoje', 'Hoje');
    hojeBtn.addEventListener('click', () => { this.dataSelecionada = chaveHoje(); this.sincronizarCalendarioParaData(); this.refresh(); });
    dir.append(anterior, dataInput, proximo, hojeBtn);
    // Sino do balanço anual: aparece balançando quando há ano fechado não visto
    const anosFechados = this.anosComDados().filter(a => a < chaveHoje().slice(0, 4));
    const ultimoFechado = anosFechados[0];
    if (ultimoFechado && ultimoFechado > String(this.dados().settings.balancoVisto || '')) {
      const sino = el('button', 'rh-sino-btn', '🔔');
      sino.title = 'Balanço de ' + ultimoFechado + ' pronto! Clique para ver.';
      sino.addEventListener('click', async () => {
        this.aba = 'historico';
        this.anoBalanco = ultimoFechado;
        this.dados().settings.balancoVisto = ultimoFechado;
        await this.salvar();
        this.refresh();
      });
      dir.appendChild(sino);
    }
    this.cabecalho.append(esq, dir);
  }

  cartao(titulo, subtitulo) {
    const cartao = el('div', 'rh-card');
    cartao.colarCapa = nome => {
      if (!nome) return;
      const capa = criarCapa(cartao, nome, 'rh-card-capa', 'Capa de ' + (titulo || 'card'), this.plugin);
      if (capa) cartao.insertBefore(capa, cartao.firstChild);
    };
    if (titulo) {
      const h = el('div', 'rh-card-titulo', titulo);
      cartao.appendChild(h);
      if (subtitulo) cartao.appendChild(el('div', 'rh-card-sub', subtitulo));
    }
    return cartao;
  }
  barra(pct, classe) {
    const outer = el('div', 'rh-barra');
    const inner = el('div', 'rh-barra-preenchimento' + (classe ? ' ' + classe : ''));
    inner.style.width = Math.max(0, Math.min(100, pct)) + '%';
    outer.appendChild(inner);
    return outer;
  }
  anel(pct) {
    const anel = el('div', 'rh-anel');
    anel.style.background = 'conic-gradient(var(--interactive-accent) ' + pct + '%, var(--background-modifier-border) 0)';
    anel.appendChild(el('div', 'rh-anel-interno', pct + '%'));
    return anel;
  }
  // Toda vez que o usuário navega para outra data, busca as tarefas do
  // calendário para aquela data — sem precisar clicar em nada.
  sincronizarCalendarioParaData() {
    if (!this.plugin.apiFCR) return;
    if (this._syncCalendarioEmCurso) return;
    const alvo = this.dataSelecionada;
    if (this._ultimaSyncCalendario === alvo) return;
    this._ultimaSyncCalendario = alvo;
    this._syncCalendarioEmCurso = true;
    Promise.resolve()
      .then(() => this.plugin.sincronizarTarefasCalendario(alvo))
      .then(() => {
        this._syncCalendarioEmCurso = false;
        if (this.dataSelecionada === alvo) this.refresh();
      })
      .catch(() => { this._syncCalendarioEmCurso = false; });
  }
  navegarData(delta) {
    this.hojeAberto = null;
    this.dataSelecionada = deslocar(this.dataSelecionada, delta);
    this.sincronizarCalendarioParaData();
    this.refresh();
  }
  botao(texto, classe, fn) {
    const b = el('button', 'rh-botao' + (classe ? ' ' + classe : ''), texto);
    b.addEventListener('click', fn);
    return b;
  }

  /* -------------------- PAINEL FIXO: PILARES DA VIDA -------------------- */
  renderBanner() {
    if (!this.banner) return;
    const d = this.dados();
    this.banner.empty();
    if (d.settings.sistemaAtivo !== false) {
      const prog = progressoNivel(xpTotal(d));
      const rank = rankDeNivel(prog.nivel);
      const pontos = pontosDisponiveis(d);
      const strip = el('div', 'sl-strip aura-' + rank.classe);
      const esq = el('div', 'sl-strip-esq');
      esq.appendChild(el('span', 'sl-strip-logo', '◈ O SISTEMA'));
      esq.appendChild(el('span', 'sl-strip-jogador',
        (d.settings.jogadorAvatar || '⚔️') + ' ' + (d.settings.jogadorNome || 'JOGADOR')));
      esq.appendChild(el('span', 'sl-rank-badge ' + rank.classe, rank.letra));
      esq.appendChild(el('span', 'sl-strip-nivel', 'NÍVEL ' + prog.nivel));
      strip.appendChild(esq);
      const meio = el('div', 'sl-strip-xp');
      const barra = el('div', 'sl-barra');
      const fill = el('div', 'sl-barra-fill');
      fill.style.width = prog.pct + '%';
      barra.appendChild(fill);
      meio.appendChild(barra);
      meio.appendChild(el('span', 'sl-strip-xp-texto', '⚡ ' + prog.atual + ' / ' + prog.proximo + ' XP'));
      meio.appendChild(el('span', 'sl-strip-moedas', '🪙 ' + moedas(d)));
      if (pontos > 0) meio.appendChild(el('span', 'sl-pontos', '✦ ' + pontos + ' ponto(s)'));
      strip.appendChild(meio);
      const acoes = el('div', 'sl-strip-acoes');
      const botaoLoja = el('button', 'sl-strip-botao', '🪙 Loja');
      botaoLoja.title = 'Troque moedas por recompensas reais';
      botaoLoja.addEventListener('click', () => new LojaModal(this.app, this).open());
      const botaoStatus = el('button', 'sl-strip-botao', 'Status do Jogador');
      botaoStatus.title = 'Atributos, títulos, trilha de ranks e progresso do seu personagem';
      botaoStatus.addEventListener('click', () => new SistemaStatusModal(this.app, this).open());
      acoes.append(botaoLoja, botaoStatus);
      strip.appendChild(acoes);
      this.banner.appendChild(strip);
    }
    const cabecalhoBanner = el('div', 'rh-banner-cabecalho');
    cabecalhoBanner.appendChild(el('span', 'rh-banner-titulo', 'PILARES DA VIDA'));
    cabecalhoBanner.appendChild(el('span', 'rh-banner-sub', 'A primeira coisa que você vê — clique num pilar para abrir os detalhes'));
    const btnNovoPilar = el('button', 'rh-banner-novo-pilar', '＋ Novo pilar');
    btnNovoPilar.title = 'Criar um pilar novo (Corpo, Mente, Espírito... o que você quiser)';
    btnNovoPilar.addEventListener('click', () => new PilarModal(this.app, null, this).open());
    cabecalhoBanner.appendChild(btnNovoPilar);
    this.banner.appendChild(cabecalhoBanner);
    const grade = el('div', 'rh-banner-grade');
    if (!d.pilares.length) {
      const vazio = el('div', 'rh-banner-vazio');
      vazio.appendChild(el('div', 'rh-card-sub', 'Nenhum pilar ainda — crie o primeiro para começar a acompanhar suas áreas.'));
      const padrao = el('button', 'rh-botao primario', '⚡ Criar pilares padrão (Corpo / Mente / Espírito)');
      padrao.addEventListener('click', async () => {
        d.pilares = PILARES.map(p => ({ id: p.id, nome: p.nome, descricao: p.id === 'corpo' ? 'Saúde, corpo e disciplina' : p.id === 'mente' ? 'Estudos e leitura' : 'Caminho espiritual', icone: p.icone, cor: p.cor, metaIds: [], projetoIds: [] }));
        await this.plugin.salvar();
        this.refresh();
      });
      vazio.appendChild(padrao);
      grade.appendChild(vazio);
    }
    for (const p of d.pilares) {
      const calc = calcPilar(d, p);
      const pctStatus = pctStatusPilar(d, p, calc);
      const status = statusPilar(pctStatus, d.settings);
      const cartao = el('button', 'rh-banner-pilar' + (this.pilarAberto === p.id ? ' selecionado' : ''));
      cartao.style.setProperty('--pilar', p.cor || COR_PILAR[p.id] || 'var(--interactive-accent)');
      if (p.capa) {
        criarCapa(cartao, p.capa, 'rh-banner-pilar-capa', '', this.plugin);
      }
      cartao.appendChild(el('div', 'rh-banner-pilar-topo', (p.icone || ICONE_PILAR[p.id] || '⭐') + ' ' + p.nome));
      const nvPilar = nivelPilar(d, p);
      const chipNv = el('span', 'sl-nv-pilar', 'NV ' + nvPilar.nivel);
      chipNv.title = 'Nível da área de treinamento: ' + nvPilar.nivel +
        ' (progresso do pilar ' + nvPilar.pct + '% · falta ' + (10 - (nvPilar.pct % 10 || 10)) + '% para o próximo nível)';
      cartao.appendChild(chipNv);
      cartao.appendChild(el('span', 'rh-status ' + status.classe, status.texto));
      const valor = el('div', 'rh-banner-valor', pctStatus + '%');
      valor.title = 'NÚMERO GRANDE — status do pilar: ' +
        (d.settings.pilarStatusBase === 'hoje'
          ? 'hábitos marcados hoje (feedback imediato).'
          : 'média do progresso dos projetos vinculados, cada um com peso 1 (cadeia hábitos → metas → projetos → pilar).');
      cartao.appendChild(valor);
      const barra = el('div', 'rh-banner-barra');
      const preenchimento = el('div', 'rh-banner-barra-fill');
      preenchimento.style.width = pctStatus + '%';
      barra.appendChild(preenchimento);
      cartao.appendChild(barra);
      const sub = el('div', 'rh-banner-pilar-sub', rotuloComplementar(d, p, calc));
      sub.title = d.settings.pilarStatusBase === 'hoje'
        ? 'NÚMERO PEQUENO — progresso das metas do pilar no período.'
        : 'NÚMERO PEQUENO — hábitos programados concluídos hoje neste pilar (o complemento imediato do status).';
      cartao.appendChild(sub);
      cartao.addEventListener('click', () => this.abrirPilar(p.id));
      grade.appendChild(cartao);
    }
    this.banner.appendChild(grade);
    const legenda = el('div', 'rh-banner-legenda');
    legenda.appendChild(el('strong', '', 'Como ler os dois números: '));
    legenda.appendChild(document.createTextNode(
      'o grande é o STATUS DO PILAR — por padrão, a média do progresso dos projetos vinculados (cada projeto pesa 1); ' +
      'o pequeno é o complemento: hábitos de hoje (troque a base em Ajustes para inverter os dois). ' +
      'Um mostra a caminhada, outro mostra o dia.'
    ));
    this.banner.appendChild(legenda);
  }

  /* -------------------- ABA: HOJE -------------------- */
  // Transforma um card num "acesso" clicável que abre o conteúdo dele.
  tornarAcesso(card, tipo, rotulo) {
    card.classList.add('rh-card-acesso');
    card.dataset.acesso = tipo;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.title = 'Clique para abrir: ' + rotulo;
    card.appendChild(el('span', 'rh-card-acesso-selo', '▸ ' + rotulo));
    const abrir = ev => {
      if (ev && ev.target && ev.target.closest && ev.target.closest('button')) return;
      this.hojeAberto = tipo;
      this.refresh();
    };
    card.addEventListener('click', abrir);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(e); }
    });
    return card;
  }
  // Card compacto: título, duas linhas de informação e barra de progresso.
  cartaoResumo(icone, titulo, linhas, pct, tipo, rotulo) {
    const card = el('div', 'rh-card rh-card-resumo');
    card.appendChild(el('div', 'rh-card-titulo', icone + ' ' + titulo));
    for (const linha of linhas) card.appendChild(el('div', 'rh-card-sub', linha));
    card.appendChild(this.barra(pct));
    return this.tornarAcesso(card, tipo, rotulo);
  }
  // Visão padrão da aba Hoje: só os resumidos, como um painel de missões.
  renderResumosHoje(d, data) {
    const todos = d.habitos.filter(h => h.ativo !== false);
    const ativos = todos.filter(h => ehDiaDe(h, data));
    const feitos = ativos.filter(h => valorDia(d, data, h.id)).length;
    const pctQuest = ativos.length ? Math.round(feitos / ativos.length * 100) : 0;
    const tarefasHoje = (d.tarefasCalendario || []).filter(t => String(t.data).slice(0, 10) === data);
    const tarefasFeitas = tarefasHoje.filter(t => t.concluida).length;
    const pctTarefas = tarefasHoje.length ? Math.round(tarefasFeitas / tarefasHoje.length * 100) : 0;
    const chef = semanaCorrida(d);
    const pctChef = Math.round(chef.dano / chef.hpMax * 100);
    const ms = missaoSecretaDoDia(d);
    const g = d.gamificacao || {};
    const msFeita = !!(g.secreta && g.secreta.feita);
    const grade = el('div', 'rh-resumos-grade');
    grade.appendChild(this.cartaoResumo('⚡', 'QUEST DIÁRIA',
      [feitos + ' / ' + ativos.length + ' itens concluídos', '⚡ +' + xpDoDia(d, data) + ' XP hoje'],
      pctQuest, 'quest', 'ABRIR QUEST'));
    grade.appendChild(this.cartaoResumo('📋', 'QUEST DE TAREFAS',
      ['Tarefas do calendário', (Number(d.settings.xpTarefaCalendario) || 0) + ' XP por conclusão'],
      pctTarefas, 'tarefas', 'ABRIR TAREFAS'));
    grade.appendChild(this.cartaoResumo('👹', 'CHEFAO SEMANAL',
      [chef.dano + ' / ' + chef.hpMax + ' HP', 'Resta ' + chef.restante + ' HP'],
      pctChef, 'chefao', 'ABRIR CHEFÃO'));
    grade.appendChild(this.cartaoResumo('🏅', 'MISSÃO SECRETA',
      [msFeita ? 'CONCLUÍDA +25 🪙' : ms.desc, msFeita ? 'Recompensa resgatada' : 'Abra a missão'],
      msFeita ? 100 : 0, 'secreta', 'ABRIR MISSÃO'));
    this.conteudo.appendChild(grade);
  }
  renderHoje() {
    const d = this.dados();
    const data = this.dataSelecionada;
    if (!this.hojeAberto) { this.renderResumosHoje(d, data); return; }
    const todos = d.habitos.filter(h => h.ativo !== false);
    const ativos = todos.filter(h => ehDiaDe(h, data));
    const feitos = ativos.filter(h => valorDia(d, data, h.id)).length;
    const pct = ativos.length ? Math.round(feitos / ativos.length * 100) : 0;

    const topo = el('div', 'rh-hoje-topo');
    const sistema = d.settings.sistemaAtivo !== false;
    const resumo = this.cartao(sistema ? '⚔ QUEST DIÁRIA' : 'Progresso de ' + formatar(data, { day: '2-digit', month: 'long' }),
      formatar(data, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
    const linha = el('div', 'rh-resumo-linha');
    linha.appendChild(this.anel(pct));
    const info = el('div', 'rh-resumo-info');
    info.appendChild(el('div', 'rh-grande', feitos + ' / ' + ativos.length));
    info.appendChild(el('div', 'rh-card-sub', sistema ? 'itens da quest concluídos' : 'hábitos concluídos'));
    if (sistema) {
      const q = questDoDia(d, data);
      info.appendChild(el('div', 'rh-xp', '⚡ ' + xpDoDia(d, data) + ' XP hoje · ' + xpTotal(d) + ' XP total'));
      if (q.completa) {
        info.appendChild(el('span', 'rh-status ok', '✅ QUEST COMPLETA · +' + (Number(d.settings.xpQuest) || 50) + ' XP'));
        linha.appendChild(el('div', 'sl-selo', '✓'));
      } else if (q.programados.length) {
        info.appendChild(el('div', 'rh-card-sub',
          'faltam ' + (q.programados.length - q.feitos.length) + ' item(ns) para o bônus da quest'));
      }
    } else {
      const totalXP = d.tarefas.reduce((s, t) => s + (Number(t.xp) || 0), 0);
      info.appendChild(el('div', 'rh-xp', '⚡ ' + totalXP + ' XP acumulados'));
    }
    linha.appendChild(info);
    resumo.appendChild(linha);
    this.tornarAcesso(resumo, 'quest', 'ABRIR QUEST');
    topo.appendChild(resumo);

    const acoes = this.cartao('Atalhos', 'Registre rapidamente');
    acoes.appendChild(this.botao('＋ Registrar treino', 'primario', () => this.modalTreino()));
    acoes.appendChild(this.botao('＋ Nova avaliação corporal', '', () => this.modalAvaliacao()));
    acoes.appendChild(this.botao('Exportar nota do dia', '', () => this.plugin.exportarNota(data)));
    topo.appendChild(acoes);
    this.conteudo.appendChild(topo);

    // Tarefas recorrentes do calendário (Full Calendar) como quests — sempre visível
    const tarefasHoje = (d.tarefasCalendario || []).filter(t => String(t.data).slice(0, 10) === data);
    const semApi = !this.plugin.apiFCR;
    const cardTarefas = this.cartao('📋 Quest de Tarefas (Calendário)',
      semApi ? 'Conecte ao Full Calendar para trazer as tarefas da Agenda'
        : 'Tarefas do Full Calendar · concluídas valem ' + (Number(d.settings.xpTarefaCalendario) || 0) + ' XP cada');
    cardTarefas.appendChild(this.botao(semApi ? '🔗 Conectar e atualizar' : '↻ Atualizar do calendário', 'primario', async () => {
      notificar('⏳ Lendo tarefas do calendário…'); // confirmação imediata do clique
      try {
        if (!this.plugin.apiFCR) {
          const ok = await this.plugin.conectarFCR();
          if (!ok) { notificar('Não foi possível conectar ao Full Calendar.'); return; }
        }
        const novas = await this.plugin.sincronizarTarefasCalendario();
        notificar(novas ? novas + ' tarefa(s) concluída(s) importada(s) · XP somado' : 'Tarefas do calendário atualizadas (' + ((this.plugin.dados.tarefasCalendario || []).length) + ')');
        this.refresh();
      } catch (e) {
        notificar('Erro ao atualizar calendário: ' + e.message);
        console.error('RANK UP: erro no botão do calendário', e);
      }
    }));
    if (!tarefasHoje.length) {
      cardTarefas.appendChild(el('div', 'rh-card-sub', semApi
        ? 'Clique em "Conectar e atualizar" — o Full Calendar precisa autorizar a leitura.'
        : 'Nenhuma tarefa de calendário para ' + formatar(data, { day: '2-digit', month: 'long' }) + '.'));
    }
    for (const t of tarefasHoje) {
      const linha = el('div', 'rh-linha-habito');
      const mark = el('span', 'rh-check' + (t.concluida ? ' feito' : ''), t.concluida ? '✓' : '');
      linha.appendChild(mark);
      linha.appendChild(el('span', 'rh-nome-habito', t.nome + (t.concluida ? ' · +' + (Number(d.settings.xpTarefaCalendario) || 0) + ' XP' : '')));
      cardTarefas.appendChild(linha);
    }
    this.tornarAcesso(cardTarefas, 'tarefas', 'ABRIR TAREFAS');
    this.conteudo.appendChild(cardTarefas);

    if (sistema) {
      /* Chefão semanal */
      const chef = semanaCorrida(d);
      const cardChef = this.cartao('👹 CHEFÃO SEMANAL — ' + chef.nome,
        'Segunda a domingo · o dano é o XP da semana · falhar faz ele voltar mais forte');
      const linhaChef = el('div', 'sl-chefao-linha');
      const barraChef = el('div', 'sl-barra sl-barra-chefao');
      const fillChef = el('div', 'sl-barra-fill' + (chef.derrotado ? ' derrotado' : ''));
      fillChef.style.width = Math.round(chef.dano / chef.hpMax * 100) + '%';
      barraChef.appendChild(fillChef);
      linhaChef.appendChild(barraChef);
      cardChef.appendChild(linhaChef);
      const infoChef = el('div', 'sl-chefao-info');
      if (chef.derrotado) {
        infoChef.appendChild(el('span', 'sl-status ok', '💀 DERROTADO — recompensa já creditada'));
      } else {
        infoChef.appendChild(el('span', 'sl-chefao-dano', '🗡 ' + chef.dano + ' / ' + chef.hpMax + ' HP'));
        infoChef.appendChild(el('span', 'sl-chefao-resta', 'restam ' + semanaCorrida(d).restante + ' HP'));
      }
      if (chef.fracassos > 0) infoChef.appendChild(el('span', 'sl-chefao-fracassos',
        '×' + chef.fracassos + ' mais forte (falhou ' + chef.fracassos + 'x)'));
      infoChef.title = 'Dano = XP ganho de segunda a domingo. Se não derrubar até domingo, ele volta com 25% mais vida.';
      cardChef.appendChild(infoChef);
      this.tornarAcesso(cardChef, 'chefao', 'ABRIR CHEFÃO');
      this.conteudo.appendChild(cardChef);

      /* Baú da Quest + Missão secreta */
      const q = questDoDia(d, data);
      const g = d.gamificacao;
      const bau = g.baus && g.baus[data];
      if (q.completa || bau) {
        const cardBau = this.cartao('🎁 BAÚ DA QUEST DIÁRIA',
          bau ? 'Aberto hoje — recompensa resgatada' : 'Quest completa! Abra o baú para sortear uma recompensa');
        if (bau) {
          cardBau.appendChild(el('div', 'sl-bau-aberto', '✨ ' + bau));
        } else {
          const btnBau = this.botao('✨ ABRIR BAÚ', 'primario', async () => {
            g.baus = g.baus || {};
            const loja = (g.loja || []).filter(x => x.nome);
            let premio;
            if (loja.length && Math.random() < 0.5) {
              const item = loja[Math.floor(Math.random() * loja.length)];
              g.premios = g.premios || [];
              g.premios.push({ nome: item.nome, data: data });
              premio = '🎫 Prêmio: ' + item.nome + ' (use na Loja)';
              tocarSom('bau');
            } else {
              const moedasGanhas = 20 + Math.floor(Math.random() * 31);
              g.moedasBonus = (Number(g.moedasBonus) || 0) + moedasGanhas;
              premio = '🪙 +' + moedasGanhas + ' moedas';
              tocarSom('bau');
            }
            g.baus[data] = premio;
            await this.salvar();
            new SistemaModal(this.app, ['BAÚ ABERTO! ' + premio + '.']).open();
            this.refresh();
          });
          cardBau.appendChild(btnBau);
        }
        this.conteudo.appendChild(cardBau);
      }

      /* Missão secreta */
      const ms = missaoSecretaDoDia(d);
      const cardMs = this.cartao('🗡 MISSÃO SECRETA',
        'Sorteada todo dia pelo Sistema — concluir vale +25 🪙');
      const linhaMs = el('div', 'sl-secreta-linha');
      const feita = g.secreta && g.secreta.feita;
      linhaMs.appendChild(el('span', 'sl-secreta-icone', ms.icone));
      linhaMs.appendChild(el('span', 'sl-secreta-desc', ms.desc));
      if (feita) linhaMs.appendChild(el('span', 'sl-status ok', '✅ CONCLUÍDA +25 🪙'));
      else linhaMs.appendChild(el('span', 'sl-secreta-pendente', 'em andamento…'));
      cardMs.appendChild(linhaMs);
      this.tornarAcesso(cardMs, 'secreta', 'ABRIR MISSÃO');
      this.conteudo.appendChild(cardMs);
    }

    const lista = this.cartao(sistema ? 'Itens da Quest' : 'Hábitos de hoje',
      sistema
        ? 'Cada item concluído vale ' + (Number(d.settings.xpHabito) || 10) + ' XP; completar a quest inteira vale +' + (Number(d.settings.xpQuest) || 50) + ' XP'
        : 'Marque o que foi feito — nos hábitos com − / +, o número é quantas vezes você fez hoje; cada + soma ao acumulado');
    for (const pilar of d.pilares) {
      const habs = todos.filter(h => h.pilar === pilar.id);
      if (!habs.length) continue;
      const programados = habs.filter(h => ehDiaDe(h, data));
      lista.appendChild(el('div', 'rh-subtitulo',
        ICONE_PILAR[pilar.id] + ' ' + pilar.nome + ' — ' +
        programados.filter(h => valorDia(d, data, h.id)).length + '/' + programados.length + ' hoje' +
        (programados.length < habs.length ? ' · ' + (habs.length - programados.length) + ' fora do dia' : '')));
      for (const h of habs) lista.appendChild(this.linhaHabito(h, data));
    }
    this.tornarAcesso(lista, 'itens', 'ABRIR ITENS');
    this.conteudo.appendChild(lista);

    // Modo "acesso aberto": mostra só o card clicado, com botão de voltar.
    if (this.hojeAberto) {
      const seletor = this.hojeAberto === 'quest'
        ? '.rh-card-acesso[data-acesso="quest"], .rh-card-acesso[data-acesso="itens"]'
        : '.rh-card-acesso[data-acesso="' + this.hojeAberto + '"]';
      const alvos = Array.from(this.conteudo.querySelectorAll(seletor));
      if (alvos.length) {
        const painel = el('div', 'rh-acesso-detalhe');
        painel.appendChild(this.botao('‹ VOLTAR AO HOJE', 'primario', () => {
          this.hojeAberto = null;
          this.refresh();
        }));
        for (const alvo of alvos) painel.appendChild(alvo);
        this.conteudo.empty();
        this.conteudo.appendChild(painel);
      } else {
        this.hojeAberto = null;
      }
    }
  }

  linhaHabito(h, data) {
    const d = this.dados();
    const valor = valorDia(d, data, h.id);
    const linha = el('div', 'rh-linha-habito');
    const passo = Number(h.metaDiaria) || 1;
    const marcador = el('button', 'rh-check' + (valor ? ' feito' : ''), valor ? '✓' : '');
    marcador.addEventListener('click', async () => {
      await this.plugin.alternar(h.id, data, passo);
      this.refresh();
    });
    linha.appendChild(marcador);
    const nome = el('div', 'rh-nome-habito');
    nome.appendChild(el('span', '', h.nome));
    const seq = sequencia(d, h, data);
    if (seq.atual) nome.appendChild(el('span', 'rh-seq', '🔥 ' + seq.atual));
    linha.appendChild(nome);
    if (h.tipo === 'contador') {
      const menos = el('button', 'rh-mini', '−');
      menos.title = 'Diminuir ' + passo + ' da quantidade feita hoje.';
      menos.addEventListener('click', async () => { await this.plugin.ajustar(h.id, data, -passo); this.refresh(); });
      const contador = el('span', 'rh-contador', String(valor || 0));
      contador.title = 'Quantidade feita hoje: ' + (valor || 0) + '. Clique para digitar o valor direto.';
      contador.classList.add('rh-contador-editavel');
      contador.addEventListener('click', () => {
        const input = el('input', 'rh-contador-input');
        input.type = 'number';
        input.min = '0';
        input.step = String(passo);
        input.value = String(valor || 0);
        contador.replaceWith(input);
        input.focus();
        input.select();
        let resolvido = false;
        const confirmar = async () => {
          if (resolvido) return;
          resolvido = true;
          await this.plugin.ajustarPara(h.id, data, input.value);
          this.refresh();
        };
        input.addEventListener('blur', confirmar);
        input.addEventListener('keydown', evento => {
          if (evento.key === 'Enter') { evento.preventDefault(); input.blur(); }
          if (evento.key === 'Escape') { resolvido = true; this.refresh(); }
        });
      });
      const mais = el('button', 'rh-mini', '+');
      mais.title = 'Aumentar ' + passo + ' na quantidade feita hoje.';
      mais.addEventListener('click', async () => { await this.plugin.ajustar(h.id, data, passo); this.refresh(); });
      linha.append(menos, contador, mais);
    } else {
      linha.appendChild(el('span', 'rh-tag', rotuloFrequencia(h)));
    }
    if (!ehDiaDe(h, data)) {
      linha.classList.add('rh-fora');
      linha.title = 'Não é dia programado (' + rotuloFrequencia(h) + '). Você ainda pode marcar.';
    }
    return linha;
  }

  /* -------------------- ABA: HÁBITOS -------------------- */
  renderHabitos() {
    const d = this.dados();
    const card = this.cartao('Todos os hábitos', 'Frequência, Qtd. Feito, sequência e últimos ' + (d.settings.diasHistorico || 14) + ' dias');
    card.appendChild(this.botao('＋ Novo hábito', 'primario', () => this.modalHabito()));
    const tabela = el('div', 'rh-tabela');
    const cab = el('div', 'rh-linha-tabela rh-cabecalho-tabela');
    cab.append(el('span', 'rh-col-nome', 'Hábito'), el('span', 'rh-col-pilar', 'Pilar'),
      el('span', 'rh-col-freq', 'Frequência'),
      el('span', 'rh-col-num', 'Qtd. Feito'), el('span', 'rh-col-num', 'Seq.'),
      el('span', 'rh-col-num', 'Recorde'), el('span', 'rh-col-hist', 'Histórico'), el('span', 'rh-col-acoes', ''));
    tabela.appendChild(cab);
    const n = d.settings.diasHistorico || 14;
    for (const h of d.habitos) {
      const tarefa = d.tarefas.find(t => t.habitoId === h.id);
      const seq = sequencia(d, h);
      const linha = el('div', 'rh-linha-tabela');
      const nome = el('span', 'rh-col-nome', (h.ativo === false ? '○ ' : '') + h.nome);
      nome.classList.add('rh-habito-clicavel');
      nome.title = 'Toque para ver detalhes, editar ou excluir';
      nome.addEventListener('click', () => new HabitoModal(this.app, h, this).open());
      linha.appendChild(nome);
      linha.appendChild(el('span', 'rh-col-pilar', (ICONE_PILAR[h.pilar] || (PILARES.find(p => p.id === h.pilar)?.icone) || '⭐') + ' ' + (PILARES.find(p => p.id === h.pilar)?.nome || h.pilar)));
      linha.appendChild(el('span', 'rh-col-freq', rotuloFrequencia(h)));
      const quantidade = el('span', 'rh-col-num', String(tarefa?.quantidade || 0));
      quantidade.title = 'Quantidade acumulada da tarefa de hábito: valor trazido do Notion + marcações feitas aqui.';
      linha.appendChild(quantidade);
      linha.appendChild(el('span', 'rh-col-num', String(seq.atual)));
      linha.appendChild(el('span', 'rh-col-num', String(seq.recorde)));
      const hist = el('span', 'rh-col-hist rh-hist');
      for (let i = n - 1; i >= 0; i--) {
        const data = deslocar(chaveHoje(), -i);
        const v = valorDia(d, data, h.id);
        const cel = el('span', 'rh-celula' + (v ? ' preenchida' : ''), v && h.tipo === 'contador' ? String(v) : '');
        cel.title = data;
        hist.appendChild(cel);
      }
      linha.appendChild(hist);
      const acoes = el('span', 'rh-col-acoes');
      acoes.appendChild(this.botao('✎', 'icon', () => this.modalHabito(h)));
      acoes.appendChild(this.botao('×', 'icon perigo', () => {
        new ConfirmModal(this.app, 'Excluir o hábito "' + h.nome + '"? Os registros diários serão mantidos.', () => {
          d.habitos = d.habitos.filter(x => x.id !== h.id);
          d.tarefas = d.tarefas.filter(t => t.habitoId !== h.id);
          this.salvar();
        }, 'Excluir hábito').open();
      }));
      linha.appendChild(acoes);
      tabela.appendChild(linha);
    }
    card.appendChild(tabela);
    this.conteudo.appendChild(card);
    this.renderCalendario();
  }

  /* -------------------- CALENDÁRIO DE HÁBITOS (grade própria + ponte ICS) -------------------- */
  renderCalendario() {
    const d = this.dados();
    const cartaoCal = this.cartao('Calendário de hábitos',
      'Clique num dia para ver os hábitos feitos naquele dia. Os mesmos dados alimentam o Full Calendar via .ics.');
    const acoes = el('div', 'rh-calendario-acoes');
    acoes.appendChild(this.botao('↻ Sincronizar .ics', '', async () => {
      const ok = await this.plugin.sincronizarICS();
      notificar(ok ? 'ICS sincronizado com o Full Calendar' : 'Falha ao sincronizar');
    }));
    acoes.appendChild(this.botao('Abrir no Full Calendar', '', () => this.plugin.abrirCalendario()));
    cartaoCal.appendChild(acoes);

    const nav = el('div', 'rh-calendario-nav');
    const anterior = el('button', 'rh-nav-btn', '‹');
    anterior.title = 'Mês anterior';
    anterior.addEventListener('click', () => { this.mesCalendario = deslocarMes(this.mesCalendario, -1); this.refresh(); });
    const titulo = el('span', 'rh-calendario-titulo',
      formatar(this.mesCalendario + '-01', { month: 'long', year: 'numeric' }));
    const proximo = el('button', 'rh-nav-btn', '›');
    proximo.title = 'Próximo mês';
    proximo.addEventListener('click', () => { this.mesCalendario = deslocarMes(this.mesCalendario, 1); this.refresh(); });
    nav.append(anterior, titulo, proximo);
    cartaoCal.appendChild(nav);

    const grade = el('div', 'rh-cal-grade');
    for (const nome of ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']) {
      grade.appendChild(el('div', 'rh-cal-semana', nome));
    }
    const [ano, mes] = this.mesCalendario.split('-').map(Number);
    const totalDias = new Date(ano, mes, 0).getDate();
    const offset = (new Date(ano, mes - 1, 1).getDay() + 6) % 7;
    for (let i = 0; i < offset; i++) grade.appendChild(el('div', 'rh-cal-celula vazia'));

    for (let dia = 1; dia <= totalDias; dia++) {
      const chave = ano + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
      const programados = d.habitos.filter(h => h.ativo !== false && ehDiaDe(h, chave));
      const feitos = programados.filter(h => Number(valorDia(d, chave, h.id)) > 0);
      const treinos = d.registroTreinos.filter(t => t.data === chave);
      const pct = programados.length ? Math.round(feitos.length / programados.length * 100) : 0;
      const classe = 'rh-cal-celula' + (pct >= 100 ? ' completa' : pct > 0 ? ' parcial' : '') +
        (chave === chaveHoje() ? ' hoje' : '');
      const celula = el('button', classe);
      celula.appendChild(el('span', 'rh-cal-num', String(dia)));
      if (feitos.length) celula.appendChild(el('span', 'rh-cal-badge', feitos.length + '/' + programados.length));
      if (treinos.length) celula.appendChild(el('span', 'rh-cal-treino', '🏋'));
      celula.title = chave + ' — ' + feitos.length + '/' + programados.length + ' hábitos' +
        (treinos.length ? ' · ' + treinos.length + ' treino(s)' : '') + ' (clique para ver)';
      celula.addEventListener('click', () => new DiaModal(this.app, chave, this).open());
      grade.appendChild(celula);
    }
    cartaoCal.appendChild(grade);
    cartaoCal.appendChild(el('div', 'rh-legenda',
      'Dia escuro = nenhum hábito · parcial = alguns ✓ · completo = todos ✓ · 🏋 = treino registrado'));
    this.conteudo.appendChild(cartaoCal);
  }

  /* -------------------- ABA: METAS -------------------- */
  renderMetas() {
    const d = this.dados();
    // Tela do arquivo: substitui a lista ativa (volta pelo botão)
    if (this.metasArquivadasAbertas) return this.renderMetasArquivadas(d);
    const sistema = d.settings.sistemaAtivo !== false;
    const card = this.cartao(sistema ? 'Metas · Portões' : 'Metas',
      sistema
        ? 'Cada meta é um PORTÃO: rank pela Qtd. Meta · abrir = progresso · conquistar vale ' + (Number(d.settings.xpMeta) || 100) + ' XP'
        : 'Alvo mensal (Qtd. Meta) · Qtd. Feito vem do hábito ou de lançamento manual');
    card.appendChild(this.botao('＋ Nova meta', 'primario', () => this.modalMeta()));
    // Arquivadas ficam numa tela própria (dentro da mesma aba), pra não
    // poluir as metas em andamento.
    const ativas = d.metas.filter(m => !m.concluida);
    const arquivadas = d.metas.filter(m => m.concluida);
    if (arquivadas.length) {
      card.appendChild(this.botao('📦 Arquivadas (' + arquivadas.length + ')', '', () => {
        this.metasArquivadasAbertas = true;
        this.refresh();
      }));
    }
    const agrupados = {};
    for (const m of ativas) {
      const chave = m.projetoId || 'sem-projeto';
      (agrupados[chave] = agrupados[chave] || []).push(m);
    }
    for (const [projId, metas] of Object.entries(agrupados)) {
      const projeto = d.projetos.find(p => p.id === projId);
      const secao = el('div', 'rh-secao');
      secao.appendChild(el('div', 'rh-secao-titulo', '📁 ' + (projeto?.nome || 'Sem projeto')));
      const grade = el('div', 'rh-grade');
      // Ativas primeiro, arquivadas (concluídas) por último na seção
      const metasOrdenadas = metas.slice().sort((a, b) => Number(!!a.concluida) - Number(!!b.concluida));
      for (const meta of metasOrdenadas) {
        const calc = calcMeta(d, meta);
        const origemNome = meta.origem === 'manual'
          ? 'manual'
          : meta.origem === 'livros'
            ? 'Biblioteca'
            : (d.habitos.find(h => h.id === meta.habitoId)?.nome || 'hábito');
        const periodoTexto = meta.origem === 'livros'
          ? 'janela: ' + (meta.dataInicio || 'início') + ' → ' + (meta.dataFim || 'hoje')
          : (meta.mes ? formatar(meta.mes + '-01', { month: 'long', year: 'numeric' }) : 'sem mês');
        const m = this.cartao(meta.nome, periodoTexto + ' · origem: ' + origemNome);
        m.colarCapa(meta.capa);
        if (meta.concluida) m.classList.add('rh-card-arquivada');
        m.classList.add('rh-card-clicavel');
        m.title = 'Clique para abrir os detalhes desta meta';
        m.addEventListener('click', () => new MetaModal(this.app, meta, this).open());
        const linha = el('div', 'rh-valores');
        linha.appendChild(el('span', 'rh-grande', calc.pct + '%'));
        linha.appendChild(el('span', 'rh-card-sub', calc.feito + ' / ' + calc.alvo));
        m.appendChild(linha);
        m.appendChild(this.barra(calc.pct, calc.atingida ? 'sucesso' : ''));
        if (sistema) {
          const rank = rankPortao(calc.alvo);
          const estado = calc.atingida ? 'CONQUISTADO' : calc.feito > 0 ? 'ABERTO' : 'FECHADO';
          const gate = el('span', 'sl-gate ' + (calc.atingida ? 'conquistado portal' : calc.feito > 0 ? 'aberto' : 'fechado'),
            '🚪 PORTÃO ' + rank + ' · ' + estado);
          gate.title = 'Rank do portão pela Qtd. Meta (' + calc.alvo + '). Conquistar vale ' + (Number(d.settings.xpMeta) || 100) + ' XP.';
          m.appendChild(gate);
        }
        if (calc.atingida) m.appendChild(el('span', 'rh-status ok', '🎯 META ATINGIDA'));
        if (meta.concluida) {
          const selo = el('span', 'rh-status ' + (meta.resultado === 'sucesso' ? 'ok' : 'ruim'),
            meta.resultado === 'sucesso' ? '🏆 CUMPRIDA' : '💀 FRACASSADA');
          selo.title = 'Meta arquivada em ' + (meta.concluidaEm || '—') + ' · fora do progresso do projeto';
          m.appendChild(selo);
        }
        // Prazo final: mostra a data, o estado vencida e a recompensa paga
        if (meta.dataFim) {
          const tagPrazo = el('span', 'rh-tag', '📅 prazo: ' + meta.dataFim);
          tagPrazo.title = 'O alvo final deve ser concluído até esta data. Concluir no prazo paga ' +
            (Number(d.settings.xpRecompensaPrazo) || 0) + ' XP e ' + (Number(d.settings.moedasRecompensaPrazo) || 0) + ' moedas; vencer sem concluir perde ' +
            (Number(d.settings.xpPenalidadePrazo) || 0) + ' XP.';
          m.appendChild(tagPrazo);
        }
        if (metaVencida(meta)) {
          const tagVenc = el('span', 'rh-status ruim',
            '⏰ VENCIDA' + (meta.penalidadePrazo ? ' (' + meta.penalidadePrazo.xp + ' XP)' : ''));
          tagVenc.title = 'Prazo terminou em ' + meta.dataFim + ' sem conclusão. Penalidade aplicada uma única vez.';
          m.appendChild(tagVenc);
          if (!meta.prazoEstendido) {
            m.appendChild(this.botao('⏳ Renegociar prazo', '', e => {
              e.stopPropagation();
              new FormModal(this.app, 'Renegociar prazo — ' + meta.nome, [
                { key: 'dataFim', label: 'Novo prazo final (AAAA-MM-DD)', type: 'date', value: deslocar(chaveHoje(), 30) }
              ], async v => {
                await renegociarPrazoMeta(this.plugin, meta, v.dataFim);
                this.refresh();
              }).open();
            }));
          }
        }
        if (meta.recompensaPrazo) {
          const tagRecomp = el('span', 'rh-status ok',
            '🎁 +' + meta.recompensaPrazo.xp + ' XP · +' + meta.recompensaPrazo.moedas + ' moedas');
          tagRecomp.title = 'Recompensa por concluir dentro do prazo (' + meta.recompensaPrazo.em + ').';
          m.appendChild(tagRecomp);
        }
        const finalCalc = calcMetaFinal(d, meta);
        if (finalCalc) {
          m.appendChild(el('span', 'rh-tag',
            '🏁 ' + finalCalc.feito + '/' + finalCalc.alvo + ' (' + finalCalc.pct + '%)' +
            (finalCalc.atingida ? ' ✅' : '')));
        }
        const rodape = el('div', 'rh-rodape');
        rodape.appendChild(el('span', 'rh-tag', meta.tipo || 'meta mensal'));
        // Concluir = arquivar: ganha selo de cumprida/fracassada e sai do progresso
        const caixaConcluir = el('label', 'rh-meta-concluir');
        const cbConcluir = el('input');
        cbConcluir.type = 'checkbox';
        cbConcluir.checked = !!meta.concluida;
        caixaConcluir.append(cbConcluir, document.createTextNode(' Concluída'));
        caixaConcluir.addEventListener('click', e => e.stopPropagation());
        cbConcluir.addEventListener('change', async e => {
          e.stopPropagation();
          await definirConclusaoMeta(this.plugin, meta, cbConcluir.checked);
          this.refresh();
        });
        rodape.appendChild(caixaConcluir);
        if (meta.origem === 'manual') {
          rodape.appendChild(this.botao('＋ Lançar', 'primario', e => {
            e.stopPropagation();
            this.modalLancamento(meta);
          }));
          for (const l of (meta.lancamentos || []).slice(-3)) {
            rodape.appendChild(el('span', 'rh-tag', l.data + ': +' + l.valor));
          }
        }
        const acoes = el('span', 'rh-acoes');
        acoes.appendChild(this.botao('📷', 'icon', e => {
          e.stopPropagation();
          this.plugin.anexarArquivo('capa', meta, 'capa', () => this.refresh());
        }));
        if (meta.capa) acoes.appendChild(this.botao('⊘', 'icon perigo', async e => {
          e.stopPropagation();
          meta.capa = '';
          await this.plugin.salvar();
          this.refresh();
        }));
        acoes.appendChild(this.botao('✎', 'icon', e => {
          e.stopPropagation();
          this.modalMeta(meta);
        }));
        acoes.appendChild(this.botao('×', 'icon perigo', e => {
          e.stopPropagation();
          new ConfirmModal(this.app, 'Excluir a meta "' + meta.nome + '"?', () => {
            d.metas = d.metas.filter(x => x.id !== meta.id);
            for (const p of d.projetos) p.metaIds = (p.metaIds || []).filter(id => id !== meta.id);
            for (const t of d.tarefas) t.metaIds = (t.metaIds || []).filter(id => id !== meta.id);
            for (const p of d.pilares) p.metaIds = (p.metaIds || []).filter(id => id !== meta.id);
            this.salvar();
          }, 'Excluir meta').open();
        }));
        rodape.appendChild(acoes);
        m.appendChild(rodape);
        grade.appendChild(m);
      }
      secao.appendChild(grade);
      card.appendChild(secao);
    }
    this.conteudo.appendChild(card);
  }

  /* Tela do arquivo de metas (a mesma aba, com voltar): agrupa por ano e,
     dentro do ano, separa cumpridas de fracassadas. */
  renderMetasArquivadas(d) {
    const arquivadas = (d.metas || []).filter(m => m.concluida);
    const card = this.cartao('📦 Metas arquivadas',
      arquivadas.length + ' meta(s) concluída(s) · agrupadas pelo ano da Data de início');
    card.appendChild(this.botao('← Voltar para as metas', '', () => {
      this.metasArquivadasAbertas = false;
      this.refresh();
    }));
    const porAno = {};
    for (const m of arquivadas) {
      const ano = anoDaMeta(m);
      (porAno[ano] = porAno[ano] || []).push(m);
    }
    if (!this._anosArquivados) this._anosArquivados = new Set(Object.keys(porAno));
    for (const ano of Object.keys(porAno).sort().reverse()) {
      const metasAno = porAno[ano];
      const cumpridas = metasAno.filter(m => m.resultado === 'sucesso');
      const fracassadas = metasAno.filter(m => m.resultado !== 'sucesso');
      const aberto = this._anosArquivados.has(ano);
      const cardAno = el('div', 'rh-card rh-ano-arquivado rh-card-clicavel' + (aberto ? ' aberto' : ''));
      cardAno.appendChild(el('div', 'rh-card-titulo', '📅 Ano de ' + ano + (aberto ? ' ▾' : ' ▸')));
      cardAno.appendChild(el('div', 'rh-card-sub',
        metasAno.length + ' meta(s) · 🏆 ' + cumpridas.length + ' cumprida(s) · 💀 ' +
        fracassadas.length + ' fracassada(s)' + (aberto ? '' : ' · clique para abrir')));
      cardAno.addEventListener('click', () => {
        if (this._anosArquivados.has(ano)) this._anosArquivados.delete(ano);
        else this._anosArquivados.add(ano);
        this.refresh();
      });
      card.appendChild(cardAno);
      if (!aberto) continue;
      for (const [titulo, lista] of [['🏆 Concluídas', cumpridas], ['💀 Fracassadas', fracassadas]]) {
        if (!lista.length) continue;
        card.appendChild(el('div', 'rh-secao-titulo', titulo + ' (' + lista.length + ')'));
        const grade = el('div', 'rh-grade rh-grade-arquivadas');
        for (const meta of lista) grade.appendChild(this.cartaoMetaArquivada(meta));
        card.appendChild(grade);
      }
    }
    this.conteudo.appendChild(card);
  }

  /* Card compacto de uma meta arquivada (dentro do arquivo por ano) */
  cartaoMetaArquivada(meta) {
    const d = this.dados();
    const calc = calcMeta(d, meta);
    const m = el('div', 'rh-card rh-card-clicavel rh-card-arquivada');
    m.title = 'Clique para abrir os detalhes desta meta arquivada';
    m.appendChild(el('div', 'rh-card-titulo', meta.nome));
    const periodo = meta.dataInicio ? 'início ' + meta.dataInicio : (meta.mes || '');
    m.appendChild(el('div', 'rh-card-sub', periodo + (meta.dataFim ? ' · prazo ' + meta.dataFim : '')));
    const linha = el('div', 'rh-valores');
    linha.appendChild(el('span', 'rh-grande', calc.pct + '%'));
    linha.appendChild(el('span', 'rh-card-sub', calc.feito + ' / ' + calc.alvo));
    m.appendChild(linha);
    m.appendChild(this.barra(calc.pct, calc.atingida ? 'sucesso' : ''));
    m.appendChild(el('span', 'rh-status ' + (meta.resultado === 'sucesso' ? 'ok' : 'ruim'),
      meta.resultado === 'sucesso' ? '🏆 CUMPRIDA' : '💀 FRACASSADA'));
    if (meta.concluidaEm) m.appendChild(el('span', 'rh-tag', '📦 arquivada em ' + meta.concluidaEm));
    if (meta.recompensaPrazo) {
      m.appendChild(el('span', 'rh-status ok', '🎁 +' + meta.recompensaPrazo.xp + ' XP · +' + meta.recompensaPrazo.moedas + ' moedas'));
    }
    if (meta.penalidadePrazo) {
      m.appendChild(el('span', 'rh-status ruim', '⏰ ' + meta.penalidadePrazo.xp + ' XP'));
    }
    m.addEventListener('click', () => new MetaModal(this.app, meta, this).open());
    return m;
  }

  /* -------------------- ABA: PROJETOS -------------------- */
  renderProjetos() {
    const d = this.dados();
    const sistema = d.settings.sistemaAtivo !== false;
    const card = this.cartao(sistema ? 'Projetos · Missões Principais' : 'Projetos',
      sistema
        ? 'Rank da missão pelas metas (E→S) · concluir vale XP e notifica o Sistema'
        : 'Agrupados por pilar — clique num cartão para ver prazo, ritmo e detalhes');
    card.appendChild(this.botao('＋ Novo projeto', 'primario', () => this.modalProjeto()));
    const agrupados = {};
    for (const p of d.projetos) {
      const pilar = d.pilares.find(x => (x.projetoIds || []).includes(p.id));
      const chave = pilar ? pilar.id : 'sem-pilar';
      (agrupados[chave] = agrupados[chave] || []).push(p);
    }
    for (const pilar of d.pilares) {
      const projetos = agrupados[pilar.id] || [];
      if (!projetos.length) continue;
      const secao = el('div', 'rh-secao');
      secao.appendChild(el('div', 'rh-secao-titulo', ICONE_PILAR[pilar.id] + ' ' + pilar.nome));
      secao.appendChild(this.gradeProjetos(projetos, d));
      card.appendChild(secao);
    }
    if ((agrupados['sem-pilar'] || []).length) {
      const secao = el('div', 'rh-secao');
      secao.appendChild(el('div', 'rh-secao-titulo', 'Sem pilar'));
      secao.appendChild(this.gradeProjetos(agrupados['sem-pilar'], d));
      card.appendChild(secao);
    }
    this.conteudo.appendChild(card);
  }

  gradeProjetos(projetos, d) {
    const grade = el('div', 'rh-grade');
    for (const p of projetos) {
      const calc = calcProjeto(d, p);
      const info = prazoInfo(p);
      const status = statusProjetoAuto(d, p);
      const ritmo = ritmoProjeto(p, calc, info);
      const c = this.cartao(p.nome, p.status || '');
      c.colarCapa(p.capa);
      c.classList.add('rh-card-clicavel');
      c.title = 'Clique para abrir os detalhes do projeto';
      c.addEventListener('click', () => new ProjetoModal(this.app, p, this).open());
      for (const area of (p.areas || [])) c.appendChild(el('span', 'rh-chip', area));
      c.appendChild(el('span', 'rh-status ' + status.classe + ' rh-status-projeto', status.texto));
      if (d.settings.sistemaAtivo !== false) {
        const rankM = rankMissao(d, p);
        const concluida = missaoConcluida(d, p);
        const chip = el('span', 'sl-missao' + (concluida ? ' concluida' : ''),
          '🗡 MISSÃO ' + rankM.letra + (concluida ? ' · CONCLUÍDA +' + xpMissao(d, p) + ' XP' : ' · recompensa +' + xpMissao(d, p) + ' XP'));
        chip.title = 'Rank da missão pelo número de metas (' + calc.metas.length +
          '). Concluir a missão vale ' + xpMissao(d, p) + ' XP.';
        c.appendChild(chip);
      }
      if (info) {
        c.appendChild(el('div', 'rh-card-sub',
          info.restantes >= 0 ? 'Faltam ' + info.restantes + ' dias · prazo ' + info.decorrido + '% decorrido'
            : 'Venceu há ' + Math.abs(info.restantes) + ' dias'));
      }
      const linha = el('div', 'rh-valores');
      linha.appendChild(el('span', 'rh-grande', calc.pct + '%'));
      linha.appendChild(el('span', 'rh-card-sub', calc.metas.length + ' metas'));
      c.appendChild(linha);
      c.appendChild(this.barra(calc.pct));
      if (ritmo) c.appendChild(el('span', 'rh-status ' + ritmo.classe, ritmo.texto));
      if (p.visionBoard) c.appendChild(el('div', 'rh-tag', '🎯 Vision Board: ' + p.visionBoard));
      const rodape = el('div', 'rh-rodape');
      rodape.appendChild(this.botao('📷', 'icon', e => {
        e.stopPropagation();
        this.plugin.anexarArquivo('capa', p, 'capa', () => this.refresh());
      }));
      if (p.capa) rodape.appendChild(this.botao('⊘', 'icon perigo', async e => {
        e.stopPropagation();
        p.capa = '';
        await this.plugin.salvar();
        this.refresh();
      }));
      rodape.appendChild(this.botao('✎', 'icon', e => {
        e.stopPropagation();
        this.modalProjeto(p);
      }));
      rodape.appendChild(this.botao('×', 'icon perigo', e => {
        e.stopPropagation();
        new ConfirmModal(this.app, 'Excluir o projeto "' + p.nome + '"?', () => {
          d.projetos = d.projetos.filter(x => x.id !== p.id);
          for (const m of d.metas) if (m.projetoId === p.id) m.projetoId = '';
          for (const pil of d.pilares) pil.projetoIds = (pil.projetoIds || []).filter(id => id !== p.id);
          this.salvar();
        }, 'Excluir projeto').open();
      }));
      c.appendChild(rodape);
      grade.appendChild(c);
    }
    return grade;
  }

  /* -------------------- DETALHE DO PILAR (aberto pelo banner) -------------------- */
  renderPilarDetalhe(pilar) {
    const d = this.dados();
    const calc = calcPilar(d, pilar);
    const pctStatus = pctStatusPilar(d, pilar, calc);
    const status = statusPilar(pctStatus, d.settings);

    this.conteudo.appendChild(this.botao('← Voltar', '', () => {
      this.pilarAberto = null;
      this.refresh();
    }));

    const cabecalho = this.cartao((pilar.icone || ICONE_PILAR[pilar.id] || '⭐') + ' ' + pilar.nome, pilar.descricao || '');
    cabecalho.style.setProperty('--pilar', pilar.cor || COR_PILAR[pilar.id] || 'var(--interactive-accent)');
    cabecalho.colarCapa(pilar.capa);
    cabecalho.appendChild(el('span', 'rh-status ' + status.classe, status.texto));
    const nvP = nivelPilar(d, pilar);
    cabecalho.appendChild(el('span', 'sl-nv-pilar grande', 'NV ' + nvP.nivel))
      .title = 'Nível da área de treinamento deste pilar — a cada 10% de progresso sobe 1 nível (máx. 10). Bônus de atributo: +' + nvP.bônus;
    const valores = el('div', 'rh-valores');
    const grande = el('div', 'rh-grande', pctStatus + '%');
    grande.title = 'NÚMERO GRANDE — status do pilar (' +
      (d.settings.pilarStatusBase === 'hoje' ? 'hábitos marcados hoje.' : 'média do progresso dos projetos.') + ')';
    valores.appendChild(grande);
    const pequeno = el('div', 'rh-card-sub',
      rotuloComplementar(d, pilar, calc) + ' · ' + calc.metas.length + ' metas · ' + calc.projetos.length + ' projetos');
    pequeno.title = d.settings.pilarStatusBase === 'hoje'
      ? 'NÚMERO PEQUENO — progresso das metas do pilar (cadeia).'
      : 'NÚMERO PEQUENO — hábitos concluídos hoje neste pilar.';
    valores.appendChild(pequeno);
    cabecalho.appendChild(valores);
    cabecalho.appendChild(el('div', 'rh-banner-legenda',
      'Dois números, duas funções: o grande é o STATUS DO PILAR (padrão: cadeia das metas); o pequeno é o complemento — hábitos de hoje. Troque a base em Ajustes para inverter.'));
    cabecalho.appendChild(this.barra(pctStatus, 'pilar'));
    cabecalho.appendChild(el('div', 'rh-cadeia',
      'Hábitos (contador) → Metas (quantidade) → Projetos → Pilares. Cada projeto vale 1 na média do pilar, independentemente do número de metas; o status usa os limiares de Ajustes.'));
    this.conteudo.appendChild(cabecalho);

    const metas = this.cartao('Metas do pilar', 'Qtd. Feito ÷ Qtd. Meta no mês da meta');
    for (const m of calc.metas) {
      const mc = calcMeta(d, m);
      const bloco = el('div', 'rh-item-meta');
      const titulo = el('div', 'rh-item-titulo', m.nome + ' — ' + mc.feito + '/' + mc.alvo);
      titulo.appendChild(el('span', 'rh-item-pct', mc.pct + '%'));
      bloco.appendChild(titulo);
      bloco.appendChild(this.barra(mc.pct));
      metas.appendChild(bloco);
    }
    if (!calc.metas.length) metas.appendChild(el('div', 'rh-vazio', 'Nenhuma meta vinculada.'));
    metas.appendChild(this.botao('Editar vínculos', '', () => this.modalVincular(pilar)));
    this.conteudo.appendChild(metas);

    const projetos = this.cartao('Projetos do pilar', 'Progresso = média das metas do projeto');
    for (const pr of calc.projetos) {
      const cp = calcProjeto(d, pr);
      const bloco = el('div', 'rh-item-projeto');
      bloco.appendChild(el('div', 'rh-item-titulo', '📁 ' + pr.nome + ' — ' + cp.pct + '%'));
      bloco.appendChild(el('div', 'rh-card-sub',
        (pr.areas || []).join(' · ') + ' · ' + (pr.status || '') +
        ((pr.inicio || pr.fim) ? ' · ' + (pr.inicio || '—') + ' → ' + (pr.fim || '—') : '')));
      bloco.appendChild(this.barra(cp.pct));
      projetos.appendChild(bloco);
    }
    if (!calc.projetos.length) projetos.appendChild(el('div', 'rh-vazio', 'Nenhum projeto vinculado.'));
    this.conteudo.appendChild(projetos);

    const acoesPilar = this.cartao('Gerenciar pilar');
    acoesPilar.appendChild(this.botao('✎ Editar pilar', '', () => new PilarModal(this.app, pilar, this).open()));
    acoesPilar.appendChild(this.botao('Excluir pilar', 'perigo', () => {
      new ConfirmModal(this.app, 'Excluir o pilar "' + pilar.nome + '"? Projetos e hábitos não serão apagados.', () => {
        const dd = this.plugin.dados;
        dd.pilares = dd.pilares.filter(x => x.id !== pilar.id);
        this.pilarAberto = null;
        this.plugin.salvar();
        this.refresh();
      }, 'Excluir pilar').open();
    }));
    this.conteudo.appendChild(acoesPilar);
  }

  /* -------------------- ABA: TREINOS -------------------- */
  renderTreinos() {
    const d = this.dados();
    const hoje = chaveHoje();
    if (d.settings.sistemaAtivo !== false) {
      // Rank de Treino no TOPO da aba (visível ao abrir Treinos);
      // a escala de títulos abre ao clicar no card.
      const rt = rankTreino(d);
      const cardRank = this.cartao('🏅 RANK DE TREINO — CALISTENIA',
        'Consistência semanal rumo ao próximo título · clique para ver a escala');
      cardRank.classList.add('rh-rank-treino-card');
      cardRank.setAttribute('role', 'button');
      cardRank.setAttribute('tabindex', '0');
      const corpoRank = el('div', 'rh-rank-treino-corpo');
      corpoRank.appendChild(el('div', 'rh-rank-selo', rt.atual.icone));
      const infoRank = el('div', 'rh-rank-treino-info');
      infoRank.appendChild(el('div', 'rh-rank-atual', rt.atual.icone + ' ' + rt.atual.nome));
      infoRank.appendChild(el('div', 'rh-card-sub',
        'Sequência: ' + rt.sequencia + ' seguida(s) 🔥 · ' + rt.semanas + ' semana(s) efetivas pro rank' +
        (rt.proximo ? ' · faltam ' + rt.faltam + ' para ' + rt.proximo.icone + ' ' + rt.proximo.nome : ' · título máximo atingido! 👑')));
      infoRank.appendChild(this.barra(rt.pct));
      infoRank.appendChild(el('div', 'rh-card-sub',
        'No histórico: ' + rt.totalConsistentes + ' semana(s) consistente(s) no total (não conta pro rank)'));
      infoRank.appendChild(el('div', 'rh-card-sub',
        '⚡ Bônus de XP deste rank: +' + rt.xpBonus + ' (entra no nível e nas moedas; caiu o rank, esse XP sai junto)'));
      corpoRank.appendChild(infoRank);
      cardRank.appendChild(corpoRank);
      cardRank.appendChild(el('span', 'rh-card-acesso-selo', this.mostrarRanksTreino ? '▾ recolher' : '▸ ver ranks'));
      if (this.mostrarRanksTreino) {
        const tabRank = el('div', 'rh-rank-tabela');
        const cabRank = el('div', 'rh-rank-linha cabecalho');
        cabRank.appendChild(el('span', 'rh-rank-letra', '◆'));
        cabRank.appendChild(el('span', 'rh-rank-nome', 'Título'));
        cabRank.appendChild(el('span', 'rh-rank-sem', 'Semanas'));
        cabRank.appendChild(el('span', 'rh-rank-marco', 'Marco típico na calistenia'));
        tabRank.appendChild(cabRank);
        for (const r of RANKS_TREINO) {
          const linhaRank = el('div', 'rh-rank-linha' + (r === rt.atual ? ' atual' : '') + (r.nome === 'Guerreiro' ? ' objetivo' : ''));
          linhaRank.appendChild(el('span', 'rh-rank-letra', r.icone));
          linhaRank.appendChild(el('span', 'rh-rank-nome', r.nome));
          linhaRank.appendChild(el('span', 'rh-rank-sem', (r.nome === 'Iniciante' ? '0–3' : r.min + ' sem.') + ' · +' + r.xp + ' XP'));
          linhaRank.appendChild(el('span', 'rh-rank-marco', r.marco));
          tabRank.appendChild(linhaRank);
        }
        cardRank.appendChild(tabRank);
        cardRank.appendChild(el('div', 'rh-card-sub',
          'Semana consistente = seg–dom com ≥ ' + rt.meta + ' treinos registrados. Cada semana consistente soma 1 às semanas efetivas; vacilou uma semana encerrada sem bater a meta, desconta 4 — o rank desce degrau por degrau conforme o vacilo, sem cair da estaca um do topo. O bônus de XP do rank entra no XP total enquanto o rank estiver ativo — caiu o rank, o bônus cai junto.'));
      }
      const alternarRanks = () => { this.mostrarRanksTreino = !this.mostrarRanksTreino; this.refresh(); };
      cardRank.addEventListener('click', alternarRanks);
      cardRank.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternarRanks(); } });
      this.conteudo.appendChild(cardRank);

      const temHoje = (d.registroTreinos || []).some(r => r.data === hoje);
      const seq = sequenciaTreinos(d);
      const semana = (d.registroTreinos || []).filter(r => r.data > deslocar(hoje, -7) && r.data <= hoje).length;
      const gate = el('div', 'sl-gate-diario ' + (temHoje ? ' conquistado' : ' pendente'));
      const esq = el('div', 'sl-gate-diario-esq');
      esq.appendChild(el('div', 'sl-gate-diario-titulo',
        temHoje ? '🚪 PORTÃO DE TREINO — ABERTO' : '🚪 PORTÃO DE TREINO — FECHADO'));
      esq.appendChild(el('div', 'sl-gate-diario-sub',
        (temHoje ? 'Treino de hoje registrado ✓' : 'Nenhum treino registrado hoje') +
        ' · ' + semana + ' nos últimos 7 dias · sequência ' + seq + ' 🔥'));
      gate.appendChild(esq);
      if (!temHoje) {
        const acao = el('button', 'sl-gate-diario-acao', '⚡ REGISTRAR TREINO DE HOJE');
        acao.title = 'Registra o treino de hoje E marca o hábito Calistenia automaticamente';
        acao.addEventListener('click', async () => { await this.plugin.registrarTreinoHoje(); });
        gate.appendChild(acao);
      }
      this.conteudo.appendChild(gate);

      // HUD de treinos
      const hud = el('div', 'rh-grade');
      const metaSemanal = Math.max(1, Math.min(31, Number(d.settings.metaTreinosSemana) || 3));
      const painéis = [
        ['Sequência atual', seq + ' 🔥', ''],
        ['XP da semana', '+' + (semana * 30), ' gold'],
        ['Treinos no mês', String((d.registroTreinos || []).filter(r => String(r.data).slice(0, 7) === hoje.slice(0, 7)).length), ' ok']
      ];
      for (const [rotulo, valor, classe] of painéis) {
        const p = this.cartao(rotulo);
        p.appendChild(el('div', 'rh-grande' + classe, valor));
        hud.appendChild(p);
      }
      const prog = this.cartao('Progresso do Portão (meta semanal: ' + metaSemanal + ' treinos)');
      prog.appendChild(this.barra(Math.min(100, Math.round(semana / metaSemanal * 100))));
      prog.appendChild(el('div', 'rh-card-sub', semana + ' / ' + metaSemanal + ' treinos'));
      hud.appendChild(prog);
      this.conteudo.appendChild(hud);

      // Mapa de calor da semana
      const mapa = this.cartao('📅 Mapa da semana', 'Cada ✓ é um treino registrado');
      const gradeMapa = el('div', 'rh-mapa-semana');
      for (const dia of mapaSemanaTreino(d)) {
        const c = el('div', 'rh-mapa-dia' + (dia.feito ? ' feito' : '') + (dia.hoje ? ' hoje' : ''));
        c.appendChild(el('div', 'rh-mapa-label', dia.nome));
        c.appendChild(el('div', 'rh-mapa-valor', dia.feito ? '✓' : '·'));
        c.title = dia.data + (dia.feito ? ' — treino registrado' : ' — sem treino');
       gradeMapa.appendChild(c);
      }
      mapa.appendChild(gradeMapa);
      this.conteudo.appendChild(mapa);

      // Chefão de treino
      const chef = chefaoTreino(d);
      const chefCard = this.cartao('⚔️ Chefão Semanal de Treino');
      const inner = el('div', 'sl-gate-diario ' + (chef.derrotado ? ' conquistado' : ' pendente'));
      inner.appendChild(el('div', 'sl-gate-diario-titulo',
        chef.derrotado ? '👹 DERROTADO — +50 🪙' : '👹 GUARDIÃO DO GINÁSIO — ' + chef.dano + ' / ' + chef.hpMax + ' HP'));
      inner.appendChild(this.barra(Math.min(100, Math.round(chef.dano / chef.hpMax * 100)), 'sucesso'));
      inner.appendChild(el('div', 'sl-gate-diario-sub',
        'Cada treino causa 100 de dano. Derrote antes de domingo para ganhar +50 🪙.'));
      chefCard.appendChild(inner);
      this.conteudo.appendChild(chefCard);

      // Selos de treino
      const selos = this.cartao('🏅 Selos de Treino (conquistas)');
      const gradeSelos = el('div', 'rh-grade');
      for (const s of selosTreino(d)) {
        const c = el('div', 'rh-selo' + (s.on ? ' on' : ''));
        c.appendChild(el('div', 'rh-selo-ico', s.icone));
        c.appendChild(el('div', 'rh-selo-nome', s.nome));
        c.appendChild(el('div', 'rh-card-sub', s.desc));
        c.title = s.on ? 'Conquista desbloqueada' : 'Ainda não desbloqueada';
        gradeSelos.appendChild(c);
      }
      selos.appendChild(gradeSelos);
      this.conteudo.appendChild(selos);
    }
    const topo = this.cartao('Treinos de calistenia', 'Réplica completa da página Treinos do Notion');
    topo.appendChild(this.botao('＋ Registrar treino', 'primario', () => this.modalTreino()));
    topo.appendChild(this.botao('＋ Novo treino', '', () => this.modalNovoTreino()));
    topo.appendChild(this.botao('＋ Novo exercício', '', () => this.modalNovoExercicio()));
    topo.appendChild(this.botao('＋ Nova avaliação', '', () => this.modalAvaliacao()));
    this.conteudo.appendChild(topo);

    /* Resumo do Buff Up (dieta de hoje) — ponte do plugin Dieta */
    if (d.settings.buffAtivo !== false) {
      const resumoBuff = (d.settings.buffResumo && d.settings.buffResumo.data === hoje) ? d.settings.buffResumo : null;
      const metasBuff = (resumoBuff && resumoBuff.metas) || {};
      const kcalBuff = Number(resumoBuff && resumoBuff.calorias) || 0;
      const metaKcalBuff = Number(metasBuff.calorias) || 0;
      let statusBuff = 'sem registro hoje';
      if (resumoBuff && resumoBuff.entradas > 0) {
        const metaProtBuff = Number(metasBuff.proteina) || 0;
        const protBuff = Number(resumoBuff.proteina) || 0;
        const protOk = !metaProtBuff || protBuff >= metaProtBuff * 0.9;
        statusBuff = !metaKcalBuff ? 'registrado hoje'
          : kcalBuff < metaKcalBuff * 0.9 ? '⏳ abaixo da meta de calorias'
          : kcalBuff > metaKcalBuff * 1.1 ? '⚠️ acima da meta de calorias'
          : protOk ? '✅ calorias e proteína na meta' : '✅ calorias na meta • ⚠️ proteína abaixo';
      }
      const cardBuff = this.cartao('🥩 BUFF UP — Dieta de hoje', statusBuff + ' · sincroniza sozinho com o plugin Buff Up');
      const linhaBuff = el('div', 'rh-valores');
      linhaBuff.appendChild(el('span', 'rh-grande', kcalBuff + ' kcal'));
      linhaBuff.appendChild(el('span', 'rh-card-sub',
        (metaKcalBuff ? ' / ' + metaKcalBuff + ' kcal' : '') + ' · ' + ((resumoBuff && resumoBuff.entradas) || 0) + ' refeição(ões)'));
      cardBuff.appendChild(linhaBuff);
      for (const [rotulo, chave] of [['Proteína', 'proteina'], ['Carboidrato', 'carboidrato'], ['Gordura', 'gordura']]) {
        const valor = Number(resumoBuff && resumoBuff[chave]) || 0;
        const metaMacro = Number(metasBuff[chave]) || 0;
        const pctMacro = metaMacro > 0 ? Math.max(0, Math.min(100, Math.round(valor / metaMacro * 100))) : 0;
        cardBuff.appendChild(el('div', 'rh-card-sub', rotulo + ': ' + valor + 'g' + (metaMacro ? ' / ' + metaMacro + 'g' : '')));
        cardBuff.appendChild(this.barra(pctMacro));
      }
      cardBuff.appendChild(this.botao('🥩 Abrir Buff Up', 'primario', async () => {
        const leaf = this.app.workspace.getLeaf(true);
        await leaf.setViewState({ type: 'dieta-odeus-view', active: true });
        this.app.workspace.revealLeaf(leaf);
      }));
      this.conteudo.appendChild(cardBuff);
    }

    /* Diário de Tarefas */
    const diario = this.cartao('D I Á R I O   D E   T A R E F A S',
      (d.diarioTreinos || []).length + ' registros do Notion + treinos feitos no plugin');
    const filtros = el('div', 'rh-calendario-acoes');
    const opcoesFiltro = [['todos', 'Todos']].concat(treinosOrdenados(d.treinos).map(t => [t.id, t.nome]));
    for (const [id, rotulo] of opcoesFiltro) {
      filtros.appendChild(this.botao(rotulo, this.filtroDiario === id ? 'primario' : '', () => {
        this.filtroDiario = id;
        this.refresh();
      }));
    }
    diario.appendChild(filtros);
    const registros = (d.diarioTreinos || [])
      .concat((d.registroTreinos || []).map(r => ({ ...r, nome: '@' + r.data, tarefa: 'Fazer calistenia' })))
      .filter(r => this.filtroDiario === 'todos' || r.treino === this.filtroDiario)
      .sort((a, b) => String(b.data).localeCompare(String(a.data)));
    // Crônica do Jogador: linha do tempo vertical (protótipo B escolhido)
    const listaDiario = el('div', 'rh-diario-cronica');
    if (!registros.length) {
      listaDiario.appendChild(el('div', 'rh-card-sub', 'Nenhum registro neste filtro.'));
    }
    for (const r of registros) {
      const item = el('div', 'rh-cronica-item rh-linha-clicavel');
      item.title = 'Clique para abrir o registro de ' + r.data;
      const fichaDiario = (d.treinos || []).find(t => t.id === r.treino);
      item.appendChild(el('div', 'rh-cronica-data',
        formatar(r.data, { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' — ' +
        (fichaDiario ? fichaDiario.nome : 'Treino ' + (r.treino || '—'))));
      const meta = el('div', 'rh-cronica-meta');
      if (Number(r.duracao) > 0) meta.appendChild(el('span', '', '⏱ ' + r.duracao + ' min'));
      const dif = String(r.dificuldade || '').trim();
      if (dif) {
        const difNorm = dif.toLowerCase();
        const classeDif = difNorm.includes('fácil') || difNorm.includes('facil') ? ' facil'
          : (difNorm.includes('difícil') || difNorm.includes('dificil')) ? ' dificil' : ' medio';
        meta.appendChild(el('span', 'rh-chip-dificuldade' + classeDif, dif));
      }
      meta.appendChild(el('span', '', 'clique para abrir o registro'));
      item.appendChild(meta);
      item.addEventListener('click', () => new RegistroModal(this.app, r, this).open());
      listaDiario.appendChild(item);
    }
    diario.appendChild(listaDiario);
    const soma = registros.reduce((s, r) => s + (Number(r.duracao) || 0), 0);
    const rodapeDiario = el('div', 'rh-diario-rodape');
    rodapeDiario.appendChild(el('span', '', 'CONTAGEM '));
    const contagemEl = el('b', '', String(registros.length));
    rodapeDiario.appendChild(contagemEl);
    rodapeDiario.appendChild(el('span', '', 'SOMA '));
    rodapeDiario.appendChild(el('b', '', soma + ' min'));
    diario.appendChild(rodapeDiario);
    this.conteudo.appendChild(diario);

    /* Grupos musculares */
    const grupos = this.cartao('G R U P O S   M U S C U L A R E S',
      (d.gruposMusculares || []).length + ' grupos · Superior e Inferior');
    for (const regiao of ['Superior', 'Inferior']) {
      grupos.appendChild(el('div', 'rh-subtitulo', regiao));
      const linha = el('div', 'rh-chips');
      for (const g of (d.gruposMusculares || []).filter(x => x.regiao === regiao)) {
        const botao = el('button', 'rh-grupo-card');
        if (g.imagem) {
          const img = el('img', 'rh-grupo-img');
          img.src = this.plugin.recursoMidia(g.imagem, 'foto');
          botao.appendChild(img);
        }
        botao.appendChild(el('span', '', g.nome));
        botao.title = 'Ver exercícios de ' + g.nome;
        botao.addEventListener('click', () => new GrupoModal(this.app, g, this).open());
        linha.appendChild(botao);
      }
      grupos.appendChild(linha);
    }
    this.conteudo.appendChild(grupos);

    /* Fichas de treino por categoria (seções dinâmicas) e nome em ordem alfabética */
    const cardTreinos = this.cartao('T R E I N O S', 'Fichas por categoria — Push, Pull, Legs ou a sua (ex.: Full Body)');
    for (const categoria of categoriasTreino(d.treinos || [])) {
      const listaCategoria = treinosOrdenados((d.treinos || []).filter(t => categoriaTreino(t) === categoria));
      if (!listaCategoria.length) continue;
      cardTreinos.appendChild(el('div', 'rh-subtitulo', rotuloCategoriaTreino(categoria) + ' (' + listaCategoria.length + ')'));
      const grade = el('div', 'rh-grade');
      for (const t of listaCategoria) {
      const rank = rankFicha(Number(t.qtdTreinos) || 0);
      const c = this.cartao(t.nome, (t.grupos || []).join(' · '));
      const seloPortao = el('span', 'sl-gate rank-ficha ' + rank.classe, '🏅 PORTÃO ' + rank.letra);
      seloPortao.title = 'Classificação desta ficha pelo total de treinos registrados: S = 50+, A = 20–49, B = 10–19, C = 3–9, D = 1–2, E = 0. Não é a letra do nome do treino.';
      c.insertBefore(seloPortao, c.firstChild);
      const dias = t.ultimoTreino ? diasEntre(t.ultimoTreino, chaveHoje()) : null;
      c.appendChild(el('div', 'rh-card-sub', 'Último Treino: ' +
        (t.ultimoTreino ? formatar(t.ultimoTreino, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—') +
        (dias !== null ? ' (' + dias + ' dias)' : '')));
      c.appendChild(el('div', 'rh-card-sub', 'Qtd. Treinos: ' + (t.qtdTreinos || 0)));
      c.appendChild(el('div', 'rh-subtitulo', 'Exercícios (' + (t.exercicios || []).length + ')'));
      for (const ex of (t.exercicios || [])) {
        const linha = el('button', 'rh-exercicio-linha', ex.nome + ' — ' + ex.series + '×' + ex.repeticoes);
        linha.title = 'Clique para ver detalhes, observação e mídia';
        linha.addEventListener('click', () => {
          const livro = (d.bibliotecaExercicios || []).find(x => x.nome === ex.nome) || ex;
          new ExercicioModal(this.app, livro, this).open();
        });
        c.appendChild(linha);
      }
      const rodape = el('div', 'rh-rodape');
      rodape.appendChild(this.botao('＋ Exercício', '', () => this.modalExercicio(t)));
      rodape.appendChild(this.botao('Registrar este', 'primario', () => this.modalTreino(t.id)));
      rodape.appendChild(this.botao('✎ Editar', '', () => this.modalEditarTreino(t)));
      const btnExcluirTreino = this.botao('× Excluir', 'icon perigo', () => this.excluirTreino(t));
      btnExcluirTreino.title = 'Excluir esta ficha de treino';
      rodape.appendChild(btnExcluirTreino);
      c.appendChild(rodape);
      grade.appendChild(c);
      }
      cardTreinos.appendChild(grade);
    }
    this.conteudo.appendChild(cardTreinos);

    /* Biblioteca de exercícios */
    const biblioteca = this.cartao('E X E R C Í C I O S',
      (d.bibliotecaExercicios || []).length + ' exercícios · clique para ver detalhes e anexos');
    biblioteca.appendChild(this.botao('＋ Novo exercício', 'primario', () => this.modalNovoExercicio()));
    // Crônica do Jogador para a biblioteca: sem tabela espremida; observação
    // truncada em 2 linhas (texto completo no detalhe ao clicar).
    const listaEx = el('div', 'rh-diario-cronica');
    if (!(d.bibliotecaExercicios || []).length) {
      listaEx.appendChild(el('div', 'rh-card-sub', 'Nenhum exercício cadastrado ainda.'));
    }
    for (const ex of (d.bibliotecaExercicios || [])) {
      const item = el('div', 'rh-cronica-item rh-exercicio-item');
      item.title = 'Clique para ver detalhes e anexos de ' + ex.nome;
      const cabEx2 = el('div', 'rh-exercicio-cab');
      cabEx2.appendChild(el('div', 'rh-cronica-data', ex.nome));
      const excluir = this.botao('×', 'icon perigo', e => {
        e.stopPropagation();
        this.excluirExercicio(ex);
      });
      excluir.title = 'Excluir exercício da biblioteca e das fichas';
      cabEx2.appendChild(excluir);
      item.appendChild(cabEx2);
      const treino = (d.treinos || []).find(t => t.id === ex.treinoId ||
        (t.exercicios || []).some(x => x.nome === ex.nome));
      const metaEx = el('div', 'rh-cronica-meta');
      for (const grupo of ex.grupos || []) metaEx.appendChild(el('span', 'rh-chip-grupo', grupo));
      if (treino) metaEx.appendChild(el('span', 'rh-chip-exercicio', treino.nome));
      if (ex.series !== undefined && ex.series !== null && ex.series !== '' ||
          ex.repeticoes !== undefined && ex.repeticoes !== null && ex.repeticoes !== '') {
        metaEx.appendChild(el('span', 'rh-chip-exercicio', String(ex.series ?? '—') + '×' + String(ex.repeticoes ?? '—')));
      }
      if (ex.peso) metaEx.appendChild(el('span', 'rh-chip-exercicio', '🏋️ ' + ex.peso));
      const midiaTxt = (ex.fotoArquivo ? '📷 ' : '') + (ex.videoArquivo ? '🎬 ' : '') + (ex.videoUrl ? '🔗' : '');
      if (midiaTxt) metaEx.appendChild(el('span', '', midiaTxt.trim()));
      item.appendChild(metaEx);
      if (ex.observacao) {
        const obs = el('div', 'rh-exercicio-obs', ex.observacao);
        obs.title = ex.observacao;
        item.appendChild(obs);
      }
      item.addEventListener('click', () => new ExercicioModal(this.app, ex, this).open());
      listaEx.appendChild(item);
    }
    biblioteca.appendChild(listaEx);
    this.conteudo.appendChild(biblioteca);

    /* Avaliação corporal */
    const av = this.cartao('A V A L I A Ç Ã O   C O R P O R A L',
      'Galeria por ano — mais recente primeiro · clique num cartão para ver detalhes e anexar foto');
    av.appendChild(this.botao('＋ Nova avaliação', '', () => this.modalAvaliacao()));
    // Filtro por ano (o ano corrente-first é o padrão)
    const todasAv = [...(d.avaliacoes || [])].sort((x, y) => String(y.data).localeCompare(String(x.data)));
    const anos = [...new Set(todasAv.map(a => String(a.data || '').slice(0, 4)).filter(Boolean))].sort().reverse();
    if (!anos.includes(this.anoAvaliacoes)) this.anoAvaliacoes = anos[0] || chaveHoje().slice(0, 4);
    const barraAnos = el('div', 'rh-calendario-acoes');
    for (const ano of [...anos, 'Todos']) {
      const ativo = this.anoAvaliacoes === ano;
      const n = ano === 'Todos' ? todasAv.length : todasAv.filter(a => String(a.data || '').startsWith(ano)).length;
      const b = this.botao(ano + ' (' + n + ')', ativo ? 'primario' : '', e => {
        e.stopPropagation();
        this.anoAvaliacoes = ano;
        this.refresh();
      });
      b.title = ano === 'Todos' ? 'Ver todas as avaliações' : 'Ver avaliações de ' + ano;
      barraAnos.appendChild(b);
    }
    av.appendChild(barraAnos);
    const visiveis = this.anoAvaliacoes === 'Todos' ? todasAv
      : todasAv.filter(a => String(a.data || '').startsWith(this.anoAvaliacoes));
    const galeria = el('div', 'rh-galeria');
    if (!visiveis.length) galeria.appendChild(el('div', 'rh-card-sub', 'Nenhuma avaliação neste ano.'));
    for (const a of visiveis) {
      const cartao = el('button', 'rh-galeria-card');
      if (a.fotoPrincipal) {
        const imagem = el('img', 'rh-galeria-img');
        imagem.src = this.plugin.recursoMidia(a.fotoPrincipal, 'foto');
        cartao.appendChild(imagem);
      } else {
        const vazio = el('div', 'rh-galeria-vazio', '📷');
        vazio.title = 'Sem foto — clique para anexar';
        cartao.appendChild(vazio);
      }
      const legenda = el('div', 'rh-galeria-legenda');
      legenda.appendChild(el('div', 'rh-galeria-titulo', a.nome || 'Avaliação Nº X'));
      const numero = valor => Number(valor) ? Number(valor).toLocaleString('pt-BR') : '—';
      const informacoes = [
        ['Data', formatar(a.data, { day: '2-digit', month: 'short', year: 'numeric' })],
        ['Peso', numero(a.peso) + (Number(a.peso) ? ' kg' : '')],
        ['PGC', numero(a.pgc) + (Number(a.pgc) ? '%' : '')],
        ['Gordura', numero(a.gordura) + (Number(a.gordura) ? ' kg' : '')],
        ['IMC', numero(a.imc)],
        ['Status', a.status || '—']
      ];
      for (const [rotulo, valor] of informacoes) {
        const linha = el('div', 'rh-galeria-linha');
        linha.appendChild(el('span', 'rh-galeria-rotulo', rotulo + ':'));
        linha.appendChild(el('span', 'rh-galeria-valor', valor));
        legenda.appendChild(linha);
      }
      cartao.appendChild(legenda);
      cartao.title = 'Abrir avaliação de ' + a.data;
      cartao.addEventListener('click', () => new AvaliacaoModal(this.app, a, this).open());
      galeria.appendChild(cartao);
    }
    av.appendChild(galeria);
    this.conteudo.appendChild(av);
  }

  modalEditarRegistro(r) {
    const d = this.dados();
    const campos = [
      { key: 'data', label: 'Data', type: 'date', value: r.data },
      { key: 'nome', label: 'Nome', value: r.nome || '' },
      { key: 'treino', label: 'Treino', type: 'select', value: r.treino || 'A',
        options: treinosOrdenados(d.treinos).map(t => ({ value: t.id, label: t.nome })) },
      { key: 'duracao', label: 'Duração (Minutos)', type: 'number', value: r.duracao ?? '' },
      { key: 'dificuldade', label: 'Dificuldade', type: 'select', value: r.dificuldade || '', options: [
        { value: '', label: '—' }, { value: 'Fácil', label: 'Fácil' },
        { value: 'Moderado', label: 'Moderado' }, { value: 'Difícil', label: 'Difícil' }
      ] },
      { key: 'tarefa', label: '(PES) Tarefas', value: r.tarefa || 'Fazer calistenia' },
      { key: 'observacao', label: 'Observação', type: 'textarea', value: r.observacao || '' }
    ];
    new FormModal(this.app, 'Editar registro — ' + r.data, campos, async v => {
      Object.assign(r, {
        data: v.data, nome: v.nome, treino: v.treino, duracao: v.duracao,
        dificuldade: v.dificuldade, tarefa: v.tarefa, observacao: v.observacao
      });
      await this.salvar();
    }).open();
  }
  excluirExercicio(ex) {
    new ConfirmModal(this.app, 'Excluir o exercício "' + (ex.nome || '—') + '" da biblioteca e das fichas de treino?', () => {
      const d = this.dados();
      d.bibliotecaExercicios = (d.bibliotecaExercicios || []).filter(x => x !== ex && x.id !== ex.id && x.nome !== ex.nome);
      for (const t of (d.treinos || [])) {
        t.exercicios = (t.exercicios || []).filter(x => x.nome !== ex.nome);
      }
      this.salvar();
      this.refresh();
    }, 'Excluir exercício').open();
  }
  modalNovoExercicio() {
    this.modalEditarExercicio(null);
  }
  modalEditarExercicio(ex) {
    const d = this.dados();
    const nomeAntigo = ex ? ex.nome : '';
    new ExercicioFormModal(this.app, ex, this, async rascunho => {
      if (!ex) {
        d.bibliotecaExercicios.push(rascunho);
      } else {
        for (const t of (d.treinos || [])) {
          if (t.id !== rascunho.treinoId && (t.exercicios || []).some(x => x.nome === nomeAntigo)) {
            t.exercicios = t.exercicios.filter(x => x.nome !== nomeAntigo);
          }
        }
      }
      if (rascunho.treinoId) {
        const treino = (d.treinos || []).find(t => t.id === rascunho.treinoId);
        if (treino) {
          treino.exercicios = treino.exercicios || [];
          if (!treino.exercicios.some(x => x.nome === rascunho.nome)) {
            treino.exercicios.push({
              nome: rascunho.nome, series: rascunho.series, repeticoes: rascunho.repeticoes,
              peso: rascunho.peso, observacao: rascunho.observacao, videoUrl: rascunho.videoUrl,
              videoArquivo: rascunho.videoArquivo, fotoArquivo: rascunho.fotoArquivo
            });
          }
        }
      }
      await this.salvar();
    }).open();
  }

    /* -------------------- ABA: HISTÓRICO -------------------- */
  renderHistorico() {
    // Tela do balanço de um ano (substitui o histórico mensal; volta pelo botão)
    if (this.anoBalanco) return this.renderBalancoAno(this.anoBalanco);
    const d = this.dados();
    const mes = this.mesHistorico;
    const [ano, m] = mes.split('-').map(Number);
    const totalDias = new Date(ano, m, 0).getDate();
    const offset = (new Date(ano, m - 1, 1).getDay() + 6) % 7;
    const ativos = d.habitos.filter(h => h.ativo !== false);
    const chaveDoDia = dia => mes + '-' + String(dia).padStart(2, '0');

    // ---- Balanço anual: a vistoria do ano ----
    const anos = this.anosComDados();
    if (anos.length) {
      const cardBalanco = this.cartao('🧾 Balanço anual',
        'A vistoria do ano: abra um ano para ver desempenho, metas e gráficos');
      const gradeAnos = el('div', 'rh-grade');
      // Só os 3 anos mais recentes; o resto fica oculto até clicar nas reticências
      const mostrarTodos = this.balancoMostrarTodos === true;
      const anosVisiveis = mostrarTodos ? anos : anos.slice(0, 3);
      for (const anoB of anosVisiveis) {
        const r = this.resumoAno(anoB);
        // Ano fechado e ainda não aberto: fica com 🔔 até o balanço ser visto
        const novoAno = anoB < chaveHoje().slice(0, 4) && anoB > String(d.settings.balancoVisto || '');
        const c = el('div', 'rh-card rh-card-clicavel rh-ano-balanco' + (novoAno ? ' rh-balanco-novo' : ''));
        c.appendChild(el('div', 'rh-card-titulo', '📅 Ano de ' + anoB + (novoAno ? ' 🔔' : '')));
        c.appendChild(el('div', 'rh-card-sub',
          r.xp + ' XP · ' + r.diasAtivos + ' dia(s) ativo(s) · 🏆 ' + r.cumpridas +
          ' · 💀 ' + r.fracassadas + ' · 🏋 ' + r.treinos));
        c.addEventListener('click', async () => {
          this.anoBalanco = anoB;
          if (novoAno) {
            d.settings.balancoVisto = anoB;
            await this.plugin.salvar();
          }
          this.refresh();
        });
        gradeAnos.appendChild(c);
      }
      cardBalanco.appendChild(gradeAnos);
      if (anos.length > 3) {
        cardBalanco.appendChild(this.botao(
          mostrarTodos ? '▴ Mostrar menos' : '… ver todos os ' + anos.length + ' anos', '',
          () => { this.balancoMostrarTodos = !mostrarTodos; this.refresh(); }));
      }
      this.conteudo.appendChild(cardBalanco);
    }

    // ---- Calendário do mês, com navegação própria ----
    const card = this.cartao('Histórico mensal', 'Clique num dia para abrir o dia');
    const nav = el('div', 'rh-calendario-nav');
    const ant = el('button', 'rh-nav-btn', '‹');
    ant.title = 'Mês anterior';
    ant.addEventListener('click', () => { this.mesHistorico = deslocarMes(mes, -1); this.refresh(); });
    const tit = el('span', 'rh-calendario-titulo', formatar(mes + '-01', { month: 'long', year: 'numeric' }));
    const prox = el('button', 'rh-nav-btn', '›');
    prox.title = 'Próximo mês';
    prox.addEventListener('click', () => { this.mesHistorico = deslocarMes(mes, 1); this.refresh(); });
    nav.append(ant, tit, prox);
    card.appendChild(nav);

    const grade = el('div', 'rh-calendario');
    for (let i = 0; i < offset; i++) grade.appendChild(el('div', 'rh-dia vazio'));
    let somaPct = 0, diasComPct = 0, diasRegistrados = 0;
    for (let dia = 1; dia <= totalDias; dia++) {
      const chave = chaveDoDia(dia);
      const prog = ativos.filter(h => ehDiaDe(h, chave));
      const feitos = prog.filter(h => Number(valorDia(d, chave, h.id)) > 0).length;
      const pct = prog.length ? Math.round(feitos / prog.length * 100) : 0;
      if (prog.length) { somaPct += feitos / prog.length * 100; diasComPct++; }
      if (feitos) diasRegistrados++;
      const nivel = pct === 0 ? 0 : pct < 34 ? 1 : pct < 67 ? 2 : pct < 100 ? 3 : 4;
      const cel = el('div', 'rh-dia n' + nivel, String(dia));
      cel.title = chave + ' — ' + feitos + '/' + prog.length + ' hábitos (' + pct + '%)';
      if (chave === chaveHoje()) cel.classList.add('hoje');
      cel.addEventListener('click', () => { this.dataSelecionada = chave; this.aba = 'hoje'; this.refresh(); });
      grade.appendChild(cel);
    }
    card.appendChild(grade);
    card.appendChild(el('div', 'rh-legenda', 'Menos ▢ ▢ ▢ ▢ Mais'));
    this.conteudo.appendChild(card);

    // ---- Estatísticas do mês em foco ----
    const conclusao = diasComPct ? Math.round(somaPct / diasComPct) : 0;
    const rankMes = rankDeMes(conclusao);
    let melhorSeq = 0;
    for (const h of ativos) melhorSeq = Math.max(melhorSeq, sequencia(d, h, chaveHoje()).atual);
    const metasMes = (d.metas || []).filter(x => x.mes === mes);
    const batidas = metasMes.filter(x => Number(feitoMetaNoMes(d, x, mes)) >= (Number(x.qtdMeta) || 0)).length;
    const treinosMes = (d.registroTreinos || []).filter(r => String(r.data || '').slice(0, 7) === mes).length;
    const xp = xpTotal(d);

    const stats = this.cartao('Estatísticas', formatar(mes + '-01', { month: 'long', year: 'numeric' }));
    const gradeStats = el('div', 'rh-grade');
    const itens = [
      ['Rank do mês', rankMes.letra,
        'Rank do mês pela conclusão média dos hábitos: S ≥95%, A ≥85%, B ≥70%, C ≥55%, D ≥40%, E <40%. Este mês: ' + rankMes.nome + '.'],
      ['Conclusão do mês', conclusao + '%',
        'Média diária de hábitos cumpridos, contando só os dias com hábitos programados.'],
      ['Melhor sequência', melhorSeq + ' 🔥',
        'Maior sequência atual entre os hábitos ativos.'],
      ['Metas batidas', batidas + '/' + metasMes.length,
        'Metas deste mês cujo Qtd. Feito já alcançou a Qtd. Meta.'],
      ['Treinos no mês', String(treinosMes),
        'Registros do diário de treinos com data neste mês.'],
      ['Dias registrados', diasRegistrados + '/' + totalDias,
        'Dias do mês em que ao menos um hábito foi marcado.'],
      ['XP acumulado', String(xp),
        'Soma do XP de todas as tarefas de hábito.']
    ];
    for (const [rotulo, valor, ajuda] of itens) {
      const c = this.cartao(rotulo);
      c.title = ajuda;
      if (rotulo === 'Rank do mês') {
        c.appendChild(el('span', 'sl-rank-badge grande ' + rankMes.classe, rankMes.letra));
      } else {
        c.appendChild(el('div', 'rh-grande', String(valor)));
      }
      gradeStats.appendChild(c);
    }
    stats.appendChild(gradeStats);
    this.conteudo.appendChild(stats);

    // ---- Curva dos Pilares ao longo dos meses ----
    const curva = this.cartao('Curva dos Pilares',
      'Últimos 12 meses · os três pilares na mesma linha do tempo');
    const mesesCurva = ultimosMeses(12);
    const seriesPilares = d.pilares.map(pil => ({
      nome: pil.nome,
      pontos: mesesCurva.map(m => ({
        rotulo: NOMES_MESES[Number(m.slice(5)) - 1] + '/' + m.slice(2, 4),
        valor: calcPilarNoMes(d, pil, m).pct
      }))
    }));
    if (seriesPilares.length) renderizarCurvaPilares(curva, seriesPilares);
    else curva.appendChild(el('div', 'rh-card-sub', 'Sem pilares cadastrados ainda.'));
    this.conteudo.appendChild(curva);

    // ---- Tabela por hábito, com janela navegável ----
    const n = Math.max(7, Math.min(60, Number(d.settings.diasHistorico) || 14));
    const fim = this.histFim || chaveHoje();
    const hist = this.cartao('Histórico por hábito',
      formatar(deslocar(fim, -(n - 1)), { day: '2-digit', month: 'short' }) +
      ' → ' + formatar(fim, { day: '2-digit', month: 'short', year: 'numeric' }));
    const navT = el('div', 'rh-calendario-nav');
    const antT = el('button', 'rh-nav-btn', '‹');
    antT.title = 'Janela anterior';
    antT.addEventListener('click', () => { this.histFim = deslocar(fim, -n); this.refresh(); });
    const hojeT = el('button', 'rh-nav-btn', 'hoje');
    hojeT.title = 'Voltar para os últimos ' + n + ' dias';
    hojeT.addEventListener('click', () => { this.histFim = chaveHoje(); this.refresh(); });
    const proxT = el('button', 'rh-nav-btn', '›');
    proxT.title = 'Próxima janela';
    proxT.addEventListener('click', () => { this.histFim = deslocar(fim, n); this.refresh(); });
    navT.append(antT, hojeT, proxT);
    hist.appendChild(navT);

    const tabela = el('div', 'rh-tabela rh-scroll');
    const cab = el('div', 'rh-linha-tabela rh-cabecalho-tabela');
    cab.appendChild(el('span', 'rh-col-nome', 'Hábito'));
    for (let i = n - 1; i >= 0; i--) cab.appendChild(el('span', 'rh-col-dia', deslocar(fim, -i).slice(8)));
    tabela.appendChild(cab);
    for (const h of d.habitos) {
      const linha = el('div', 'rh-linha-tabela');
      linha.appendChild(el('span', 'rh-col-nome', h.nome));
      for (let i = n - 1; i >= 0; i--) {
        const dia = deslocar(fim, -i);
        const v = valorDia(d, dia, h.id);
        const programado = ehDiaDe(h, dia);
        const cel = el('span', 'rh-col-dia' + (v ? ' mark' : programado ? '' : ' desligado'),
          v && h.tipo === 'contador' ? String(v) : (v ? '✓' : (programado ? '·' : '')));
        cel.title = dia + (programado ? '' : ' — dia sem este hábito');
        linha.appendChild(cel);
      }
      tabela.appendChild(linha);
    }
    hist.appendChild(tabela);
    this.conteudo.appendChild(hist);
  }

  /* -------------------- BALANÇO ANUAL (a vistoria do ano) -------------------- */
  anosComDados() {
    const d = this.dados();
    const anos = new Set();
    for (const chave of Object.keys(d.registroDiario || {})) anos.add(chave.slice(0, 4));
    for (const m of d.metas || []) anos.add(anoDaMeta(m));
    for (const r of d.registroTreinos || []) if (r.data) anos.add(String(r.data).slice(0, 4));
    for (const t of d.tarefasCalendario || []) if (t.data) anos.add(String(t.data).slice(0, 4));
    return [...anos].filter(a => /^\d{4}$/.test(a)).sort().reverse();
  }
  resumoAno(ano) {
    const d = this.dados();
    const ativosHabs = (d.habitos || []).filter(h => h.ativo !== false);
    const dias = Object.keys(d.registroDiario || {}).filter(c => c.slice(0, 4) === ano).sort();
    const diasAtivos = dias.filter(c => Object.values(d.registroDiario[c] || {}).some(v => Number(v) > 0));
    const xpDias = diasAtivos.reduce((s, c) => s + xpDoDia(d, c), 0);
    const xpCal = (d.tarefasCalendario || [])
      .filter(t => t.concluida && String(t.data || '').slice(0, 4) === ano).length *
      (Number(d.settings.xpTarefaCalendario) || 0);
    const xpPrazo = (d.metas || []).reduce((s, m) => s +
      ((m.recompensaPrazo && String(m.recompensaPrazo.em || '').slice(0, 4) === ano) ? Number(m.recompensaPrazo.xp) || 0 : 0) +
      ((m.penalidadePrazo && String(m.penalidadePrazo.em || '').slice(0, 4) === ano) ? Number(m.penalidadePrazo.xp) || 0 : 0), 0);
    const metasAno = (d.metas || []).filter(m => anoDaMeta(m) === ano);
    const cumpridas = metasAno.filter(m => m.concluida && m.resultado === 'sucesso').length;
    const fracassadas = metasAno.filter(m => m.concluida && m.resultado !== 'sucesso').length;
    const treinos = (d.registroTreinos || []).filter(r => String(r.data || '').slice(0, 4) === ano).length;
    let soma = 0, n = 0;
    for (const chave of diasAtivos) {
      const prog = ativosHabs.filter(h => ehDiaDe(h, chave));
      if (!prog.length) continue;
      soma += prog.filter(h => Number(valorDia(d, chave, h.id)) > 0).length / prog.length;
      n++;
    }
    const conclusao = n ? Math.round(soma / n * 100) : 0;
    const xpMeses = Array.from({ length: 12 }, (_, i) => {
      const pre = ano + '-' + String(i + 1).padStart(2, '0');
      return diasAtivos.filter(c => c.slice(0, 7) === pre).reduce((s, c) => s + xpDoDia(d, c), 0);
    });
    const diasMeses = Array.from({ length: 12 }, (_, i) => {
      const pre = ano + '-' + String(i + 1).padStart(2, '0');
      return diasAtivos.filter(c => c.slice(0, 7) === pre).length;
    });
    const melhorMes = Math.max(...xpMeses) > 0 ? NOMES_MESES[xpMeses.indexOf(Math.max(...xpMeses))] : '—';
    return {
      xp: xpDias + xpCal + xpPrazo, xpDias, xpCal, xpPrazo,
      diasAtivos: diasAtivos.length, conclusao, cumpridas, fracassadas,
      treinos, metasAno, xpMeses, diasMeses, melhorMes
    };
  }
  barrasDoAno(container, valores, sufixo) {
    const max = Math.max(1, ...valores);
    const grade = el('div', 'rh-balanco-barras');
    NOMES_MESES.forEach((nome, i) => {
      const linha = el('div', 'rh-balanco-linha');
      linha.appendChild(el('span', 'rh-balanco-mes', nome));
      const trilho = el('div', 'rh-balanco-trilho');
      const fill = el('div', 'rh-balanco-fill');
      fill.style.width = Math.round(valores[i] / max * 100) + '%';
      trilho.appendChild(fill);
      linha.appendChild(trilho);
      linha.appendChild(el('span', 'rh-balanco-valor', String(valores[i]) + (sufixo || '')));
      grade.appendChild(linha);
    });
    container.appendChild(grade);
  }
  renderBalancoAno(ano) {
    const r = this.resumoAno(ano);
    const rank = rankDeMes(r.conclusao);
    const card = this.cartao('🧾 Balanço de ' + ano, 'A vistoria do ano: tudo que ficou registrado em ' + ano);
    card.appendChild(this.botao('← Voltar para o histórico', '', () => {
      this.anoBalanco = null;
      this.refresh();
    }));
    const grade = el('div', 'rh-grade');
    const bloco = (rotulo, valor, ajuda, badge) => {
      const c = this.cartao(rotulo);
      c.title = ajuda;
      if (badge) c.appendChild(el('span', 'sl-rank-badge grande ' + rank.classe, rank.letra));
      else c.appendChild(el('div', 'rh-grande', String(valor)));
      grade.appendChild(c);
    };
    bloco('Rank do ano', '', 'Rank pela conclusão média dos hábitos em ' + ano + ': ' + rank.nome + '.', true);
    bloco('Conclusão média', r.conclusao + '%', 'Média diária de hábitos cumpridos nos dias ativos do ano.');
    bloco('XP do ano', r.xp, 'Hábitos (' + r.xpDias + ') + tarefas do calendário (' + r.xpCal + ') + prazo (' + r.xpPrazo + ').');
    bloco('Dias ativos', r.diasAtivos, 'Dias do ano com pelo menos um hábito marcado.');
    bloco('Metas do ano', '🏆 ' + r.cumpridas + ' · 💀 ' + r.fracassadas, 'Metas começadas em ' + ano + ' (pela data de início) e já concluídas.');
    bloco('Treinos', r.treinos, 'Registros do diário de treinos no ano.');
    bloco('Melhor mês', r.melhorMes, 'Mês com mais XP.');
    card.appendChild(grade);

    card.appendChild(el('div', 'rh-secao-titulo', '⚡ XP por mês'));
    this.barrasDoAno(card, r.xpMeses);
    card.appendChild(el('div', 'rh-secao-titulo', '📅 Dias ativos por mês'));
    this.barrasDoAno(card, r.diasMeses);

    card.appendChild(el('div', 'rh-secao-titulo', '🎯 Metas de ' + ano));
    if (!r.metasAno.length) card.appendChild(el('div', 'rh-card-sub', 'Nenhuma meta começada em ' + ano + '.'));
    for (const m of r.metasAno) {
      const linha = el('div', 'rh-pop-linha' + (m.concluida && m.resultado === 'sucesso' ? ' feito' : ''));
      linha.appendChild(el('span', '',
        (m.concluida ? (m.resultado === 'sucesso' ? '🏆' : '💀') : '⏳') + ' ' + m.nome +
        (m.concluida ? '' : ' (em andamento)')));
      card.appendChild(linha);
    }
    this.conteudo.appendChild(card);
  }

  /* -------------------- ABA: AJUSTES -------------------- */
  renderAjustes() {
    const d = this.dados();
    const secao = (titulo, desc) => {
      const bloco = el('div', 'rh-ajuste-secao');
      bloco.appendChild(el('div', 'rh-ajuste-secao-titulo', titulo));
      if (desc) bloco.appendChild(el('div', 'rh-ajuste-secao-desc', desc));
      return bloco;
    };

    // ---- Cálculo ----
    const calc = this.cartao('Cálculo', 'Como o plugin conta e classifica');
    calc.appendChild(secao('Limiares dos pilares',
      'Status: equilíbrio ≥ X%, atenção ≥ Y%, abaixo disso = desequilíbrio.'));
    const f = el('div', 'rh-form');
    for (const [chave, rotulo] of [['equilibrioMin', 'Equilíbrio a partir de (%)'], ['atencaoMin', 'Atenção a partir de (%)']]) {
      const rot = el('label', 'rh-label', rotulo);
      const input = el('input', 'rh-input');
      input.type = 'number';
      input.value = d.settings[chave];
      input.addEventListener('change', async () => {
        d.settings[chave] = Number(input.value);
        await this.salvar();
      });
      const linha = el('div', 'rh-form-linha');
      linha.append(rot, input);
      f.appendChild(linha);
    }
    const linhaBase = el('div', 'rh-form-linha');
    linhaBase.appendChild(el('label', 'rh-label', 'Status do pilar calculado por'));
    const selBase = el('select', 'rh-input');
    for (const op of [['metas', 'Progresso das metas (mês atual)'], ['hoje', 'Hábitos de hoje']]) {
      const opcao = el('option', '', op[1]);
      opcao.value = op[0];
      selBase.appendChild(opcao);
    }
    selBase.value = d.settings.pilarStatusBase || 'metas';
    selBase.addEventListener('change', async () => {
      d.settings.pilarStatusBase = selBase.value;
      await this.salvar();
    });
    linhaBase.appendChild(selBase);
    f.appendChild(linhaBase);
    const linhaXpTarefa = el('div', 'rh-form-linha');
    linhaXpTarefa.appendChild(el('label', 'rh-label', 'XP por tarefa do calendário'));
    const inpXpTarefa = el('input', 'rh-input');
    inpXpTarefa.type = 'number';
    inpXpTarefa.min = '0';
    inpXpTarefa.value = d.settings.xpTarefaCalendario ?? 15;
    inpXpTarefa.title = 'Cada tarefa concluída no Full Calendar vale este XP';
    inpXpTarefa.addEventListener('change', async () => {
      d.settings.xpTarefaCalendario = Math.max(0, Number(inpXpTarefa.value) || 0);
      await this.salvar();
    });
    linhaXpTarefa.appendChild(inpXpTarefa);
    f.appendChild(linhaXpTarefa);
    const linhaSemanal = el('div', 'rh-form-linha');
    linhaSemanal.appendChild(el('label', 'rh-label', 'Meta semanal padrão'));
    const inputSemanal = el('input', 'rh-input');
    inputSemanal.type = 'number';
    inputSemanal.value = d.settings.metaSemanalPadrao;
    inputSemanal.addEventListener('change', async () => {
      d.settings.metaSemanalPadrao = Number(inputSemanal.value);
      await this.salvar();
    });
    linhaSemanal.appendChild(inputSemanal);
    f.appendChild(linhaSemanal);
    const linhaTreinos = el('div', 'rh-form-linha');
    linhaTreinos.appendChild(el('label', 'rh-label', 'Meta semanal de treinos (Portão)'));
    const inputTreinos = el('input', 'rh-input');
    inputTreinos.type = 'number';
    inputTreinos.min = '1';
    inputTreinos.max = '31';
    inputTreinos.value = d.settings.metaTreinosSemana ?? 3;
    inputTreinos.title = 'Quantos treinos por semana para abrir o Portão de Treino (ex.: 3 = seg/qua/sex; depois pode subir para 5)';
    inputTreinos.addEventListener('change', async () => {
      d.settings.metaTreinosSemana = Math.max(1, Math.min(31, Number(inputTreinos.value) || 3));
      await this.salvar();
    });
    linhaTreinos.appendChild(inputTreinos);
    f.appendChild(linhaTreinos);
    calc.appendChild(f);
    this.conteudo.appendChild(calc);

    // ---- Histórico ----
    const histCard = this.cartao('Histórico', 'Como a aba Histórico se comporta');
    histCard.appendChild(secao('Tabela por hábito', 'Quantos dias cabem em cada janela da tabela.'));
    const fh = el('div', 'rh-form');
    const rotH = el('label', 'rh-label', 'Dias no histórico (7 a 60)');
    const inputH = el('input', 'rh-input');
    inputH.type = 'number';
    inputH.min = '7';
    inputH.max = '60';
    inputH.value = d.settings.diasHistorico || 14;
    inputH.addEventListener('change', async () => {
      d.settings.diasHistorico = Math.max(7, Math.min(60, Number(inputH.value) || 14));
      inputH.value = d.settings.diasHistorico;
      await this.salvar();
    });
    const linhaH = el('div', 'rh-form-linha');
    linhaH.append(rotH, inputH);
    fh.appendChild(linhaH);
    histCard.appendChild(fh);
    this.conteudo.appendChild(histCard);

    // ---- O Sistema ----
    const sistCard = this.cartao('O Sistema (gamificação)',
      'Nível, rank E→Monarca, XP e a quest diária no estilo Solo Leveling');
    sistCard.appendChild(secao('Ativação', 'Desligando, as abas voltam ao formato sem o Sistema.'));
    const linhaAtivo = el('label', 'rh-check-linha');
    const cbSist = el('input');
    cbSist.type = 'checkbox';
    cbSist.checked = d.settings.sistemaAtivo !== false;
    cbSist.addEventListener('change', async () => { d.settings.sistemaAtivo = cbSist.checked; await this.salvar(); });
    linhaAtivo.append(cbSist, document.createTextNode(' Ativar o Sistema (nível, rank, XP e notificações)'));
    sistCard.appendChild(linhaAtivo);
    sistCard.appendChild(secao('Recompensas de XP', 'Quanto vale cada ação no Sistema.'));
    const fs = el('div', 'rh-form');
    for (const [chave, rotulo] of [['xpHabito', 'XP por hábito concluído no dia'], ['xpQuest', 'XP de bônus da quest diária'], ['xpMeta', 'XP por meta (portão) conquistada'], ['xpRecompensaPrazo', 'XP de bônus por concluir meta no prazo'], ['moedasRecompensaPrazo', 'Moedas por concluir meta no prazo'], ['xpPenalidadePrazo', 'XP perdido por meta vencida']]) {
      const rot = el('label', 'rh-label', rotulo);
      const input = el('input', 'rh-input');
      input.type = 'number';
      input.value = d.settings[chave];
      input.addEventListener('change', async () => {
        d.settings[chave] = Number(input.value);
        await this.salvar();
      });
      const linha = el('div', 'rh-form-linha');
      linha.append(rot, input);
      fs.appendChild(linha);
    }
    sistCard.appendChild(fs);
    sistCard.appendChild(this.botao('◈ Abrir Status do Jogador', 'primario', () => new SistemaStatusModal(this.app, this).open()));
    sistCard.appendChild(this.botao('🪙 Abrir Loja do Sistema', '', () => new LojaModal(this.app, this).open()));
    sistCard.appendChild(secao('Jogador', 'Nome e avatar que aparecem no banner e nas notificações.'));
    const fsJog = el('div', 'rh-form');
    for (const [chave, rotulo, tipo] of [['jogadorNome', 'Nome do Jogador', 'text'], ['jogadorAvatar', 'Avatar (emoji)', 'text']]) {
      const rot = el('label', 'rh-label', rotulo);
      const input = el('input', 'rh-input');
      input.type = tipo;
      input.value = d.settings[chave] || '';
      input.addEventListener('change', async () => { d.settings[chave] = input.value.trim() || (chave === 'jogadorAvatar' ? '⚔️' : 'JOGADOR'); await this.salvar(); });
      const linha = el('div', 'rh-form-linha');
      linha.append(rot, input);
      fsJog.appendChild(linha);
    }
    sistCard.appendChild(fsJog);
    sistCard.appendChild(secao('Som', 'Efeitos sonoros sintetizados (sem arquivo): level up, quest, compra, chefão.'));
    const linhaSom = el('label', 'rh-check-linha');
    const cbSom = el('input');
    cbSom.type = 'checkbox';
    cbSom.checked = d.settings.somAtivo !== false;
    cbSom.addEventListener('change', async () => { d.settings.somAtivo = cbSom.checked; await this.salvar(); });
    linhaSom.append(cbSom, document.createTextNode(' Ativar efeitos sonoros'));
    sistCard.appendChild(linhaSom);
    const rotVol = el('label', 'rh-label', 'Volume');
    const inpVol = el('input', 'rh-input');
    inpVol.type = 'number';
    inpVol.min = '0'; inpVol.max = '100';
    inpVol.value = d.settings.somVolume !== undefined ? d.settings.somVolume : 60;
    inpVol.addEventListener('change', async () => { d.settings.somVolume = Math.max(0, Math.min(100, Number(inpVol.value))); await this.salvar(); });
    const linhaVol = el('div', 'rh-form-linha');
    linhaVol.append(rotVol, inpVol);
    sistCard.appendChild(linhaVol);
    sistCard.appendChild(secao('Aparência', 'Parede de fundo e tema do painel.'));
    const linhaTema = el('div', 'rh-form-linha');
    linhaTema.appendChild(el('label', 'rh-label', 'Tema'));
    const selTema = el('select', 'rh-input');
    for (const [valor, rotulo] of [
      ['padrao', '◈ Padrão (azul clássico)'],
      ['abismo', '⚫ Abismo (roxo + preto)'],
      ['necromante', '🟣 Necromante (roxo profundo)'],
      ['eter-azul', '💙 Éter Azul (azul brilhante)'],
      ['crepusculo', '🌙 Crepúsculo (roxo → azul)']
    ]) {
      const op = el('option', '', rotulo); op.value = valor; selTema.appendChild(op);
    }
    selTema.value = d.settings.tema || 'padrao';
    selTema.addEventListener('change', async () => {
      d.settings.tema = selTema.value;
      await this.salvar();
      const views = this.app.workspace.getLeavesOfType(VIEW_TYPE);
      for (const leaf of views) {
        if (!leaf.view || !leaf.view.contentEl) continue;
        for (const t of TEMAS_RH) leaf.view.contentEl.classList.remove('rh-tema-' + t);
        if (d.settings.tema !== 'padrao') leaf.view.contentEl.classList.add('rh-tema-' + d.settings.tema);
      }
    });
    linhaTema.appendChild(selTema);
    sistCard.appendChild(linhaTema);
    sistCard.appendChild(this.botao('🖼 Escolher imagem de fundo', '', () => {
      this.plugin.anexarArquivo('foto', d.settings, 'fundoImagem', () => this.refresh());
    }));
    if (d.settings.fundoImagem) {
      sistCard.appendChild(this.botao('✖ Remover imagem de fundo', '', async () => {
        d.settings.fundoImagem = '';
        await this.salvar();
      }));
      sistCard.appendChild(el('div', 'rh-card-sub', 'Atual: ' + d.settings.fundoImagem));
    } else {
      sistCard.appendChild(el('div', 'rh-card-sub', 'Sem imagem — o fundo é o padrão do Sistema (grade e brilho).'));
    }
    this.conteudo.appendChild(sistCard);

    // ---- TaskForge ----
    const tfCard = this.cartao('TaskForge (notificações no celular)',
      'Gera "TaskForge - Tarefas.md" em TaskNotes/Tasks/ — o app lê o arquivo e mostra as quests na agenda dele');
    const tfLinha = el('label', 'rh-check-linha');
    const tfCb = el('input');
    tfCb.type = 'checkbox';
    tfCb.checked = d.settings.taskForgeAtivo !== false;
    tfCb.addEventListener('change', async () => {
      d.settings.taskForgeAtivo = tfCb.checked;
      await this.salvar();
    });
    tfLinha.append(tfCb, document.createTextNode(' Sincronizar tarefas com o TaskForge'));
    tfCard.appendChild(tfLinha);
    const horaLinha = el('label', 'rh-check-linha');
    const horaInput = el('input', 'rh-tf-hora');
    horaInput.type = 'time';
    horaInput.value = d.settings.taskForgeHora || '08:00';
    horaInput.addEventListener('change', async () => {
      d.settings.taskForgeHora = horaInput.value || '08:00';
      await this.salvar();
    });
    horaLinha.append(document.createTextNode('⏰ Horário dos lembretes: '), horaInput);
    tfCard.appendChild(horaLinha);
    tfCard.appendChild(this.botao('↻ Sincronizar agora', '', async () => {
      const importadas = await this.plugin.sincronizarTaskForge();
      notificar(importadas ? 'TaskForge: conclusões importadas para o Rastreador' : 'Arquivo do TaskForge gerado/atualizado');
    }));
    tfCard.appendChild(el('div', 'rh-card-sub',
      'Só a Quest Diária: hábitos dos próximos 7 dias viram tarefas com data. Marcar um hábito no TaskForge registra o valor no Rastreador (ida e volta).'));
    tfCard.appendChild(el('div', 'rh-card-sub', 'Arquivo (pasta que o TaskForge lê): ' + this.plugin.caminhoTaskForge()));
    this.conteudo.appendChild(tfCard);

    // ---- Biblioteca (páginas lidas) ----
    const bibCard = this.cartao('📚 Biblioteca (páginas lidas)',
      'Cada página registrada no plugin Biblioteca entra no hábito de leitura, no dia em que você leu — sozinho, a cada 15 segundos');
    const bibLinha = el('label', 'rh-check-linha');
    const bibCb = el('input');
    bibCb.type = 'checkbox';
    bibCb.checked = d.settings.bibliotecaAtivo !== false;
    bibCb.addEventListener('change', async () => {
      d.settings.bibliotecaAtivo = bibCb.checked;
      await this.salvar();
      this.refresh();
    });
    bibLinha.append(bibCb, document.createTextNode(' Sincronizar páginas lidas da Biblioteca'));
    bibCard.appendChild(bibLinha);
    const bibHabitoLinha = el('label', 'rh-check-linha');
    bibHabitoLinha.append(document.createTextNode('Hábito que recebe as páginas: '));
    const bibSel = el('select', 'rh-tf-hora');
    for (const h of (d.habitos || [])) {
      const op = el('option', '', h.nome); op.value = h.id;
      bibSel.appendChild(op);
    }
    const habitoBibAtual = this.plugin.habitoBiblioteca(d);
    bibSel.value = habitoBibAtual ? habitoBibAtual.id : ((d.habitos[0] || {}).id || '');
    bibSel.addEventListener('change', async () => {
      d.settings.bibliotecaHabito = bibSel.value;
      await this.salvar();
    });
    bibHabitoLinha.appendChild(bibSel);
    bibCard.appendChild(bibHabitoLinha);
    if (!habitoBibAtual) {
      bibCard.appendChild(el('div', 'rh-card-sub',
        '⚠ Nenhum hábito encontrado para receber as páginas — crie um hábito (ex.: "Leitura de livros") e escolha acima.'));
    }
    bibCard.appendChild(this.botao('↻ Sincronizar agora', '', async () => {
      const importadas = await this.plugin.sincronizarBiblioteca();
      notificar(importadas ? '📚 Biblioteca: +' + importadas + ' página(s) no hábito de leitura' : '📚 Biblioteca: nada novo para importar');
      this.refresh();
    }));
    const totalImportado = Object.values(d.settings.bibliotecaBase || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    bibCard.appendChild(el('div', 'rh-card-sub',
      'Sincroniza sozinho: assim que a Biblioteca muda, as páginas entram aqui. Importar de novo não duplica; desfazer na Biblioteca desconta aqui também. Já importadas: ' + totalImportado + ' página(s).'));
    this.conteudo.appendChild(bibCard);

    // ---- Laboratório de Tesla (aulas) ----
    const teslaCard = this.cartao('🧪 Laboratório de Tesla (aulas)',
      'Cada aula assistida no Laboratório entra no hábito de estudos, no dia em que foi concluída — sozinho, a cada 15 segundos');
    const teslaLinha = el('label', 'rh-check-linha');
    const teslaCb = el('input');
    teslaCb.type = 'checkbox';
    teslaCb.checked = d.settings.teslaAtivo !== false;
    teslaCb.addEventListener('change', async () => {
      d.settings.teslaAtivo = teslaCb.checked;
      await this.salvar();
      this.refresh();
    });
    teslaLinha.append(teslaCb, document.createTextNode(' Sincronizar aulas assistidas do Laboratório'));
    teslaCard.appendChild(teslaLinha);
    const teslaHabitoLinha = el('label', 'rh-check-linha');
    teslaHabitoLinha.append(document.createTextNode('Hábito que recebe as aulas: '));
    const teslaSel = el('select', 'rh-tf-hora');
    for (const h of (d.habitos || [])) {
      const op = el('option', '', h.nome); op.value = h.id;
      teslaSel.appendChild(op);
    }
    const habitoTeslaAtual = this.plugin.habitoTesla(d);
    teslaSel.value = habitoTeslaAtual ? habitoTeslaAtual.id : '';
    teslaSel.addEventListener('change', async () => {
      d.settings.teslaHabito = teslaSel.value;
      await this.salvar();
    });
    teslaHabitoLinha.appendChild(teslaSel);
    teslaCard.appendChild(teslaHabitoLinha);
    if (!habitoTeslaAtual) {
      teslaCard.appendChild(el('div', 'rh-card-sub',
        '⚠ Nenhum hábito encontrado para receber as aulas — crie um hábito (ex.: "Estudos e Aprendizados") e escolha acima.'));
    }
    teslaCard.appendChild(this.botao('↻ Sincronizar agora', '', async () => {
      const importadas = await this.plugin.sincronizarTesla();
      notificar(importadas ? '🧪 Laboratório: +' + importadas + ' aula(s) no hábito de estudos' : '🧪 Laboratório: nada novo para importar');
      this.refresh();
    }));
    const totalTesla = Object.values(d.settings.teslaBase || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    teslaCard.appendChild(el('div', 'rh-card-sub',
      'Conta aulas assistidas que têm data de conclusão (as marcadas dentro do Laboratório). Importar de novo não duplica; desmarcar desconta. Já importadas: ' + totalTesla + ' aula(s).'));
    this.conteudo.appendChild(teslaCard);

    // ---- Buff Up (dieta) ----
    const buffCard = this.cartao('🥩 Buff Up (dieta)',
      'As calorias lançadas no Buff Up entram no hábito de dieta, no dia em que foram registradas — sozinho, a cada 15 segundos');
    const buffLinha = el('label', 'rh-check-linha');
    const buffCb = el('input');
    buffCb.type = 'checkbox';
    buffCb.checked = d.settings.buffAtivo !== false;
    buffCb.addEventListener('change', async () => {
      d.settings.buffAtivo = buffCb.checked;
      await this.salvar();
      this.refresh();
    });
    buffLinha.append(buffCb, document.createTextNode(' Sincronizar calorias do Buff Up'));
    buffCard.appendChild(buffLinha);
    const buffHabitoLinha = el('label', 'rh-check-linha');
    buffHabitoLinha.append(document.createTextNode('Hábito que recebe as calorias: '));
    const buffSel = el('select', 'rh-tf-hora');
    for (const h of (d.habitos || [])) {
      const op = el('option', '', h.nome); op.value = h.id;
      buffSel.appendChild(op);
    }
    const habitoBuffAtual = this.plugin.habitoBuff(d);
    buffSel.value = habitoBuffAtual ? habitoBuffAtual.id : '';
    buffSel.addEventListener('change', async () => {
      d.settings.buffHabito = buffSel.value;
      await this.salvar();
    });
    buffHabitoLinha.appendChild(buffSel);
    buffCard.appendChild(buffHabitoLinha);
    if (!habitoBuffAtual) {
      buffCard.appendChild(el('div', 'rh-card-sub',
        '⚠ Nenhum hábito encontrado para receber as calorias — crie um hábito (ex.: "Dieta do Dia", contador com meta igual à de calorias) e escolha acima.'));
    }
    buffCard.appendChild(this.botao('↻ Sincronizar agora', '', async () => {
      const importadas = await this.plugin.sincronizarBuff();
      notificar(importadas ? '🥩 Buff Up: +' + importadas + ' kcal no hábito de dieta' : '🥩 Buff Up: nada novo para importar');
      this.refresh();
    }));
    const totalBuff = Object.values(d.settings.buffBase || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    buffCard.appendChild(el('div', 'rh-card-sub',
      'O RANK UP só lê o data.json do Buff Up (a fonte continua lá): o valor do hábito é a soma de kcal do dia. Importar de novo não duplica; editar/apagar refeição lá reconcilia aqui. Já importadas: ' + totalBuff + ' kcal.'));
    this.conteudo.appendChild(buffCard);

    // ---- Dados e backups ----
    const dadosCard = this.cartao('Dados e backups', 'Tudo fica em data.json dentro da pasta do plugin');
    dadosCard.appendChild(this.botao('💾 Criar backup agora', '', () => this.plugin.criarBackup('manual')));
    dadosCard.appendChild(this.botao('⬇ Exportar JSON', '', () => this.plugin.exportarJSON()));
    dadosCard.appendChild(this.botao('⬆ Importar JSON', '', () => this.plugin.importarJSON()));
    dadosCard.appendChild(this.botao('📝 Exportar nota de hoje', '', () => this.plugin.exportarNota(chaveHoje())));
    dadosCard.appendChild(this.botao('⟲ Redefinir dados originais', 'perigo', () => {
      new ConfirmModal(this.app,
        'Isso apaga todos os registros e volta aos dados do Notion. Um backup completo será criado antes — dá pra restaurar a partir dele. Redefinir mesmo?',
        async () => {
          await this.plugin.criarBackup('antes-reset');
          this.plugin.dados = dadosPadrao();
          // Não deixa o arquivo antigo do TaskForge reimportar as marcações:
          // o reset deve valer, e o arquivo é reescrito do zero com os dados novos.
          this.plugin._tfPularImportacao = true;
          await this.salvar();
          this.refresh();
        }, 'Redefinir dados originais').open();
    }));
    const auto = el('label', 'rh-check-linha');
    const cb = el('input');
    cb.type = 'checkbox';
    cb.checked = !!d.settings.autoBackup;
    cb.addEventListener('change', async () => { d.settings.autoBackup = cb.checked; await this.salvar(); });
    auto.append(cb, document.createTextNode(' Backup automático a cada 10 salvamentos'));
    dadosCard.appendChild(auto);
    this.conteudo.appendChild(dadosCard);

    // ---- Sobre ----
    const sobre = this.cartao('Sobre', 'v' + VERSAO + ' — espelha o ecossistema do Notion');
    sobre.appendChild(el('div', 'rh-cadeia',
      'Hábitos (contador) → Metas (Qtd. Meta) → Projetos (Área/Prazo/Status) → Pilares (Progresso/Status, somente via projetos)'));
    sobre.appendChild(el('div', 'rh-card-sub', 'Treinos A/B/C alimentam o hábito Calistenia. Leia os dados com atenção: o progresso é recalculado dos registros diários, não copiado do Notion.'));
    this.conteudo.appendChild(sobre);

    // ---- Plugins que trabalham em conjunto (observação para quem instala) ----
    const conjunto = this.cartao('🤝 Plugins que trabalham em conjunto com o RANK UP',
      'O RANK UP funciona sozinho — estes são opcionais e ligam os recursos extras');
    const itensConjunto = [
      '📅 Full Calendar (Remastered) — o RANK UP lê as tarefas da Agenda pela API: a Quest de Tarefas aparece na aba Hoje (inclusive recorrentes, em cada data certa) e cada conclusão soma XP no jogo. A conexão é feita pelo botão na própria Quest de Tarefas.',
      '✅ TaskNotes — é onde você cria as suas tarefas, inclusive as recorrentes. Com a Agenda do TaskNotes visível no Full Calendar, o RANK UP importa as tarefas e contabiliza as concluídas aqui.',
      '🗂 TaskForge — ponte opcional da Quest Diária: o RANK UP mantém o arquivo TaskNotes/Tasks/TaskForge - Tarefas.md só com os hábitos (a volta também é só para hábitos).',
      '📚 Biblioteca — ponte de leitura: as páginas registradas em cada sessão entram no hábito de leitura do RANK UP, somadas por dia (desfazer na Biblioteca também desconta).',
      '🧪 Laboratório de Tesla — ponte de estudos: cada aula marcada como assistida entra no hábito de estudos do dia (as aulas sem data de conclusão ficam de fora).',
      '🥩 Buff Up — ponte de dieta: as refeições lançadas no Buff Up entram no hábito de dieta do dia e o resumo (calorias/macros) aparece na aba Treinos.',
      '📦 BRAT — serve só para instalar e atualizar o RANK UP a partir do GitHub (oodeus369-byte/rank-up); ele não entra no jogo.'
    ];
    for (const item of itensConjunto) conjunto.appendChild(el('div', 'rh-card-sub', '▸ ' + item));
    conjunto.appendChild(el('div', 'rh-card-sub',
      'Sem esses plugins, hábitos, metas, projetos, treinos e toda a gamificação funcionam normalmente — você só perde a Quest de Tarefas do calendário e a ponte do TaskForge.'));
    this.conteudo.appendChild(conjunto);
  }

/* -------------------- MODAIS -------------------- */
  modalHabito(h) {
    const d = this.dados();
    const campos = [
      { key: 'nome', label: 'Nome', value: h?.nome || '' },
      { key: 'pilar', label: 'Pilar', type: 'select', value: h?.pilar || 'corpo', options: PILARES.map(p => ({ value: p.id, label: p.nome })) },
      { key: 'tipo', label: 'Tipo', type: 'select', value: h?.tipo || 'check', options: [{ value: 'check', label: 'Checkbox' }, { value: 'contador', label: 'Contador' }] },
      { key: 'metaDiaria', label: 'Quantidade por dia (ex.: 1000 passos; 1 = contar só 1 por dia)',
        type: 'number', value: h?.metaDiaria ?? 1 },
      { key: 'freqTipo', label: 'Frequência', type: 'select', value: h?.freqTipo || 'diaria', options: [
        { value: 'diaria', label: 'Todos os dias' },
        { value: 'semanal', label: 'N× por semana' },
        { value: 'mensal', label: 'N× por mês' }
      ] },
      { key: 'freqVezes', label: 'Vezes por semana/mês', type: 'number', value: h?.freqVezes ?? 7 },
      { key: 'diasSemana', label: 'Dias da semana (0=dom, 1=seg... 6=sáb; vazio=automático)',
        value: (h?.diasSemana || []).join(','), placeholder: '1,4' },
      { key: 'ativo', label: 'Ativo', type: 'checkbox', value: h ? h.ativo !== false : true }
    ];
    new FormModal(this.app, h ? 'Editar hábito' : 'Novo hábito', campos, async v => {
      const freqTipo = v.freqTipo || 'diaria';
      const freqVezes = Math.max(1, Math.min(31, Number(v.freqVezes) || 1));
      const diasSemana = String(v.diasSemana || '').split(',').map(s => s.trim())
        .filter(s => s !== '').map(Number).filter(n => n >= 0 && n <= 6);
      const frequenciaAnterior = {
        freqTipo: h?.freqTipo || 'diaria',
        freqVezes: h?.freqVezes || 7,
        metaDiaria: h?.metaDiaria || 1
      };
      const alvoAnterior = alvoMensalDoHabito(frequenciaAnterior);
      const alvoNovo = alvoMensalDoHabito({ freqTipo, freqVezes, metaDiaria: Number(v.metaDiaria) || 1 });
      if (h) {
        Object.assign(h, {
          nome: v.nome, pilar: v.pilar, tipo: v.tipo, metaDiaria: Number(v.metaDiaria),
          freqTipo, freqVezes, diasSemana, ativo: v.ativo
        });
        for (const meta of d.metas) {
          if (meta.habitoId !== h.id || meta.qtdMetaAuto === false) continue;
          if (meta.qtdMeta === alvoAnterior || meta.qtdMetaAuto === true) {
            meta.qtdMeta = alvoNovo;
            meta.qtdMetaAuto = true;
          }
        }
      } else {
        const id = uid('hab');
        d.habitos.push({ id, nome: v.nome, pilar: v.pilar, tipo: v.tipo, metaDiaria: Number(v.metaDiaria),
          freqTipo, freqVezes, diasSemana, ativo: v.ativo });
        d.tarefas.push({ id: uid('tar'), nome: 'Fazer ' + v.nome, habitoId: id, quantidade: 0, level: '', xp: 0, metaIds: [] });
      }
      await this.salvar();
    }).open();
  }
  modalMeta(m) {
    const d = this.dados();
    const campos = [
      { key: 'nome', label: 'Nome', value: m?.nome || '' },
      { key: 'origem', label: 'Qtd. Feito vem de', type: 'select', value: m?.origem || 'habito', options: [
        { value: 'habito', label: 'Contador do hábito' },
        { value: 'manual', label: 'Lançamento manual' },
        { value: 'livros', label: 'Livros concluídos (Biblioteca)' }
      ] },
      { key: 'habitoId', label: 'Hábito (se origem = hábito)', type: 'select', value: m?.habitoId || '', options: [
        { value: '', label: '— nenhum —' }
      ].concat(d.habitos.map(h => ({ value: h.id, label: h.nome }))) },
      { key: 'qtdMeta', label: 'Qtd. Meta (alvo mensal; p/ livros: alvo se não houver meta final)', type: 'number', value: m?.qtdMeta ?? 7 },
      { key: 'mes', label: 'Mês (AAAA-MM)', value: m?.mes || chaveHoje().slice(0, 7), placeholder: '2026-12' },
      { key: 'projetoId', label: 'Projeto', type: 'select', value: m?.projetoId || '', options: [{ value: '', label: '—' }].concat(d.projetos.map(p => ({ value: p.id, label: p.nome }))) },
      { key: 'tipo', label: 'Tipo', value: m?.tipo || '' },
      { key: 'recompensa', label: 'Recompensa', value: m?.recompensa || '' },
      { key: 'metaFinal', label: 'Meta final (ex.: 300 páginas ou 36 livros; 0 = sem objetivo final)',
        type: 'number', value: m?.metaFinal ?? 0 },
      { key: 'dataInicio', label: 'Data de início do acumulado (AAAA-MM-DD)', type: 'date',
        value: m?.dataInicio || (m?.mes ? m.mes + '-01' : chaveHoje().slice(0, 7) + '-01') },
      { key: 'dataFim', label: 'Prazo final da meta (AAAA-MM-DD) — usado pelas metas de livros', type: 'date',
        value: m?.dataFim || '' }
    ];
    new FormModal(this.app, m ? 'Editar meta' : 'Nova meta', campos, async v => {
      const origem = v.origem || 'habito';
      const habitoId = origem === 'manual' || origem === 'livros' ? '' : String(v.habitoId || '');
      const metaFinal = Number(v.metaFinal) || 0;
      const dataInicio = v.dataInicio || (v.mes ? v.mes + '-01' : chaveHoje().slice(0, 7) + '-01');
      const dataFim = v.dataFim || '';
      const idMeta = m ? m.id : uid('meta');
      const novaMeta = {
        nome: v.nome, origem, habitoId, qtdMeta: Number(v.qtdMeta), mes: v.mes,
        qtdMetaAuto: false, ano: Number(String(v.mes).slice(0, 4)),
        projetoId: v.projetoId, tipo: v.tipo, recompensa: v.recompensa,
        metaFinal, dataInicio, dataFim
      };
      if (m) {
        Object.assign(m, novaMeta);
      } else {
        d.metas.push({ id: idMeta, ...novaMeta, lancamentos: [] });
      }
      // Sincroniza os vínculos reversos (tarefa.metaIds / projeto.metaIds),
      // inclusive na edição: remove o id de quem não é mais o vínculo atual
      // e adiciona em quem passou a ser.
      for (const tarefa of d.tarefas || []) {
        const ids = new Set(tarefa.metaIds || []);
        if (tarefa.habitoId === habitoId && habitoId) ids.add(idMeta);
        else if (Array.from(ids).includes(idMeta) && tarefa.habitoId !== habitoId) ids.delete(idMeta);
        tarefa.metaIds = [...ids];
      }
      for (const projeto of d.projetos || []) {
        const ids = new Set(projeto.metaIds || []);
        if (projeto.id === v.projetoId && v.projetoId) ids.add(idMeta);
        else if (Array.from(ids).includes(idMeta) && projeto.id !== v.projetoId) ids.delete(idMeta);
        projeto.metaIds = [...ids];
      }
      await this.salvar();
    }).open();
  }
  modalLancamento(meta) {
    const campos = [
      { key: 'data', label: 'Data', type: 'date', value: chaveHoje() },
      { key: 'valor', label: 'Quantidade', type: 'number', value: 1 },
      { key: 'observacao', label: 'Observação', value: '' }
    ];
    new FormModal(this.app, 'Lançar quantidade — ' + meta.nome, campos, async v => {
      if (!Array.isArray(meta.lancamentos)) meta.lancamentos = [];
      meta.lancamentos.push({
        data: v.data,
        valor: Number(v.valor) || 0,
        observacao: v.observacao || ''
      });
      await this.salvar();
    }).open();
  }
  modalProjeto(p) {
    const d = this.dados();
    const campos = [
      { key: 'nome', label: 'Nome', value: p?.nome || '' },
      { key: 'areas', label: 'Áreas (separadas por vírgula)', value: (p?.areas || []).join(', '), placeholder: 'Saúde, Pessoal, Estetica' },
      { key: 'inicio', label: 'Início', type: 'date', value: p?.inicio || '' },
      { key: 'fim', label: 'Fim', type: 'date', value: p?.fim || '' },
      { key: 'status', label: 'Status', type: 'select', value: p?.status || 'Em andamento', options: ['Em andamento', 'Não iniciados', 'Concluídos'].map(s => ({ value: s, label: s })) },
      { key: 'visionBoard', label: 'Vision Board', value: p?.visionBoard || '' },
      { key: 'pilarId', label: 'Pilar (vincular ao criar)', type: 'select',
        value: p ? (d.pilares.find(x => (x.projetoIds || []).includes(p.id))?.id || '') : '',
        options: [{ value: '', label: '— nenhum (crie pilares primeiro) —' }]
          .concat((d.pilares || []).map(x => ({ value: x.id, label: x.nome }))) }
    ];
    new FormModal(this.app, p ? 'Editar projeto' : 'Novo projeto', campos, async v => {
      const areas = v.areas.split(',').map(s => s.trim()).filter(Boolean);
      if (p) Object.assign(p, { nome: v.nome, areas, inicio: v.inicio, fim: v.fim, status: v.status, visionBoard: v.visionBoard });
      else d.projetos.push({ id: uid('proj'), nome: v.nome, areas, inicio: v.inicio, fim: v.fim, status: v.status, visionBoard: v.visionBoard, metaIds: [] });
      const projeto = p || d.projetos[d.projetos.length - 1];
      for (const x of d.pilares) x.projetoIds = (x.projetoIds || []).filter(id => id !== projeto.id);
      if (v.pilarId) {
        const destino = d.pilares.find(x => x.id === v.pilarId);
        if (destino) destino.projetoIds = [...(destino.projetoIds || []), projeto.id];
      }
      await this.salvar();
    }).open();
  }
  modalVincular(pilar) {
    new VincularModal(this.app, pilar, this.dados(), () => this.salvar()).open();
  }
  modalTreino(treinoId) {
    const d = this.dados();
    const campos = [
      { key: 'data', label: 'Data', type: 'date', value: this.dataSelecionada },
      { key: 'treino', label: 'Treino', type: 'select', value: treinoId || treinosOrdenados(d.treinos)[0]?.id, options: treinosOrdenados(d.treinos).map(t => ({ value: t.id, label: t.nome })) },
      { key: 'duracao', label: 'Duração (minutos)', type: 'number', value: 60 },
      { key: 'dificuldade', label: 'Dificuldade', type: 'select', value: 'Moderado', options: ['Fácil', 'Moderado', 'Difícil'].map(s => ({ value: s, label: s })) },
      { key: 'observacao', label: 'Observação', type: 'textarea', value: '' }
    ];
    new FormModal(this.app, 'Registrar treino', campos, async v => {
      d.registroTreinos.push({ id: uid('reg'), data: v.data, treino: v.treino, duracao: Number(v.duracao), dificuldade: v.dificuldade, observacao: v.observacao });
      const treino = d.treinos.find(t => t.id === v.treino);
      if (treino) {
        treino.qtdTreinos = (treino.qtdTreinos || 0) + 1;
        if (!treino.ultimoTreino || v.data > treino.ultimoTreino) treino.ultimoTreino = v.data;
      }
      if (!d.registroDiario[v.data]) d.registroDiario[v.data] = {};
      const anteriorCalistenia = Number(d.registroDiario[v.data].calistenia) || 0;
      d.registroDiario[v.data].calistenia = Math.max(anteriorCalistenia, 1);
      if (!anteriorCalistenia) {
        const tarefaCalistenia = d.tarefas.find(t => t.habitoId === 'calistenia');
        if (tarefaCalistenia) tarefaCalistenia.quantidade = (Number(tarefaCalistenia.quantidade) || 0) + 1;
      }
      await this.salvar();
      await this.plugin.verificarSistema();
      notificar('Treino registrado e Calistenia marcada em ' + v.data);
    }).open();
  }
  modalNovoTreino() {
    const d = this.dados();
    const campos = [
      { key: 'nome', label: 'Nome da ficha (ex.: Treino D, Pernas, Full Body)', value: '' },
      { key: 'categoria', label: 'Categoria (ex.: Push, Pull, Legs, Full Body ou outra)', value: '', placeholder: 'Deixe vazio para sem categoria' },
      { key: 'grupos', label: 'Grupos musculares (separados por vírgula)', value: '', placeholder: 'Peito, Ombro, Tríceps' }
    ];
    new FormModal(this.app, 'Novo treino', campos, async v => {
      const nome = String(v.nome || '').trim();
      if (!nome) {
        notificar('Dê um nome à nova ficha de treino');
        return;
      }
      if (!Array.isArray(d.treinos)) d.treinos = [];
      if (d.treinos.some(t => String(t.nome || '').trim().toLowerCase() === nome.toLowerCase())) {
        notificar('Já existe uma ficha de treino com esse nome');
        return;
      }
      const grupos = String(v.grupos || '').split(',').map(s => s.trim()).filter(Boolean);
      const categoria = normalizarCategoriaTreino(v.categoria);
      d.treinos.push({
        id: uid('treino'), nome, categoria, grupos, exercicios: [], qtdTreinos: 0, ultimoTreino: null
      });
      await this.salvar();
      notificar('🏋 Ficha de treino criada: ' + nome);
    }).open();
  }
  modalEditarTreino(treino) {
    const d = this.dados();
    const campos = [
      { key: 'nome', label: 'Nome da ficha', value: treino.nome || '' },
      {
        key: 'categoria', label: 'Categoria (ex.: Push, Pull, Legs, Full Body ou outra)',
        value: normalizarCategoriaTreino(treino.categoria) || categoriaTreino(treino),
        placeholder: 'Deixe vazio para sem categoria'
      },
      {
        key: 'grupos', label: 'Grupos musculares (separados por vírgula)',
        value: (treino.grupos || []).join(', '), placeholder: 'Peito, Ombro, Tríceps'
      }
    ];
    new FormModal(this.app, 'Editar treino — ' + treino.nome, campos, async v => {
      const nome = String(v.nome || '').trim();
      if (!nome) {
        notificar('A ficha precisa de um nome');
        return;
      }
      if ((d.treinos || []).some(t => t !== treino &&
        String(t.nome || '').trim().toLowerCase() === nome.toLowerCase())) {
        notificar('Já existe outra ficha de treino com esse nome');
        return;
      }
      treino.nome = nome;
      treino.categoria = normalizarCategoriaTreino(v.categoria);
      treino.grupos = String(v.grupos || '').split(',').map(s => s.trim()).filter(Boolean);
      await this.salvar();
      notificar('🏋 Ficha de treino atualizada: ' + nome);
    }).open();
  }
  excluirTreino(treino) {
    const d = this.dados();
    const registros = (d.registroTreinos || []).filter(r => r.treino === treino.id).length;
    const exercicios = (treino.exercicios || []).length;
    new ConfirmModal(this.app,
      'Excluir a ficha "' + treino.nome + '"? ' +
      (registros ? registros + ' registro(s) feito(s) com ela vão continuar no Diário/Histórico, mas a ficha some dos treinos. ' : '') +
      (exercicios ? 'A lista de ' + exercicios + ' exercício(s) desta ficha será removida (os exercícios continuam na Biblioteca se estiverem cadastrados lá).' : 'Ela está vazia (nenhum exercício).'),
      () => {
        d.treinos = (d.treinos || []).filter(t => t !== treino);
        if (this.filtroDiario === treino.id) this.filtroDiario = 'todos';
        this.salvar();
        this.refresh();
      }, 'Excluir ficha de treino').open();
  }
  modalExercicio(treino) {
    const campos = [
      { key: 'nome', label: 'Exercício', value: '' },
      { key: 'series', label: 'Séries', type: 'number', value: 3 },
      { key: 'repeticoes', label: 'Repetições', value: '10' },
      { key: 'peso', label: 'Peso', value: '' },
      { key: 'observacao', label: 'Observação', type: 'textarea', value: '' }
    ];
    new FormModal(this.app, 'Novo exercício — ' + treino.nome, campos, async v => {
      treino.exercicios.push({ nome: v.nome, series: Number(v.series), repeticoes: v.repeticoes, peso: v.peso, observacao: v.observacao });
      await this.salvar();
    }).open();
  }
  modalAvaliacao(a) {
    new AvaliacaoFormModal(this.app, a, this, async rascunho => {
      const av = this.dados().avaliacoes;
      const idx = a ? av.findIndex(x => x.id === a.id) : av.findIndex(x => x.id === rascunho.id);
      if (idx < 0 && !a) av.push(rascunho);
      await this.salvar();
    }).open();
  }
}

/* Expande uma RRULE simples (diária/semanal/mensal com INTERVAL e BYDAY)
   em datas concretas dentro de uma janela — para tarefas recorrentes do
   Full Calendar aparecerem em cada dia correto na Quest de Tarefas. */
function expandirRecorrenciaTaskForge(evento, inicio, fim) {
  const ev = (evento && evento.event) ? evento.event : (evento || {});
  const rrule = String(ev.rrule || '');
  // O TaskNotes pode ter "scheduled" numa data futura (próxima instância)
  // e o DTSTART da recurrence na data real de início — preferimos o DTSTART.
  const dtStart = ((rrule.match(/DTSTART:(\d{8})/) || [])[1]) || '';
  const baseDt = dtStart ? dtStart.slice(0, 4) + '-' + dtStart.slice(4, 6) + '-' + dtStart.slice(6, 8)
    : String(ev.startDate || ev.date || '').slice(0, 10);
  const base = baseDt;
  if (!rrule || !/^\d{4}-\d{2}-\d{2}$/.test(base)) return [];
  const freq = (rrule.match(/FREQ=([A-Z]+)/) || [])[1] || '';
  const intervalo = Math.max(1, Number((rrule.match(/INTERVAL=(\d+)/) || [])[1]) || 1);
  const dias = (rrule.match(/BYDAY=([A-Z,]+)/) || [])[1] || '';
  const mapaDia = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  const diasSemana = dias.split(',').map(x => mapaDia[x]).filter(x => x !== undefined);
  const skip = new Set((ev.skipDates || []).map(x => String(x).slice(0, 10)));
  const limite = new Date(fim + 'T23:59:59');
  // Começa na janela que o usuário está vendo (não no início da tarefa),
  // para não gastar ocorrências em anos passados e nunca "esgotar" a série.
  const inicioData = new Date(inicio + 'T12:00:00');
  const baseData = new Date(base + 'T12:00:00');
  let cursor = inicioData > baseData ? new Date(inicioData) : new Date(baseData);
  const saida = [];
  // Sem limite fixo de ocorrências: a janela (inicio→fim) é que limita.
  while (cursor <= limite && saida.length < 5000) {
    const chave = chaveHoje(cursor);
    const dow = cursor.getDay();
    let bate = false;
    if (freq === 'DAILY') {
      const diff = Math.round((cursor - new Date(base + 'T12:00:00')) / 86400000);
      bate = diff % intervalo === 0;
    } else if (freq === 'WEEKLY') {
      // Inclui todas as ocorrências dos dias marcados dentro da janela.
      // Ignoramos INTERVAL: o que o usuário vê no calendário são as instâncias,
      // e é melhor mostrar uma a mais do que esconder uma que ele vê.
      const diaBase = new Date(base + 'T12:00:00').getDay();
      const alvo = diasSemana.length ? diasSemana : [diaBase];
      bate = alvo.includes(dow) || chave === base;
    } else if (freq === 'MONTHLY') {
      const meses = (cursor.getFullYear() - new Date(base + 'T12:00:00').getFullYear()) * 12 + cursor.getMonth() - new Date(base + 'T12:00:00').getMonth();
      bate = meses % intervalo === 0 && cursor.getDate() === new Date(base + 'T12:00:00').getDate();
    } else if (!freq) {
      bate = chave === base;
    }
    if (bate && chave >= inicio && chave <= fim && !skip.has(chave)) saida.push(chave);
    if (freq === 'DAILY') cursor.setDate(cursor.getDate() + 1);
    else if (freq === 'WEEKLY') cursor.setDate(cursor.getDate() + 1);
    else if (freq === 'MONTHLY') cursor.setDate(cursor.getDate() + 1);
    else break;
  }
  return saida;
}

/* ---------- Gamificação da aba Treinos ---------- */
function chaveSegundaDe(chave) {
  const [a, m, d] = chave.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  const dow = dt.getDay();
  dt.setDate(dt.getDate() + (dow === 0 ? -6 : 1 - dow));
  return chaveHoje(dt);
}
function mapaSemanaTreino(d, ate) {
  const fim = ate || chaveHoje();
  const segunda = chaveSegundaDe(fim);
  const nomes = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const feitos = new Set((d.registroTreinos || []).map(r => r.data));
  return nomes.map((nome, i) => {
    const chave = deslocar(segunda, i);
    return { nome, data: chave, feito: feitos.has(chave), hoje: chave === fim };
  });
}
function sequenciaTreinos(d, ate) {
  let cursor = ate || chaveHoje();
  const feitos = new Set((d.registroTreinos || []).map(r => r.data));
  if (!feitos.has(cursor)) cursor = deslocar(cursor, -1);
  let seq = 0;
  while (feitos.has(cursor) && seq < 400) { seq++; cursor = deslocar(cursor, -1); }
  return seq;
}
function chefaoTreino(d) {
  const g = d.gamificacao || (d.gamificacao = {});
  const seg = chaveSegundaDe(chaveHoje());
  const danoSemana = (d.registroTreinos || [])
    .filter(r => r.data > deslocar(chaveHoje(), -7) && r.data <= chaveHoje()).length * 100;
  if (!g.chefaoTreino || g.chefaoTreino.semana !== seg) {
    const falhas = Number(g.chefaoTreino && g.chefaoTreino.fracassos) || 0;
    g.chefaoTreino = {
      semana: seg,
      hpMax: Math.round(500 * Math.pow(1.25, Math.min(falhas, 8))),
      dano: 0,
      fracassos: falhas,
      derrotado: false
    };
  }
  const c = g.chefaoTreino;
  if (!c.derrotado) c.dano = danoSemana;
  if (!c.derrotado && c.dano >= c.hpMax) {
    c.derrotado = true;
    g.moedasBonus = (Number(g.moedasBonus) || 0) + 50;
  }
  return c;
}
function selosTreino(d) {
  const total = (d.registroTreinos || []).length;
  const semana = mapaSemanaTreino(d).filter(x => x.feito).length;
  const seq = sequenciaTreinos(d);
  return [
    { icone: '🥉', nome: 'INICIADO', desc: '1º treino registrado', on: total >= 1 },
    { icone: '🔥', nome: 'SEQUÊNCIA 3', desc: '3 dias seguidos', on: seq >= 3 },
    { icone: '⚡', nome: 'SEMANA PERFEITA', desc: '5 treinos na semana', on: semana >= 5 },
    { icone: '👑', nome: 'MESTRE', desc: '50 treinos no total', on: total >= 50 }
  ];
}
/* Rank de Treino (calistenia): calculado pelas SEMANAS EFETIVAS, derivadas
   do histórico de treinos semana a semana (seg–dom): semana consistente
   (bateu a meta) SOMA 1; semana encerrada sem bater a meta DESCONTA 4 —
   punição gradual, degrau por degrau, sem cair da estaca um do topo por um
   vacilo só. A semana em curso só soma se já bateu a meta (ainda não pune).
   Os marcos espelham os prazos típicos de evolução na calistenia e podem ser
   ajustados (ex.: após avaliação médica). */
/* Sem letras aqui de propósito: E/D/C/B/A/S já são o rank GLOBAL do XP.
   O rank de treino usa só títulos próprios, com ícone, pra não confundir. */
const RANKS_TREINO = [
  { icone: '🌱', nome: 'Iniciante', min: 0, xp: 0, marco: 'Primeiros movimentos: a força vem da coordenação neural' },
  { icone: '🥋', nome: 'Aprendiz', min: 4, xp: 50, marco: '≈1 mês: a hipertrofia começa a dominar (inflexão ~3–4 sem.)' },
  { icone: '🥊', nome: 'Lutador', min: 8, xp: 150, marco: '≈2 meses: força mensurável subindo (mais reps, variações melhores)' },
  { icone: '⚔️', nome: 'Guerreiro', min: 16, xp: 350, marco: '≈4 meses: força e massa consolidadas' },
  { icone: '🎯', nome: 'Mestre', min: 26, xp: 700, marco: '≈6 meses: deixa de ser novato (intermediário) — variações dominadas' },
  { icone: '🏆', nome: 'Lenda', min: 39, xp: 1200, marco: 'Quase 1 ano de base: barra e variações avançando' },
  { icone: '👑', nome: 'Monarca', min: 52, xp: 2000, marco: '1 ano consistente: base intermediária sólida' }
];
function xpRankTreino(d) {
  return Number(rankTreino(d).atual.xp) || 0;
}
function rankTreino(d) {
  const meta = Math.max(1, Math.min(31, Number(d.settings && d.settings.metaTreinosSemana) || 3));
  const porSemana = {};
  for (const r of d.registroTreinos || []) {
    if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(String(r.data || ''))) continue;
    const seg = chaveSegunda(r.data);
    porSemana[seg] = (porSemana[seg] || 0) + 1;
  }
  const consistentes = new Set(Object.keys(porSemana).filter(seg => porSemana[seg] >= meta));
  const totalConsistentes = consistentes.size;
  // Sequência atual (informativa): semanas consistentes seguidas, contando
  // a partir da semana em curso — ou da última encerrada, se a atual ainda
  // não bateu a meta.
  let cursor = chaveSegunda(chaveHoje());
  if (!consistentes.has(cursor)) cursor = deslocar(cursor, -7);
  let sequencia = 0;
  while (consistentes.has(cursor) && sequencia < 520) { sequencia++; cursor = deslocar(cursor, -7); }
  // Semanas efetivas pro rank: replay do histórico, semana a semana.
  // Consistente soma 1; encerrada sem bater a meta desconta 4 (gradual:
  // desce degrau por degrau conforme o vacilo, sem zerar de uma vez).
  let semanas = 0;
  const segs = Object.keys(porSemana).sort();
  if (segs.length) {
    const segAtual = chaveSegunda(chaveHoje());
    let seg = segs[0];
    let guarda = 0;
    while (seg <= segAtual && guarda++ < 1040) {
      if (consistentes.has(seg)) semanas += 1;
      else if (seg !== segAtual) semanas = Math.max(0, semanas - 4);
      seg = deslocar(seg, 7);
    }
  }
  let atual = RANKS_TREINO[0], proximo = null;
  for (let i = 0; i < RANKS_TREINO.length; i++) {
    if (semanas >= RANKS_TREINO[i].min) atual = RANKS_TREINO[i];
    else { proximo = RANKS_TREINO[i]; break; }
  }
  const faltam = proximo ? proximo.min - semanas : 0;
  const pct = proximo
    ? Math.round((semanas - atual.min) / Math.max(1, proximo.min - atual.min) * 100)
    : 100;
  return { atual, proximo, semanas, totalConsistentes, faltam, pct: Math.max(0, Math.min(100, pct)), sequencia, meta, xpBonus: Number(atual.xp) || 0 };
}
/* Categoria da ficha: texto livre (Push/Pull/Legs ou qualquer outra, como
   "Full Body"). A salva manda; sem ela, infere pelos grupos (fichas antigas). */
function normalizarCategoriaTreino(valor) {
  const salva = String(valor || '').trim().replace(/\s+/g, ' ');
  if (!salva) return '';
  const canonica = ['Push', 'Pull', 'Legs'].find(c => c.toLowerCase() === salva.toLowerCase());
  return canonica || salva;
}
function categoriaTreino(t) {
  const salva = normalizarCategoriaTreino(t && t.categoria);
  if (salva) return salva;
  const txt = (((t && t.nome) || '') + ' ' + ((t && t.grupos) || []).join(' '))
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\blegs?\b|perna|quadriceps|posterior|gluteo|panturrilha|coxa/.test(txt)) return 'Legs';
  if (/\bpull\b|dorsal|costas|biceps|trapezio|antebraco|remada/.test(txt)) return 'Pull';
  if (/\bpush\b|peitoral|triceps|ombro|deltoide|empurrar/.test(txt)) return 'Push';
  return '';
}
function rotuloCategoriaTreino(categoria) {
  return { Push: 'PUSH — empurrar', Pull: 'PULL — puxar', Legs: 'LEGS — pernas' }[categoria] ||
    (categoria ? String(categoria) : 'OUTRAS FICHAS');
}
/* Seções na tela em ordem crescente: a seção cuja primeira ficha vem primeiro
   na ordem alfabética aparece primeiro (ex.: Legs com o Treino A antes de
   Pull com B e Push com C); fichas sem categoria ficam por último. */
function categoriasTreino(treinos) {
  const presentes = [];
  for (const t of treinosOrdenados(treinos)) {
    const categoria = categoriaTreino(t);
    if (categoria && !presentes.includes(categoria)) presentes.push(categoria);
  }
  return [...presentes, ''];
}
/* Fichas em ordem alfabética pelo nome (sem alterar a ordem salva). */
function treinosOrdenados(treinos) {
  return [...(treinos || [])].sort((a, b) =>
    String((a && a.nome) || '').localeCompare(String((b && b.nome) || ''), 'pt-BR', { sensitivity: 'base', numeric: true }));
}
function rankFicha(qtd) {
  if (qtd >= 50) return { letra: 'S', classe: 's' };
  if (qtd >= 20) return { letra: 'A', classe: 'a' };
  if (qtd >= 10) return { letra: 'B', classe: 'b' };
  if (qtd >= 3) return { letra: 'C', classe: 'c' };
  if (qtd >= 1) return { letra: 'D', classe: 'd' };
  return { letra: 'E', classe: 'e' };
}

/* ---------- Ponte com o TaskForge (tarefas em Markdown no cofre) ----------
   O TaskForge lê arquivos Markdown do cofre no formato Obsidian Tasks
   (`- [ ] Tarefa ⏰ 08:00 📅 AAAA-MM-DD`). Cada hábito leva um marcador
   oculto com id e data: quando a tarefa é marcada no app, o plugin importa
   a conclusão de volta para o registro diário. */
function taskForgeCaminho() {
  // Local do Cofre configurado no TaskForge do celular do Oodeus:
  // /storage/emulated/0/Obsidian/Oodeus/TaskNotes/Tasks/
  // O app lê os .md desta pasta — gravar na raiz não aparece nele.
  return 'TaskNotes/Tasks/TaskForge - Tarefas.md';
}
function taskForgeMarcador(habitoId, data) {
  // Tag em vez de comentário HTML: o TaskForge mostra comentários como texto
  // no título da tarefa, mas tags viram chips e não poluem a quest.
  return '#rh-hab-' + habitoId + '-' + data;
}
function montarTaskForge(d, hoje, hora) {
  const h = /^\d{1,2}:\d{2}$/.test(String(hora || '')) ? String(hora) : '08:00';
  const linhas = [
    '# ⚔️ RANK UP → TaskForge',
    '',
    '> Só a Quest Diária: cada hábito dos próximos 7 dias vira uma tarefa. Marque no app e o plugin registra a conclusão no Rastreador.',
    ''
  ];
  for (let i = 0; i < 7; i++) {
    const data = deslocar(hoje, i);
    const rotulo = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã'
      : formatar(data, { weekday: 'long', day: '2-digit', month: '2-digit' });
    linhas.push('## ' + rotulo + ' — ' + data);
    const programados = (d.habitos || []).filter(x => x.ativo !== false && ehDiaDe(x, data));
    if (!programados.length) linhas.push('- [x] Sem hábitos programados ✅ ' + data);
    for (const hab of programados) {
      const valor = Number(valorDia(d, data, hab.id)) || 0;
      const feito = valor > 0;
      const meta = Number(hab.metaDiaria) || 1;
      linhas.push('- [' + (feito ? 'x' : ' ') + '] ' + hab.nome +
        (!feito && meta > 1 ? ' (' + valor + '/' + meta + ')' : '') +
        (feito ? ' ✅ ' + data : '') + ' ⏰ ' + h + ' 📅 ' + data +
        ' #rastreador/habito ' + taskForgeMarcador(hab.id, data));
    }
    linhas.push('');
  }
  return linhas.join('\n') + '\n';
}
function mapaMarcacoesTaskForge(conteudo) {
  const mapa = {};
  for (const linha of String(conteudo || '').split(/\r?\n/)) {
    const m = linha.match(/^\s*-\s*\[([ x])\].*?#rh-hab-(.+?)-(\d{4}-\d{2}-\d{2})(?:\s|$)/);
    if (m) mapa[m[2] + '|' + m[3]] = m[1] === 'x';
  }
  return mapa;
}
function conclusoesNovasDeMapas(atual, base) {
  const saida = [];
  for (const chave of Object.keys(atual || {})) {
    if (atual[chave] && !(base || {})[chave]) {
      const parte = chave.split('|');
      saida.push({ habitoId: parte[0], data: parte[1] });
    }
  }
  return saida;
}
function conclusoesNovasTaskForge(conteudoAtual, conteudoBase) {
  // Só importa o que virou [x] no arquivo DESDE a última escrita do plugin.
  // Sem isso, desmarcar um hábito no Rastreador seria desfeito: o salvar()
  // releria o [x] antigo do TaskForge e marcaria de novo (parecia "travado").
  return conclusoesNovasDeMapas(mapaMarcacoesTaskForge(conteudoAtual), mapaMarcacoesTaskForge(conteudoBase));
}
function conclusoesTaskForge(conteudo) {
  const saida = [];
  for (const linha of String(conteudo || '').split(/\r?\n/)) {
    if (!/^\s*-\s*\[x\]/.test(linha)) continue;
    const m = linha.match(/#rh-hab-(.+?)-(\d{4}-\d{2}-\d{2})(?:\s|$)/);
    if (m) saida.push({ habitoId: m[1], data: m[2] });
  }
  return saida;
}

/* ---------- Plugin ---------- */

class RastreadorPlugin extends Plugin {
  async onload() {
    const carregado = await this.loadData();
    this.dados = mesclar(dadosPadrao(), carregado || {});
    this.migrar();
    // Prazos vencidos enquanto o Obsidian estava fechado: aplica a penalidade
    // uma única vez por meta e avisa no carregamento.
    const vencidasAoAbrir = avaliarPrazosMetas(this.dados);
    await this.saveData(this.dados);
    if (vencidasAoAbrir.length) {
      notificar('⏰ ' + vencidasAoAbrir.length + ' meta(s) com prazo vencido sem conclusão — penalidade aplicada. Abra Metas para renegociar.');
    }
    this._saves = 0;
    if (typeof window !== 'undefined') window._rhDados = this.dados;
    this.apiFCR = null;
    try {
      const publicApi = this.obterPublicAPI();
      if (publicApi && this.dados.settings.fcToken) {
        this.apiFCR = publicApi.withToken(this.dados.settings.fcToken);
      }
    } catch (e) {
      // Full Calendar pode ainda estar carregando ou o token pode estar
      // inválido — nunca deixe isso impedir o RANK UP de ativar.
      console.warn('RANK UP: não foi possível conectar ao Full Calendar no load:', e);
      this.apiFCR = null;
    }
    try { await this.sincronizarICS(); } catch (e) { console.warn('RANK UP: ICS no load:', e); }
    try { await this.sincronizarTaskForge(); } catch (e) { console.warn('RANK UP: TaskForge no load:', e); }
    try { await this.sincronizarBiblioteca(); } catch (e) { console.warn('RANK UP: Biblioteca no load:', e); }
    try { await this.sincronizarTesla(); } catch (e) { console.warn('RANK UP: Laboratório de Tesla no load:', e); }
    try { await this.sincronizarBuff(); } catch (e) { console.warn('RANK UP: Buff Up no load:', e); }
    try { if (this.apiFCR) await this.sincronizarTarefasCalendario(); } catch (e) { console.warn('RANK UP: calendário no load:', e); }
    this.registrarObservadorTaskForge();
    this.registrarObservadorBiblioteca();
    this.registrarObservadorTesla();
    this.registrarObservadorBuff();
    this.avisarBalancoNovo();

    this.registerView(VIEW_TYPE, leaf => new RastreadorView(leaf, this));
    this.addRibbonIcon('swords', 'RANK UP', () => this.abrir());
    this.addCommand({ id: 'abrir-rastreador', name: 'Abrir RANK UP', callback: () => this.abrir() });
    this.addCommand({
      id: 'sincronizar-taskforge', name: 'Sincronizar tarefas com o TaskForge',
      callback: async () => {
        const ok = await this.sincronizarTaskForge();
        notificar(ok ? 'Conclusões do TaskForge importadas para o Rastreador' : 'Arquivo do TaskForge sincronizado');
      }
    });
    this.addCommand({
      id: 'sincronizar-biblioteca', name: 'Sincronizar páginas lidas da Biblioteca',
      callback: async () => {
        const n = await this.sincronizarBiblioteca();
        notificar(n ? '📚 Biblioteca: +' + n + ' página(s) importada(s)' : '📚 Biblioteca sincronizada (nada novo)');
      }
    });
    this.addCommand({
      id: 'sincronizar-tesla', name: 'Sincronizar aulas do Laboratório de Tesla',
      callback: async () => {
        const n = await this.sincronizarTesla();
        notificar(n ? '🧪 Laboratório: +' + n + ' aula(s) importada(s)' : '🧪 Laboratório sincronizado (nada novo)');
      }
    });
    this.addCommand({
      id: 'sincronizar-buff', name: 'Sincronizar dieta do Buff Up',
      callback: async () => {
        const n = await this.sincronizarBuff();
        notificar(n ? '🥩 Buff Up: +' + n + ' kcal importada(s)' : '🥩 Buff Up sincronizado (nada novo)');
      }
    });
    this.addCommand({
      id: 'conectar-calendario', name: 'Conectar ao Full Calendar (autorizar leitura)',
      callback: async () => {
        const ok = await this.conectarFCR();
        if (ok) {
          const novas = await this.sincronizarTarefasCalendario();
          notificar('Calendário conectado! ' + novas + ' tarefa(s) concluída(s) importada(s).');
        }
      }
    });
    this.addCommand({
      id: 'sincronizar-tarefas-calendario', name: 'Sincronizar tarefas do calendário (Quest de Tarefas)',
      callback: async () => {
        const novas = await this.sincronizarTarefasCalendario();
        notificar(novas ? novas + ' tarefa(s) concluída(s) importada(s)' : 'Tarefas do calendário sincronizadas');
      }
    });
    this.addCommand({
      id: 'exportar-nota-hoje', name: 'Exportar nota do dia',
      callback: () => this.exportarNota(chaveHoje())
    });
    this.addCommand({
      id: 'registrar-treino', name: 'Registrar treino',
      callback: () => {
        const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
        if (leaf && leaf.view instanceof RastreadorView) { leaf.view.aba = 'treinos'; leaf.view.refresh(); leaf.view.modalTreino(); }
        else notificar('Abra o Rastreador primeiro.');
      }
    });
  }
  onunload() { /* nada */ }

  migrar() {
    const d = this.dados;
    // Guardas de tipo (dados importados/antigos quebrados não derrubam o load)
    if (!d.settings || typeof d.settings !== 'object' || Array.isArray(d.settings)) d.settings = {};
    for (const chaveArr of ['habitos', 'tarefas', 'metas', 'projetos', 'pilares', 'treinos', 'bibliotecaExercicios', 'gruposMusculares', 'diarioTreinos', 'registroTreinos', 'avaliacoes']) {
      if (!Array.isArray(d[chaveArr])) d[chaveArr] = [];
    }
    if (!d.registroDiario || typeof d.registroDiario !== 'object' || Array.isArray(d.registroDiario)) d.registroDiario = {};
    // Avaliações antigas sem id: atribui para a exclusão por id ser segura
    for (const av of d.avaliacoes) { if (av && !av.id) av.id = uid('av'); }
    if (!d.gamificacao) d.gamificacao = {};
    if (!d.gamificacao.atributos) d.gamificacao.atributos = {};
    if (!Array.isArray(d.gamificacao.titulos)) d.gamificacao.titulos = [];
    if (!d.gamificacao.anuncios) d.gamificacao.anuncios = {};
    if (d.gamificacao.anuncios.nivel === undefined) d.gamificacao.anuncios.nivel = 1;
    if (d.gamificacao.anuncios.rank === undefined) d.gamificacao.anuncios.rank = 'E';
    if (!d.gamificacao.anuncios.quest) d.gamificacao.anuncios.quest = {};
    if (!d.gamificacao.anuncios.missoes) d.gamificacao.anuncios.missoes = {};
    if (d.settings.sistemaAtivo === undefined) d.settings.sistemaAtivo = true;
    if (d.settings.xpHabito === undefined) d.settings.xpHabito = 10;
    if (d.settings.xpQuest === undefined) d.settings.xpQuest = 50;
    if (d.settings.xpMeta === undefined) d.settings.xpMeta = 100;
    if (d.settings.xpRecompensaPrazo === undefined) d.settings.xpRecompensaPrazo = 50;
    if (d.settings.moedasRecompensaPrazo === undefined) d.settings.moedasRecompensaPrazo = 100;
    if (d.settings.xpPenalidadePrazo === undefined) d.settings.xpPenalidadePrazo = 25;
    if (d.settings.fundoImagem === undefined) d.settings.fundoImagem = '';
    if (d.settings.jogadorNome === undefined) d.settings.jogadorNome = 'JOGADOR';
    if (d.settings.jogadorAvatar === undefined) d.settings.jogadorAvatar = '⚔️';
    if (d.settings.somAtivo === undefined) d.settings.somAtivo = true;
    if (d.settings.somVolume === undefined) d.settings.somVolume = 60;
    if (d.settings.metaTreinosSemana === undefined) d.settings.metaTreinosSemana = 3;
    if (d.settings.taskForgeAtivo === undefined) d.settings.taskForgeAtivo = true;
    if (d.settings.taskForgeHora === undefined) d.settings.taskForgeHora = '08:00';
    if (d.settings.bibliotecaAtivo === undefined) d.settings.bibliotecaAtivo = true;
    if (!d.settings.bibliotecaHabito) d.settings.bibliotecaHabito = 'leituraLivros';
    if (!d.settings.bibliotecaBase || typeof d.settings.bibliotecaBase !== 'object') d.settings.bibliotecaBase = {};
    if (d.settings.teslaAtivo === undefined) d.settings.teslaAtivo = true;
    if (typeof d.settings.teslaHabito !== 'string') d.settings.teslaHabito = '';
    if (!d.settings.teslaBase || typeof d.settings.teslaBase !== 'object') d.settings.teslaBase = {};
    if (d.settings.buffAtivo === undefined) d.settings.buffAtivo = true;
    if (typeof d.settings.buffHabito !== 'string') d.settings.buffHabito = '';
    if (!d.settings.buffBase || typeof d.settings.buffBase !== 'object') d.settings.buffBase = {};
    if (!d.settings.buffResumo || typeof d.settings.buffResumo !== 'object') d.settings.buffResumo = null;
    if (!d.settings.tema) d.settings.tema = 'padrao';
    if (typeof d.settings.balancoVisto !== 'string') d.settings.balancoVisto = '';
    if (d.settings.xpTarefaCalendario === undefined) d.settings.xpTarefaCalendario = 15;
    if (!Array.isArray(d.tarefasCalendario)) d.tarefasCalendario = [];
    if (d.gamificacao.moedasBonus === undefined) d.gamificacao.moedasBonus = 0;
    if (d.gamificacao.moedasGastas === undefined) d.gamificacao.moedasGastas = 0;
    if (!d.gamificacao.baus) d.gamificacao.baus = {};
    if (!Array.isArray(d.gamificacao.premios)) d.gamificacao.premios = [];
    if (!d.gamificacao.chefao) d.gamificacao.chefao = null;
    if (!d.gamificacao.secreta) d.gamificacao.secreta = null;
    if (!d.gamificacao.visitas) d.gamificacao.visitas = {};
    if (!Array.isArray(d.gamificacao.loja)) {
      d.gamificacao.loja = [
        { id: 'loj-1', nome: 'Filme ou episódio à escolha', preco: 40 },
        { id: 'loj-2', nome: 'Lanche/troféu da semana', preco: 60 },
        { id: 'loj-3', nome: 'Sessão de jogos (1h)', preco: 80 }
      ];
    }
    for (const p of d.pilares) {
      if (p.id === 'espiritualidade' && p.nome === 'Espiritualidade') p.nome = 'Espírito';
    }
    for (const h of d.habitos) {
      if (!h.freqTipo) h.freqTipo = 'diaria';
      if (!h.freqVezes) h.freqVezes = h.freqTipo === 'diaria' ? 7 : 3;
      if (!Array.isArray(h.diasSemana)) h.diasSemana = [];
    }
    for (const m of d.metas) {
      const h = d.habitos.find(x => x.id === m.habitoId);
      if (!m.origem) m.origem = m.habitoId ? 'habito' : 'manual';
      if (!Array.isArray(m.lancamentos)) m.lancamentos = [];
      if (!m.mes) {
        if (m.mesNotion && m.mesNotion !== '2026-03') m.mes = m.mesNotion;
        else m.mes = chaveHoje().slice(0, 7);
      }
      // Migração única: alvos automáticos passam para a escala mensal (×4 para semanais).
      if (m.origem === 'habito' && h && m.qtdMetaAuto !== false) {
        m.qtdMeta = alvoMensalDoHabito(h);
        m.qtdMetaAuto = true;
      } else if (m.origem === 'manual') {
        m.qtdMetaAuto = false;
      }
      if (m.metaFinal === undefined || m.metaFinal === null) m.metaFinal = 0;
      if (!m.dataInicio) m.dataInicio = m.mes ? m.mes + '-01' : chaveHoje().slice(0, 7) + '-01';
      if (m.dataFim === undefined || m.dataFim === null) m.dataFim = '';
    }
    const base = dadosPadrao();
    if (!Array.isArray(d.gruposMusculares) || !d.gruposMusculares.length) d.gruposMusculares = base.gruposMusculares;
    if (!Array.isArray(d.diarioTreinos) || !d.diarioTreinos.length) d.diarioTreinos = base.diarioTreinos;
    if (!Array.isArray(d.bibliotecaExercicios) || !d.bibliotecaExercicios.length) d.bibliotecaExercicios = base.bibliotecaExercicios;
    for (const treino of d.treinos || []) {
      for (const ex of treino.exercicios || []) {
        if (ex.videoUrl === undefined) ex.videoUrl = '';
        if (ex.videoArquivo === undefined) ex.videoArquivo = '';
        if (ex.fotoArquivo === undefined) ex.fotoArquivo = '';
      }
    }
    for (const grupo of d.gruposMusculares || []) {
      if (grupo.imagem === undefined) grupo.imagem = '';
    }
    for (const ex of d.bibliotecaExercicios || []) {
      if (ex.treinoId === undefined) {
        const ficha = (d.treinos || []).find(t => (t.exercicios || []).some(x => x.nome === ex.nome));
        ex.treinoId = ficha ? ficha.id : '';
      }
    }
    for (const avaliacao of d.avaliacoes || []) {
      if (avaliacao.fotoPrincipal === undefined) avaliacao.fotoPrincipal = '';
      if (avaliacao.status === undefined) avaliacao.status = '';
      if (!Array.isArray(avaliacao.imagens)) avaliacao.imagens = [];
    }
  }

  /* Aviso de balanço anual: quando um ano fecha, na primeira vez que o
     RANK UP abre no ano seguinte avisa (uma vez por sessão) que o balanço
     está pronto; o card do ano mostra 🔔 até o balanço ser aberto. */
  avisarBalancoNovo() {
    if (this._balancoAvisadoSessao) return;
    const d = this.dados;
    const anoAtual = chaveHoje().slice(0, 4);
    const anos = new Set();
    for (const chave of Object.keys(d.registroDiario || {})) anos.add(chave.slice(0, 4));
    for (const m of d.metas || []) if (m.concluidaEm) anos.add(String(m.concluidaEm).slice(0, 4));
    const fechados = [...anos].filter(a => /^\d{4}$/.test(a) && a < anoAtual).sort();
    if (!fechados.length) return;
    const ultimo = fechados[fechados.length - 1];
    if (String(d.settings.balancoVisto || '') >= ultimo) return;
    this._balancoAvisadoSessao = true;
    notificar('🧾 O balanço de ' + ultimo + ' está pronto! Veja em Histórico → Balanço anual.');
  }
  async abrir() {
    const leaf = this.app.workspace.getLeaf(true);
    await leaf.setViewState({ type: VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }
  async salvar() {
    // Prazo vencido vira penalidade uma única vez, mesmo sem abrir a aba Metas
    const vencidas = avaliarPrazosMetas(this.dados);
    if (vencidas.length) {
      notificar('⏰ ' + vencidas.length + ' meta(s) com prazo vencido sem conclusão — penalidade aplicada. Abra Metas para renegociar.');
    }
    this.dados.atualizadoEm = new Date().toISOString();
    if (typeof window !== 'undefined') window._rhDados = this.dados;
    await this.saveData(this.dados);
    this._saves++;
    if (this.dados.settings.autoBackup && this._saves % 10 === 0) await this.criarBackup('automatico', true);
    await this.sincronizarICS();
    await this.sincronizarTaskForge();
    try { await this.sincronizarBiblioteca(); } catch (e) { console.warn('RANK UP: Biblioteca no salvar:', e); }
    try { await this.sincronizarTesla(); } catch (e) { console.warn('RANK UP: Laboratório de Tesla no salvar:', e); }
    try { await this.sincronizarBuff(); } catch (e) { console.warn('RANK UP: Buff Up no salvar:', e); }
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view && typeof leaf.view.refresh === 'function') leaf.view.refresh();
    }
  }

  /* -------------------- Ponte com o Full Calendar Remastered -------------------- */
  caminhoICS() {
    return 'Rastreador de Hábitos/habitos.ics';
  }
  escaparICS(texto) {
    return String(texto == null ? '' : texto)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }
  gerarICS() {
    const d = this.dados;
    const linhas = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Oodeus//Rastreador de Habitos//PT',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Hábitos'
    ];
    const datas = Object.keys(d.registroDiario)
      .filter(chave => Object.values(d.registroDiario[chave] || {}).some(v => Number(v) > 0))
      .sort();
    for (const data of datas) {
      const compacta = data.replace(/-/g, '');
      const proximo = deslocar(data, 1).replace(/-/g, '');
      const programados = d.habitos.filter(h => h.ativo !== false && ehDiaDe(h, data));
      const feitos = programados.filter(h => Number(valorDia(d, data, h.id)) > 0);
      const total = programados.length;
      const nomes = feitos.map(h => h.nome);
      const treinos = d.registroTreinos.filter(t => t.data === data);
      const titulo = (feitos.length ? '✅ ' : '⬜ ') + feitos.length + '/' + total +
        (nomes.length ? ' · ' + nomes.join(', ') : ' · sem hábitos');
      const descricao = 'Hábitos concluídos: ' + nomes.join(', ') +
        (treinos.length ? '\nTreinos: ' + treinos.map(t => t.treino + ' (' + t.duracao + ' min, ' + t.dificuldade + ')').join('; ') : '');
      linhas.push(
        'BEGIN:VEVENT',
        'UID:habitos-' + compacta + '@rastreador-odeus',
        'DTSTAMP:' + compacta + 'T120000Z',
        'DTSTART;VALUE=DATE:' + compacta,
        'DTEND;VALUE=DATE:' + proximo,
        'SUMMARY:' + this.escaparICS(titulo),
        'DESCRIPTION:' + this.escaparICS(descricao),
        'END:VEVENT'
      );
    }
    linhas.push('END:VCALENDAR');
    return linhas.join('\r\n') + '\r\n';
  }
  /* -------------------- Ponte com o TaskForge -------------------- */
  caminhoTaskForge() {
    return taskForgeCaminho();
  }
  /* Registro rápido: um clique registra o treino de hoje E marca Calistenia */
  /* -------------------- Ponte com a Biblioteca (páginas lidas) -------------------- */
  /* A Biblioteca grava cada sessão de leitura em data.json do próprio plugin:
     { caminho, livro, paginas, antes, depois, data(ISO) }. Aqui as páginas são
     agrupadas por dia LOCAL e somadas ao hábito de leitura escolhido em
     settings.bibliotecaHabito. A base (settings.bibliotecaBase) guarda o total
     já importado por dia: importar de novo não duplica, e desfazer na
     Biblioteca (que remove a sessão) desconta aqui também. Dias que saíram
     da lista pelo limite de 500 sessões (anteriores à sessão mais antiga)
     não são descontados. */
  caminhoBiblioteca() {
    return '.obsidian/plugins/biblioteca-odeus/data.json';
  }
  /* Uma passada do observador: lê o data.json da Biblioteca e, se o conteúdo
     mudou desde a última leitura, importa na hora. O data.json fica numa
     pasta oculta (.obsidian), então o cofre não dispara evento de mudança
     nele como no TaskForge — daí a verificação periódica em vez de evento. */
  async verificarBiblioteca() {
    let texto = '';
    try { texto = await this.app.vault.adapter.read(this.caminhoBiblioteca()); } catch (e) { return 0; }
    if (this._bibUltimoTexto === undefined) { this._bibUltimoTexto = texto; return 0; }
    if (texto === this._bibUltimoTexto) return 0;
    this._bibUltimoTexto = texto;
    return await this.sincronizarBiblioteca();
  }
  registrarObservadorBiblioteca() {
    this.verificarBiblioteca();
    // 15s: arquivo minúsculo e leitura local — custo desprezível.
    this.registerInterval(setInterval(() => { this.verificarBiblioteca(); }, 15000));
  }
  async sincronizarBiblioteca() {
    const d = this.dados;
    if (d.settings.bibliotecaAtivo === false) return 0;
    if (this._bibSincronizando) return 0;
    this._bibSincronizando = true;
    try {
      let texto = '';
      try { texto = await this.app.vault.adapter.read(this.caminhoBiblioteca()); } catch (e) { return 0; }
      // Guarda o que foi lido: o observador periódico compara com isto e só
      // sincroniza quando a Biblioteca realmente mudar algo.
      this._bibUltimoTexto = texto;
      let sessoes = [];
      try {
        const obj = JSON.parse(texto);
        sessoes = Array.isArray(obj && obj.sessoes) ? obj.sessoes : [];
      } catch (e) { return 0; }
      const totais = {};
      for (const s of sessoes) {
        const paginas = Number(s && s.paginas) || 0;
        const quando = s && s.data ? new Date(s.data) : null;
        if (!paginas || !quando || isNaN(quando.getTime())) continue;
        const dia = chaveHoje(quando);
        totais[dia] = (totais[dia] || 0) + paginas;
      }
      const habito = this.habitoBiblioteca(d);
      if (!habito) return 0;
      const habitoId = habito.id;
      const base = d.settings.bibliotecaBase && typeof d.settings.bibliotecaBase === 'object'
        ? d.settings.bibliotecaBase : {};
      let mudou = false;
      let importadas = 0;
      for (const [dia, total] of Object.entries(totais)) {
        const importado = Number(base[dia]) || 0;
        const delta = total - importado;
        if (!delta) continue;
        if (!d.registroDiario[dia]) d.registroDiario[dia] = {};
        const atual = Number(d.registroDiario[dia][habitoId]) || 0;
        const novo = Math.max(0, atual + delta);
        base[dia] = total;
        mudou = true;
        if (novo === atual) continue;
        d.registroDiario[dia][habitoId] = novo;
        this.incrementarTarefa(habitoId, novo - atual);
        if (delta > 0) importadas += delta;
      }
      // Dias que sumiram da lista (todas as sessões desfeitas) também são
      // reconciliados: sem isso, desfazer tudo na Biblioteca deixava as
      // páginas importadas para trás. Só dias anteriores à sessão mais antiga
      // ficam protegidos (podem ter saído pelo limite de 500 sessões).
      const datasSessoes = sessoes
        .map(s => (s && s.data) ? chaveHoje(new Date(s.data)) : '')
        .filter(Boolean)
        .sort();
      const corte = datasSessoes[0] || '';
      for (const dia of Object.keys(base)) {
        if (totais[dia] !== undefined) continue;
        if (corte && dia < corte) continue;
        const importado = Number(base[dia]) || 0;
        delete base[dia];
        mudou = true;
        if (!importado) continue;
        if (!d.registroDiario[dia]) d.registroDiario[dia] = {};
        const atual = Number(d.registroDiario[dia][habitoId]) || 0;
        const novo = Math.max(0, atual - importado);
        if (novo === atual) continue;
        d.registroDiario[dia][habitoId] = novo;
        this.incrementarTarefa(habitoId, novo - atual);
      }
      if (mudou) {
        d.settings.bibliotecaBase = base;
        d.atualizadoEm = new Date().toISOString();
        if (typeof window !== 'undefined') window._rhDados = d;
        await this.saveData(d);
        await this.verificarSistema();
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          if (leaf.view && typeof leaf.view.refresh === 'function') leaf.view.refresh();
        }
      }
      return importadas;
    } finally {
      this._bibSincronizando = false;
    }
  }
  /* -------------------- Ponte com o Laboratório de Tesla (aulas) -------------------- */
  /* O Laboratório guarda as aulas em data.json com vista (assistida),
     dataConclusao (AAAA-MM-DD, carimbada ao marcar) e cursoId via módulo.
     Aqui cada aula assistida COM data vira +1 no hábito de estudos do dia.
     Mesma lógica da Biblioteca: base por dia (settings.teslaBase) torna a
     importação idempotente; desmarcar uma aula desconta; aulas importadas
     das notas sem data ficam de fora (não dá pra saber o dia). */
  caminhoTesla() {
    return '.obsidian/plugins/laboratorio-tesla/data.json';
  }
  habitoTesla(d) {
    // id configurado manda; se não existir mais, cai no nome
    const porId = d.settings.teslaHabito
      ? (d.habitos || []).find(h => h.id === d.settings.teslaHabito) : null;
    if (porId) return porId;
    return (d.habitos || []).find(h => /estudos? e aprend/i.test(h.nome || '')) || null;
  }
  habitoBiblioteca(d) {
    const porId = d.settings.bibliotecaHabito
      ? (d.habitos || []).find(h => h.id === d.settings.bibliotecaHabito) : null;
    if (porId) return porId;
    return (d.habitos || []).find(h => /leitura|livro/i.test(h.nome || '')) || null;
  }
  async verificarTesla() {
    let texto = '';
    try { texto = await this.app.vault.adapter.read(this.caminhoTesla()); } catch (e) { return 0; }
    if (this._teslaUltimoTexto === undefined) { this._teslaUltimoTexto = texto; return 0; }
    if (texto === this._teslaUltimoTexto) return 0;
    this._teslaUltimoTexto = texto;
    return await this.sincronizarTesla();
  }
  registrarObservadorTesla() {
    this.verificarTesla();
    // 15s: arquivo local pequeno; o Laboratório grava a cada ação
    this.registerInterval(setInterval(() => { this.verificarTesla(); }, 15000));
  }
  async sincronizarTesla() {
    const d = this.dados;
    if (d.settings.teslaAtivo === false) return 0;
    if (this._teslaSincronizando) return 0;
    this._teslaSincronizando = true;
    try {
      let texto = '';
      try { texto = await this.app.vault.adapter.read(this.caminhoTesla()); } catch (e) { return 0; }
      this._teslaUltimoTexto = texto;
      let aulas = [];
      try {
        const obj = JSON.parse(texto);
        aulas = Array.isArray(obj && obj.aulas) ? obj.aulas : [];
      } catch (e) { return 0; }
      const habito = this.habitoTesla(d);
      if (!habito) return 0;
      // aulas assistidas com data, agrupadas por dia
      const totais = {};
      for (const a of aulas) {
        if (!a || !a.vista || !a.dataConclusao) continue;
        const dia = String(a.dataConclusao).slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) continue;
        totais[dia] = (totais[dia] || 0) + 1;
      }
      const base = d.settings.teslaBase && typeof d.settings.teslaBase === 'object' ? d.settings.teslaBase : {};
      let mudou = false;
      let importadas = 0;
      // União dos dias: aula desmarcada/remarcada pode zerar um dia inteiro,
      // e o crédito já importado precisa ser descontado (reconciliação).
      const dias = new Set([...Object.keys(totais), ...Object.keys(base)]);
      for (const dia of dias) {
        const total = Number(totais[dia]) || 0;
        const importado = Number(base[dia]) || 0;
        const delta = total - importado;
        if (!delta) continue;
        if (!d.registroDiario[dia]) d.registroDiario[dia] = {};
        const atual = Number(d.registroDiario[dia][habito.id]) || 0;
        const novo = Math.max(0, atual + delta);
        if (total === 0) delete base[dia]; else base[dia] = total;
        mudou = true;
        if (novo === atual) continue;
        d.registroDiario[dia][habito.id] = novo;
        this.incrementarTarefa(habito.id, novo - atual);
        if (delta > 0) importadas += delta;
      }
      if (mudou) {
        d.settings.teslaBase = base;
        d.atualizadoEm = new Date().toISOString();
        if (typeof window !== 'undefined') window._rhDados = d;
        await this.saveData(d);
        await this.verificarSistema();
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          if (leaf.view && typeof leaf.view.refresh === 'function') leaf.view.refresh();
        }
      }
      return importadas;
    } finally {
      this._teslaSincronizando = false;
    }
  }
  /* -------------------- Ponte com o Buff Up (dieta) -------------------- */
  /* O Buff Up é a fonte das refeições (data.json próprio, registros por dia).
     Aqui as CALORIAS lançadas somam no hábito de dieta do mesmo dia (o valor
     do hábito = kcal do dia; a meta diária dele deve ser a meta de calorias,
     ex.: 2000). A base por dia guarda as kcal já importadas: importar de novo
     não duplica e editar/apagar refeição lá reconcilia aqui. O resumo de hoje
     (totais + metas do Buff Up) fica em settings.buffResumo para o card da
     aba Treinos, sem o RANK UP guardar outra cópia das refeições. */
  caminhoBuff() {
    return '.obsidian/plugins/dieta-odeus/data.json';
  }
  habitoBuff(d) {
    const porId = d.settings.buffHabito
      ? (d.habitos || []).find(h => h.id === d.settings.buffHabito) : null;
    if (porId) return porId;
    return (d.habitos || []).find(h => /dieta|alimenta/i.test(h.nome || '')) || null;
  }
  async verificarBuff() {
    let texto = '';
    try { texto = await this.app.vault.adapter.read(this.caminhoBuff()); } catch (e) { return 0; }
    if (this._buffUltimoTexto === undefined) { this._buffUltimoTexto = texto; return 0; }
    if (texto === this._buffUltimoTexto) return 0;
    this._buffUltimoTexto = texto;
    return await this.sincronizarBuff();
  }
  registrarObservadorBuff() {
    this.verificarBuff();
    this.registerInterval(setInterval(() => { this.verificarBuff(); }, 15000));
  }
  async sincronizarBuff() {
    const d = this.dados;
    if (d.settings.buffAtivo === false) return 0;
    if (this._buffSincronizando) return 0;
    this._buffSincronizando = true;
    try {
      let texto = '';
      try { texto = await this.app.vault.adapter.read(this.caminhoBuff()); } catch (e) { return 0; }
      this._buffUltimoTexto = texto;
      let obj = null;
      try { obj = JSON.parse(texto); } catch (e) { return 0; }
      const registros = (obj && obj.registros && typeof obj.registros === 'object' && !Array.isArray(obj.registros))
        ? obj.registros : {};
      const metasBuff = (obj && obj.metas && typeof obj.metas === 'object') ? obj.metas : {};
      const numeroBuff = v => {
        const n = Number(v);
        return isNaN(n) ? 0 : n;
      };
      const hoje = chaveHoje();
      const entradasHoje = Array.isArray(registros[hoje]) ? registros[hoje] : [];
      const resumo = {
        data: hoje,
        entradas: entradasHoje.length,
        calorias: Math.round(entradasHoje.reduce((s, e) => s + numeroBuff(e && e.calorias), 0)),
        proteina: Math.round(entradasHoje.reduce((s, e) => s + numeroBuff(e && e.proteina), 0) * 10) / 10,
        carboidrato: Math.round(entradasHoje.reduce((s, e) => s + numeroBuff(e && e.carboidrato), 0) * 10) / 10,
        gordura: Math.round(entradasHoje.reduce((s, e) => s + numeroBuff(e && e.gordura), 0) * 10) / 10,
        metas: {
          calorias: numeroBuff(metasBuff.calorias),
          proteina: numeroBuff(metasBuff.proteina),
          carboidrato: numeroBuff(metasBuff.carboidrato),
          gordura: numeroBuff(metasBuff.gordura)
        }
      };
      let mudouResumo = JSON.stringify(d.settings.buffResumo || null) !== JSON.stringify(resumo);
      const totais = {};
      for (const [dia, lista] of Object.entries(registros)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Array.isArray(lista)) continue;
        totais[dia] = Math.round(lista.reduce((s, e) => s + numeroBuff(e && e.calorias), 0));
      }
      const habito = this.habitoBuff(d);
      const base = (d.settings.buffBase && typeof d.settings.buffBase === 'object') ? d.settings.buffBase : {};
      let mudou = false;
      let importadas = 0;
      if (habito) {
        const dias = new Set([...Object.keys(totais), ...Object.keys(base)]);
        for (const dia of dias) {
          const total = Number(totais[dia]) || 0;
          const importado = Number(base[dia]) || 0;
          const delta = total - importado;
          if (!delta) continue;
          if (!d.registroDiario[dia]) d.registroDiario[dia] = {};
          const atual = Number(d.registroDiario[dia][habito.id]) || 0;
          const novo = Math.max(0, atual + delta);
          if (total === 0) delete base[dia]; else base[dia] = total;
          mudou = true;
          if (novo === atual) continue;
          d.registroDiario[dia][habito.id] = novo;
          this.incrementarTarefa(habito.id, novo - atual);
          if (delta > 0) importadas += delta;
        }
        if (mudou) d.settings.buffBase = base;
      }
      if (mudou || mudouResumo) {
        d.settings.buffResumo = resumo;
        d.atualizadoEm = new Date().toISOString();
        if (typeof window !== 'undefined') window._rhDados = d;
        await this.saveData(d);
        await this.verificarSistema();
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          if (leaf.view && typeof leaf.view.refresh === 'function') leaf.view.refresh();
        }
      }
      return importadas;
    } finally {
      this._buffSincronizando = false;
    }
  }
  async registrarTreinoHoje() {
    const d = this.dados;
    const hoje = chaveHoje();
    if ((d.registroTreinos || []).some(r => r.data === hoje)) {
      notificar('Treino de hoje já registrado ✅');
      this.refresh();
      return false;
    }
    const treino = (d.treinos || [])[0];
    const registro = {
      id: uid('reg'), data: hoje, treino: treino ? treino.id : 'A',
      duracao: 60, dificuldade: 'Moderado', observacao: 'Registro rápido (Portão de Treino)'
    };
    d.registroTreinos = d.registroTreinos || [];
    d.registroTreinos.push(registro);
    if (treino) {
      treino.qtdTreinos = (Number(treino.qtdTreinos) || 0) + 1;
      if (!treino.ultimoTreino || hoje > treino.ultimoTreino) treino.ultimoTreino = hoje;
    }
    // AUTOMAÇÃO: marca o hábito Calistenia junto, sem precisar marcar depois
    if (!d.registroDiario[hoje]) d.registroDiario[hoje] = {};
    const habito = (d.habitos || []).find(h => h.id === 'calistenia');
    const anterior = Number(d.registroDiario[hoje].calistenia) || 0;
    const passo = Math.max(1, Number(habito && habito.metaDiaria) || 1);
    d.registroDiario[hoje].calistenia = Math.max(anterior, passo);
    this.incrementarTarefa('calistenia', Math.max(0, passo - anterior));
    chefaoTreino(d);
    await this.salvar();
    await this.verificarSistema();
    notificar('⚔️ Treino registrado + Calistenia marcada em ' + hoje);
    this.refresh();
    return true;
  }
  async sincronizarTaskForge() {
    const d = this.dados;
    if (d.settings.taskForgeAtivo === false) return false;
    if (this._tfSincronizando) return false; // evita eco: salvar() chama de novo
    this._tfSincronizando = true;
    try {
      const caminho = this.caminhoTaskForge();
      let conteudoAntigo = '';
      try { conteudoAntigo = await this.app.vault.adapter.read(caminho); } catch (e) { /* ainda não existe */ }
      // Ida e volta: marcações feitas no TaskForge viram registros no plugin
      // (puladas quando os dados acabaram de ser redefinidos — senão o arquivo
      // antigo reimportaria as marcações e o reset pareceria não ter feito nada)
      let mudou = false;
      const pularImportacao = this._tfPularImportacao === true;
      this._tfPularImportacao = false;
      // Base de comparação: última escrita do plugin nesta sessão OU a
      // persistida no data.json (settings.taskForgeBase) — esta sobrevive a
      // fechar/abrir o Obsidian. Sem base nenhuma (1ª vez após atualizar):
      // base vazia, ou seja, todo [x] do arquivo que ainda não está no plugin
      // é marcação feita no TaskForge — INCLUSIVE com o Obsidian fechado —
      // e deve ser importado (antes era pulado e o arquivo sobrescrito,
      // perdendo as marcações offline). O laço abaixo ignora o que já está
      // registrado (valorAtual > 0), então o eco continua barrado.
      const mapaAtual = mapaMarcacoesTaskForge(conteudoAntigo);
      let mapaBase;
      if (this._tfUltimoConteudo !== undefined && this._tfUltimoConteudo !== null) {
        mapaBase = mapaMarcacoesTaskForge(this._tfUltimoConteudo);
      } else if (d.settings && d.settings.taskForgeBase && typeof d.settings.taskForgeBase === 'object') {
        mapaBase = d.settings.taskForgeBase;
      } else {
        mapaBase = {};
      }
      const concluidas = pularImportacao ? [] : conclusoesNovasDeMapas(mapaAtual, mapaBase);
      for (const c of concluidas) {
        const habito = (d.habitos || []).find(h => h.id === c.habitoId);
        if (!habito) continue;
        const valorAtual = Number(valorDia(d, c.data, habito.id)) || 0;
        if (valorAtual > 0) continue;
        if (!d.registroDiario[c.data]) d.registroDiario[c.data] = {};
        const valor = Number(habito.metaDiaria) || 1;
        d.registroDiario[c.data][habito.id] = valor;
        this.incrementarTarefa(habito.id, valor);
        mudou = true;
      }
      if (mudou) {
        // salva sem reentrar na sincronização (saveData direto, como o salvar)
        d.atualizadoEm = new Date().toISOString();
        if (typeof window !== 'undefined') window._rhDados = d;
        await this.saveData(d);
        await this.verificarSistema();
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          if (leaf.view && typeof leaf.view.refresh === 'function') leaf.view.refresh();
        }
      }
      const conteudo = montarTaskForge(d, chaveHoje(), d.settings.taskForgeHora);
      if (conteudo !== conteudoAntigo) {
        try { await this.app.vault.createFolder('TaskNotes'); } catch (e) { /* já existe */ }
        try { await this.app.vault.createFolder('TaskNotes/Tasks'); } catch (e) { /* já existe */ }
        if (this.app.vault.getAbstractFileByPath(caminho)) {
          await this.app.vault.adapter.write(caminho, conteudo);
        } else {
          await this.app.vault.create(caminho, conteudo);
        }
      }
      // Guarda o que escrevemos: na próxima passada, só o que mudar no arquivo
      // (fora destes bytes) conta como marcação feita no app. A base também é
      // persistida no data.json para a comparação sobreviver ao próximo
      // fechamento/abertura do Obsidian (marcações offline importam na volta).
      this._tfUltimoConteudo = conteudo;
      const mapaGerado = mapaMarcacoesTaskForge(conteudo);
      const baseNova = {};
      for (const chave of Object.keys(mapaGerado)) if (mapaGerado[chave]) baseNova[chave] = true;
      if (JSON.stringify(baseNova) !== JSON.stringify(d.settings.taskForgeBase || {})) {
        d.settings.taskForgeBase = baseNova;
        d.atualizadoEm = new Date().toISOString();
        if (typeof window !== 'undefined') window._rhDados = d;
        await this.saveData(d);
      }
      return mudou;
    } catch (e) {
      console.warn('Falha ao sincronizar com TaskForge:', e);
      return false;
    } finally {
      this._tfSincronizando = false;
    }
  }
  registrarObservadorTaskForge() {
    this.registerEvent(this.app.vault.on('modify', arquivo => {
      if (!arquivo || arquivo.path !== this.caminhoTaskForge()) return;
      if (this._tfSincronizando) return;
      clearTimeout(this._tfTimer);
      this._tfTimer = setTimeout(() => this.sincronizarTaskForge(), 900);
    }));
  }
  async sincronizarICS() {
    try {
      const pasta = 'Rastreador de Hábitos';
      try { await this.app.vault.createFolder(pasta); } catch (e) { /* já existe */ }
      const caminho = this.caminhoICS();
      const conteudo = this.gerarICS();
      if (this.app.vault.getAbstractFileByPath(caminho)) {
        await this.app.vault.adapter.write(caminho, conteudo);
      } else {
        await this.app.vault.create(caminho, conteudo);
      }
      if (this.apiFCR && Date.now() - (this._ultimaRecarga || 0) > 30000) {
        this._ultimaRecarga = Date.now();
        this.apiFCR.revalidateRemoteCalendars(true);
      }
      return true;
    } catch (e) {
      return false;
    }
  }
  /* Puxa as tarefas do Full Calendar Remastered para a gamificação.
     Guarda só o necessário (id/título/data/conclusão) no data.json. */
  async sincronizarTarefasCalendario(foco) {
    const d = this.dados;
    if (!this.apiFCR || !this.apiFCR.getEvents) {
      try {
        await this.app.vault.adapter.write('_rankup-debug-calendario.json',
          JSON.stringify({ quando: new Date().toISOString(), api: false,
            motivo: 'apiFCR nulo — withToken falhou no load ou plugin do calendário não respondeu',
            fcToken: !!d.settings.fcToken }, null, 2));
      } catch (e) { /* não impede */ }
      return 0;
    }
    try {
      // Janela centralizada na data navegada: 1 ano antes a 2 anos depois.
      // Como o foco é sempre a data que o usuário está vendo, a janela se
      // move com ele — nunca expira, sem acumular milhares de entradas inúteis.
      const hoje = foco || chaveHoje();
      const inicio = deslocar(hoje, -365);
      const fim = deslocar(hoje, 730);
      const filtro = {
        dateRange: { startMillis: new Date(inicio + 'T00:00:00').getTime(), endMillis: new Date(fim + 'T23:59:59').getTime() },
        isTask: true
      };
      let bruto = this.apiFCR.getEvents(filtro, []);
      if (!bruto) bruto = this.apiFCR.getEvents(filtro);
      const eventos = Array.isArray(bruto) ? bruto
        : (bruto && Array.isArray(bruto.eventos)) ? bruto.eventos
        : (bruto && Array.isArray(bruto.events)) ? bruto.events : [];
      // Diagnóstico: grava o que a API devolveu para investigar se nada aparecer
      try {
        const amostra = Array.isArray(bruto) ? bruto.slice(0, 10) : bruto;
        await this.app.vault.adapter.write('_rankup-debug-calendario.json',
          JSON.stringify({ quando: new Date().toISOString(), api: !!this.apiFCR,
            tipo: Array.isArray(bruto) ? 'array' : typeof bruto,
            total: Array.isArray(bruto) ? bruto.length : null,
            amostra }, null, 2));
      } catch (e) { /* não impede a sincronização */ }
      const lista = [];
      const vistos = new Set();
      for (const ev of eventos) {
        // o Full Calendar devolve: { title, date, rawEvent: { event: { rrule, ... } } }
        const e = (ev && ev.rawEvent && ev.rawEvent.event) ? ev.rawEvent.event
          : (ev && ev.event) ? ev.event : ev;
        const titulo = String((e && e.title) || (ev && ev.title) || (e && e.summary) || '').trim();
        if (!titulo) continue;
        const rrule = String((e && e.rrule) || '');
        const base = String((e && (e.startDate || e.date)) || (ev && ev.date) || '').slice(0, 10);
        const datas = rrule
          ? expandirRecorrenciaTaskForge({ event: e }, inicio, fim)
          : [base];
        for (const data of datas) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) continue;
          let concluida = !!(e && (e.completed === true || e.isCompleted === true || e.completionDate || e.completedAt));
          if (e && typeof e.completed === 'string' && e.completed) concluida = true;
          const id = String((e && (e.uid || e.id)) || (titulo + '-' + data)) + '|' + data;
          if (vistos.has(id)) continue;
          vistos.add(id);
          lista.push({ id, nome: titulo, data, concluida });
        }
      }
      const anteriores = d.tarefasCalendario || [];
      const porId = new Map(anteriores.map(t => [t.id, t]));
      let novasConclusoes = 0;
      for (const t of lista) {
        const ant = porId.get(t.id);
        if (t.concluida && (!ant || !ant.concluida)) novasConclusoes++;
      }
      d.tarefasCalendario = lista;
      // XP e moedas são derivados de xpTotal() — não somamos moedas aqui
      // para não contabilizar duas vezes. Só avisamos quantas concluídas entraram.
      await this.saveData(d);
      return novasConclusoes;
    } catch (e) {
      console.warn('Falha ao ler tarefas do Full Calendar:', e);
      return 0;
    }
  }
  obterPublicAPI() {
    const plugins = (this.app.plugins && this.app.plugins.plugins) || {};
    const fc = plugins['full-calendar-remastered'] || plugins['full-calendar'];
    return fc && fc.api ? fc.api : null;
  }
  async conectarFCR() {
    const publicApi = this.obterPublicAPI();
    if (!publicApi) {
      notificar('Full Calendar Remastered não está ativo. Habilite o plugin e tente de novo.');
      return false;
    }
    let token = this.dados.settings.fcToken;
    if (!token) {
      token = await publicApi.requestAccess('rastreador-odeus',
        'Mostrar os hábitos do Rastreador no seu calendário e atualizar a fonte ICS.',
        ['events:read', 'providers:read', 'providers:write', 'settings:read', 'settings:write', 'ui:open-calendar', 'ui:change-view']);
      if (!token) {
        notificar('Autorização não concedida.');
        return false;
      }
      this.dados.settings.fcToken = token;
      await this.saveData(this.dados);
    }
    try {
      this.apiFCR = publicApi.withToken(token);
    } catch (e) {
      notificar('Falha ao usar o token do calendário: ' + e.message);
      return false;
    }
    if (!this.apiFCR) {
      notificar('Token inválido. Apague fcToken em Ajustes e reconecte.');
      return false;
    }
    try {
      const fontes = this.apiFCR.getCalendarSources() || [];
      const idFonte = this.dados.settings.calendarioFonteId;
      const nomeFonte = this.dados.settings.calendarioFonteNome;
      const existe = fontes.some(f => f.id === idFonte || f.name === nomeFonte);
      if (!existe) {
        const cfg = this.apiFCR.getSettings();
        const lista = JSON.parse(JSON.stringify(cfg.calendarSources || []));
        lista.push({
          type: 'ical',
          id: idFonte,
          name: nomeFonte,
          url: this.caminhoICS(),
          color: '#e0714f',
          display: 'block'
        });
        await this.apiFCR.updateSettings({ calendarSources: lista }, { save: true });
        notificar('Fonte "Hábitos" criada no Full Calendar.');
      }
      await this.sincronizarICS();
      this.apiFCR.revalidateRemoteCalendars(true);
      return true;
    } catch (e) {
      notificar('Falha ao conectar: ' + e.message);
      return false;
    }
  }
  async abrirCalendario() {
    if (!this.apiFCR) {
      const ok = await this.conectarFCR();
      if (!ok) return;
    }
    try {
      await this.apiFCR.changeView('dayGridMonth');
      await this.apiFCR.openCalendar();
    } catch (e) {
      notificar('Não foi possível abrir o calendário: ' + e.message);
    }
  }
  async abrirNotaCalendario() {
    const caminho = 'Rastreador de Hábitos/Calendário de Hábitos.md';
    const conteudo = [
      '---',
      'tipo: calendario',
      'tags: [rastreador, calendario]',
      '---',
      '',
      '# Calendário de Hábitos',
      '',
      '```fc-calendar',
      'view: dayGridMonth',
      'height: 520px',
      'calendars:',
      '  - "' + this.dados.settings.calendarioFonteNome + '"',
      '```',
      ''
    ].join('\n');
    let arquivo = this.app.vault.getAbstractFileByPath(caminho);
    if (!arquivo) {
      try { await this.app.vault.createFolder('Rastreador de Hábitos'); } catch (e) { /* já existe */ }
      arquivo = await this.app.vault.create(caminho, conteudo);
    }
    await this.app.workspace.getLeaf(true).openFile(arquivo);
  }
  async verificarSistema() {
    const d = this.dados;
    if (d.settings.sistemaAtivo === false || !d.gamificacao) return;
    const g = d.gamificacao;
    if (!g.visitas) g.visitas = {};
    if (!g.baus) g.baus = {};
    if (!g.premios) g.premios = [];
    const xp = xpTotal(d);
    const prog = progressoNivel(xp);
    const rank = rankDeNivel(prog.nivel);
    const linhas = [];
    let som = null;
    const nivelAntigo = g.anuncios.nivel || 1;
    if (prog.nivel > nivelAntigo) {
      const rankAntigo = rankDeNivel(nivelAntigo);
      linhas.push('LEVELUP! Você alcançou o nível ' + prog.nivel + '.');
      if (rank.letra !== rankAntigo.letra) {
        linhas.push('RANK UP! ' + rankAntigo.letra + ' → ' + rank.letra + ' — ' + rank.nome + '.');
        som = 'rankup';
      }
      linhas.push('Você recebeu ' + (pontosGanhos(prog.nivel) - pontosGanhos(nivelAntigo)) + ' ponto(s) de atributo. Distribua no seu Status.');
      g.anuncios.nivel = prog.nivel;
      g.anuncios.rank = rank.letra;
      mostrarLevelUp(prog.nivel, rank);
      som = som || 'levelup';
    }
    const hoje = chaveHoje();
    if (questDoDia(d, hoje).completa && !g.anuncios.quest[hoje]) {
      linhas.push('QUEST DIÁRIA COMPLETA! Bônus de ' + (Number(d.settings.xpQuest) || 50) + ' XP confirmado. O BAÚ está liberado na aba Hoje.');
      g.anuncios.quest[hoje] = true;
      som = som || 'quest';
    }
    const novos = avaliarTitulos(d);
    for (const t of novos) {
      g.titulos.push({ id: t.id, data: hoje });
      linhas.push('TÍTULO DESBLOQUEADO — ' + t.icone + ' ' + t.nome + ': ' + t.desc + '.');
      som = som || 'titulo';
    }
    if (!g.anuncios.missoes) g.anuncios.missoes = {};
    for (const p of (d.projetos || [])) {
      if (missaoConcluida(d, p) && !g.anuncios.missoes[p.id]) {
        g.anuncios.missoes[p.id] = true;
        linhas.push('MISSÃO CONCLUÍDA — ' + p.nome + '! +' + xpMissao(d, p) + ' XP (rank ' + rankMissao(d, p).letra + ').');
        som = som || 'titulo';
      }
    }
    // Chefão semanal: derrubado = recompensa; avaliação de virada de semana
    const chef = chefaoDaSemana(d);
    if (!chef.derrotado && xpSemana(d) >= chef.hpMax) {
      chef.derrotado = true;
      const premio = 50;
      g.moedasBonus = (Number(g.moedasBonus) || 0) + premio;
      linhas.push('CHEFÃO DERROTADO — ' + chef.nome + ' caiu! +' + premio + ' 🪙 de recompensa.');
      som = 'vitoria';
    }
    // Missão secreta
    const ms = checarMissaoSecreta(d);
    if (ms) {
      linhas.push('MISSÃO SECRETA CONCLUÍDA — ' + ms.icone + ' ' + ms.desc + '! +25 🪙.');
      som = som || 'secreta';
    }
    // Rank de Treino subiu/caiu? (anuncia uma vez por degrau; 1ª vez só registra)
    // Guardado por NOME (sem letras: E/D/C... são do rank global do XP).
    // Valores antigos em letra (v1.14.0/1.14.1) são migrados na leitura.
    const rtAgora = rankTreino(d);
    const idxNovo = RANKS_TREINO.indexOf(rtAgora.atual);
    const nomeSalvo = ({ E: 'Iniciante', D: 'Aprendiz', C: 'Lutador', B: 'Guerreiro', A: 'Mestre', S: 'Lenda', '👑': 'Monarca' })[g.treinoRank] || g.treinoRank;
    const idxAntigo = RANKS_TREINO.findIndex(r => r.nome === nomeSalvo);
    if (g.treinoRank === undefined || g.treinoRank === null) {
      g.treinoRank = rtAgora.atual.nome;
    } else if (idxNovo > idxAntigo) {
      linhas.push('🏅 RANK DE TREINO SUBIU! Você é ' + rtAgora.atual.icone + ' ' + rtAgora.atual.nome +
        ' (' + rtAgora.semanas + ' semanas efetivas de calistenia). Bônus de XP do rank: +' + (Number(rtAgora.atual.xp) - Number(RANKS_TREINO[idxAntigo] && RANKS_TREINO[idxAntigo].xp) || 0) + ' XP.');
      som = som || 'rankup';
      g.treinoRank = rtAgora.atual.nome;
    } else if (idxNovo >= 0 && idxNovo < idxAntigo) {
      linhas.push('⚠️ RANK DE TREINO CAIU para ' + rtAgora.atual.icone + ' ' + rtAgora.atual.nome +
        '. Semana(s) sem bater a meta descontaram 4 semanas efetivas cada — o título desce degrau por degrau conforme o vacilo. Você perdeu ' + (Number(RANKS_TREINO[idxAntigo] && RANKS_TREINO[idxAntigo].xp) - Number(rtAgora.atual.xp) || 0) + ' XP de bônus do rank.');
      g.treinoRank = rtAgora.atual.nome;
    } else if (idxAntigo >= 0) {
      g.treinoRank = rtAgora.atual.nome; // normaliza letra antiga -> nome, sem anunciar
    }
    // Relatório semanal (domingo)
    if (new Date().getDay() === 0 && g.anuncios.relatorio !== hoje) {
      g.anuncios.relatorio = hoje;
      const chefRel = semanaCorrida(d);
      linhas.push('RELATÓRIO SEMANAL — XP da semana: ' + xpSemana(d) +
        ' · Nível ' + prog.nivel + ' (' + rank.nome + ') · Melhor sequência: ' + maxSequencia(d) +
        ' · Chefão: ' + (chefRel.derrotado ? 'derrotado ✓' : chefRel.dano + '/' + chefRel.hpMax + ' HP') +
        ' · 🪙 saldo: ' + moedas(d) + '.');
      if (linhas.length === 1) { // só o relatório: abre no modal de relatório
        await this.salvar();
        tocarSom('titulo');
        new RelatorioSemanalModal(this.app, linhas).open();
        return;
      }
    }
    if (linhas.length) {
      await this.salvar();
      tocarSom(som || 'quest');
      new SistemaModal(this.app, linhas).open();
    }
  }
  incrementarTarefa(habitoId, mudanca) {
    if (!mudanca) return;
    const tarefa = this.dados.tarefas.find(t => t.habitoId === habitoId);
    if (tarefa) tarefa.quantidade = Math.max(0, (Number(tarefa.quantidade) || 0) + mudanca);
  }
  async alternar(habitoId, data, valorPadrao) {
    if (!this.dados.registroDiario[data]) this.dados.registroDiario[data] = {};
    const atual = Number(this.dados.registroDiario[data][habitoId]) || 0;
    const novo = atual ? 0 : (Number(valorPadrao) || 1);
    this.dados.registroDiario[data][habitoId] = novo;
    this.incrementarTarefa(habitoId, novo - atual);
    await this.salvar();
    await this.verificarSistema();
  }
  async ajustar(habitoId, data, delta) {
    if (!this.dados.registroDiario[data]) this.dados.registroDiario[data] = {};
    const atual = Number(this.dados.registroDiario[data][habitoId]) || 0;
    const novo = Math.max(0, atual + delta);
    this.dados.registroDiario[data][habitoId] = novo;
    this.incrementarTarefa(habitoId, novo - atual);
    await this.salvar();
    await this.verificarSistema();
  }
  async ajustarPara(habitoId, data, valor) {
    if (!this.dados.registroDiario[data]) this.dados.registroDiario[data] = {};
    const atual = Number(this.dados.registroDiario[data][habitoId]) || 0;
    const novo = Math.max(0, Number(valor) || 0);
    this.dados.registroDiario[data][habitoId] = novo;
    this.incrementarTarefa(habitoId, novo - atual);
    await this.salvar();
    await this.verificarSistema();
  }
  async criarBackup(motivo, silencioso) {
    try {
      const diretorio = (this.manifest.dir || '') + '/backups';
      try { await this.app.vault.adapter.mkdir(diretorio); } catch (e) { /* já existe */ }
      const agora = new Date();
      const carimbo = chaveHoje(agora) + '-' + String(agora.getHours()).padStart(2, '0') + String(agora.getMinutes()).padStart(2, '0') + String(agora.getSeconds()).padStart(2, '0');
      await this.app.vault.adapter.write(diretorio + '/backup-' + carimbo + '.json', JSON.stringify(this.dados, null, 2));
      const lista = await this.app.vault.adapter.list(diretorio);
      const arquivos = lista.files.filter(f => /backup-.*\.json$/.test(f)).sort();
      const limite = this.dados.settings.maxBackups || 8;
      for (const arquivo of arquivos.slice(0, Math.max(0, arquivos.length - limite))) {
        await this.app.vault.adapter.remove(arquivo);
      }
      if (!silencioso) notificar('Backup criado: backup-' + carimbo + '.json');
    } catch (e) {
      notificar('Falha ao criar backup: ' + e.message);
    }
  }
  async anexarArquivo(tipo, alvo, chave, aoConcluir) {
    const input = document.createElement('input');
    input.type = 'file';
    // 'capa' aceita imagem e vídeo (o formato decide a pasta e o elemento)
    input.accept = tipo === 'foto' ? 'image/*,.gif,.webp,.avif,.svg'
      : tipo === 'capa' ? 'image/*,.gif,.webp,.avif,.svg,video/mp4,video/webm,video/quicktime'
      : 'video/*';
    input.addEventListener('change', async () => {
      const arquivo = input.files && input.files[0];
      if (!arquivo) return;
      let nome = arquivo.name.replace(/[\\/:*?"<>|]/g, '-');
      const ehVideo = tipo === 'video' || (tipo === 'capa' && ehVideoCapa(nome));
      const pasta = ehVideo ? 'Mídias/Vídeos' : 'Mídias/Imagens';
      try { await this.app.vault.createFolder(pasta); } catch (e) { /* já existe */ }
      let caminho = pasta + '/' + nome;
      if (this.app.vault.getAbstractFileByPath(caminho)) {
        const extensao = nome.match(/\.[^.]+$/);
        const base = nome.replace(/\.[^.]+$/, '');
        nome = base + '-' + Date.now() + (extensao ? extensao[0] : '');
        caminho = pasta + '/' + nome;
      }
      try {
        const buffer = await arquivo.arrayBuffer();
        await this.app.vault.adapter.writeBinary(caminho, buffer);
        alvo[chave] = nome;
        await this.salvar();
        notificar('Anexado: ' + nome);
        if (typeof aoConcluir === 'function') aoConcluir(nome);
      } catch (e) {
        notificar('Falha ao anexar: ' + e.message);
      }
    });
    input.click();
  }
  recursoMidia(nome, tipo) {
    if (!nome) return '';
    const pasta = tipo === 'foto' ? 'Mídias/Imagens' : 'Mídias/Vídeos';
    return this.app.vault.adapter.getResourcePath(pasta + '/' + nome);
  }
  exportarJSON() {
    const json = JSON.stringify(this.dados, null, 2);
    navigator.clipboard.writeText(json).then(
      () => notificar('JSON copiado para a área de transferência'),
      () => notificar('Não foi possível copiar; use Criar backup')
    );
  }
  importarJSON() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', async () => {
      const arquivo = input.files && input.files[0];
      if (!arquivo) return;
      try {
        const texto = await arquivo.text();
        const obj = JSON.parse(texto);
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('o arquivo não é um objeto de dados do RANK UP');
        const novos = mesclar(dadosPadrao(), obj);
        for (const chaveArr of ['habitos', 'tarefas', 'metas', 'projetos', 'pilares', 'treinos', 'bibliotecaExercicios', 'registroTreinos', 'avaliacoes']) {
          if (!Array.isArray(novos[chaveArr])) throw new Error('campo "' + chaveArr + '" inválido');
        }
        if (!novos.registroDiario || typeof novos.registroDiario !== 'object' || Array.isArray(novos.registroDiario)) {
          throw new Error('campo "registroDiario" inválido');
        }
        await this.criarBackup('antes-importar', true);
        this.dados = novos;
        this.migrar();
        await this.salvar();
        notificar('JSON importado com sucesso');
      } catch (e) {
        notificar('JSON inválido: ' + e.message);
      }
    });
    input.click();
  }
  async exportarNota(data) {
    const d = this.dados;
    const pasta = 'Rastreador de Hábitos';
    try { await this.app.vault.createFolder(pasta); } catch (e) { /* já existe */ }
    let caminho = pasta + '/' + data + ' — Rastreador.md';
    let i = 2;
    while (this.app.vault.getAbstractFileByPath(caminho)) {
      caminho = pasta + '/' + data + ' — Rastreador ' + i + '.md';
      i++;
    }
    const linhas = [
      '---',
      'tipo: rastreador',
      'data: ' + data,
      'tags: [rastreador, habitos]',
      '---',
      '',
      '# Rastreador — ' + formatar(data, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      '',
      '## Hábitos do dia',
      ''
    ];
    for (const p of d.pilares) {
      const habs = d.habitos.filter(h => h.pilar === p.id);
      linhas.push('### ' + (p.icone || ICONE_PILAR[p.id] || '⭐') + ' ' + p.nome);
      for (const h of habs) linhas.push('- ' + (valorDia(d, data, h.id) ? '[x]' : '[ ]') + ' ' + h.nome + (h.tipo === 'contador' ? ' (' + (valorDia(d, data, h.id) || 0) + ')' : ''));
      linhas.push('');
    }
    linhas.push('## Pilares');
    for (const p of d.pilares) {
      const calc = calcPilar(d, p);
      const status = statusPilar(calc.pct, d.settings);
      linhas.push('- ' + p.nome + ': ' + calc.pct + '% — ' + status.texto);
    }
    linhas.push('', '## Treinos registrados', '');
    for (const r of d.registroTreinos.filter(r => r.data === data)) {
      linhas.push('- ' + r.treino + ' · ' + r.duracao + ' min · ' + r.dificuldade + (r.observacao ? ' — ' + r.observacao : ''));
    }
    await this.app.vault.create(caminho, linhas.join('\n'));
    notificar('Nota criada: ' + caminho);
  }
}

module.exports = RastreadorPlugin;
