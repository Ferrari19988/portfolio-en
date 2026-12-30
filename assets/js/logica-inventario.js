/* Pure operational inventory logic — no DOM, testable in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.LogicaInventario = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TRANSICOES = {
    rascunho: ['planejado'],
    planejado: ['em_execucao', 'rascunho'],
    em_execucao: ['concluido', 'planejado'],
    concluido: []
  };
  var ROTULOS_STATUS = {
    rascunho: 'Draft', planejado: 'Planned',
    em_execucao: 'In progress', concluido: 'Completed'
  };

  function podeTransicionar(de, para) {
    return (TRANSICOES[de] || []).indexOf(para) !== -1;
  }

  function checklistPendentes(item) {
    return (item.checklist || []).filter(function (c) { return !c.feito; }).length;
  }

  /* Guards aligned with capacity planning:
     - planned requires a block, effort estimate and planned day;
     - in progress requires daily workload within capacity for the block;
     - completed requires a fully completed checklist. */
  function avaliarGuarda(para, item, contexto) {
    switch (para) {
      case 'planejado':
        if (!item.blocoId) return { ok: false, motivo: 'Block not defined.' };
        if (!(item.esforcoHoras > 0)) return { ok: false, motivo: 'Estimated effort must be greater than zero.' };
        if (!(item.janelaDia >= 1 && item.janelaDia <= 10)) return { ok: false, motivo: 'Planned day must be between 1 and 10.' };
        return { ok: true, motivo: '' };
      case 'em_execucao': {
        if (!contexto || !Array.isArray(contexto.solicitacoes)) {
          return { ok: false, motivo: 'Missing capacity planning context: capacity and workload could not be evaluated.' };
        }
        var cap = contexto.capacidadeDiaHoras ? contexto.capacidadeDiaHoras : 0;
        var carga = cargaDoDia(contexto.solicitacoes, item.blocoId, item.janelaDia);
        if (cap <= 0) return { ok: false, motivo: 'Daily capacity not configured.' };
        if (carga > cap) {
          return { ok: false, motivo: 'Block workload on day ' + item.janelaDia + ' (' + carga + 'h) exceeds capacity (' + cap + 'h).' };
        }
        return { ok: true, motivo: '' };
      }
      case 'concluido': {
        var pend = checklistPendentes(item);
        if (pend > 0) return { ok: false, motivo: 'Incomplete checklist: ' + pend + ' pending item(s).' };
        return { ok: true, motivo: '' };
      }
      default:
        return { ok: true, motivo: '' };
    }
  }

  function transicionar(item, para, contexto, registrar) {
    if (!podeTransicionar(item.status, para)) {
      return { ok: false, motivo: 'Transition not allowed from "' + item.status + '" to "' + para + '".' };
    }
    var guarda = avaliarGuarda(para, item, contexto);
    if (!guarda.ok) return guarda;
    var anterior = item.status;
    item.status = para;
    if (typeof registrar === 'function') {
      registrar('transition', item.id + ': ' + ROTULOS_STATUS[anterior] + ' → ' + ROTULOS_STATUS[para]);
    }
    return { ok: true, motivo: '' };
  }

  function cargaDoDia(solicitacoes, blocoId, dia) {
    return solicitacoes
      .filter(function (s) { return s.blocoId === blocoId && s.janelaDia === dia && s.status !== 'rascunho'; })
      .reduce(function (acc, s) { return acc + s.esforcoHoras; }, 0);
  }

  /* Capacity planning: workload by block/day versus daily capacity. */
  function dimensionar(solicitacoes, capacidadeDiaHoras, blocos) {
    var nomeBloco = {};
    (blocos || []).forEach(function (b) { nomeBloco[b.id] = b.nome; });
    var chaves = {};
    solicitacoes.forEach(function (s) {
      if (s.janelaDia == null || s.status === 'rascunho') return;
      var k = s.blocoId + '|' + s.janelaDia;
      if (!chaves[k]) chaves[k] = { blocoId: s.blocoId, dia: s.janelaDia, cargaHoras: 0, solicitacoes: 0, itens: 0 };
      chaves[k].cargaHoras += s.esforcoHoras;
      chaves[k].solicitacoes += 1;
      chaves[k].itens += s.itens;
    });
    return Object.keys(chaves).sort().map(function (k) {
      var r = chaves[k];
      return {
        bloco: nomeBloco[r.blocoId] || r.blocoId,
        dia: r.dia,
        cargaHoras: r.cargaHoras,
        capacidadeHoras: capacidadeDiaHoras,
        itens: r.itens,
        solicitacoes: r.solicitacoes,
        alerta: r.cargaHoras > capacidadeDiaHoras
      };
    });
  }

  function resumo(solicitacoes, capacidadeDiaHoras) {
    var totalHoras = solicitacoes.reduce(function (a, s) { return a + s.esforcoHoras; }, 0);
    var totalItens = solicitacoes.reduce(function (a, s) { return a + s.itens; }, 0);
    return {
      total: solicitacoes.length,
      totalHoras: totalHoras,
      totalItens: totalItens,
      diasNecessarios: capacidadeDiaHoras > 0 ? Math.ceil(totalHoras / capacidadeDiaHoras) : null
    };
  }

  function filtrar(solicitacoes, filtro) {
    return solicitacoes.filter(function (s) {
      if (filtro.blocoId && filtro.blocoId !== 'todos' && s.blocoId !== filtro.blocoId) return false;
      if (filtro.status && filtro.status !== 'todos' && s.status !== filtro.status) return false;
      return true;
    });
  }

  return {
    TRANSICOES: TRANSICOES,
    ROTULOS_STATUS: ROTULOS_STATUS,
    podeTransicionar: podeTransicionar,
    avaliarGuarda: avaliarGuarda,
    transicionar: transicionar,
    cargaDoDia: cargaDoDia,
    checklistPendentes: checklistPendentes,
    dimensionar: dimensionar,
    resumo: resumo,
    filtrar: filtrar
  };
});
