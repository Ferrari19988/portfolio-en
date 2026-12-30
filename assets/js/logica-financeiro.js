/* Pure financial management logic — no DOM, testable in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.LogicaFinanceiro = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function totalDre(no) {
    if (!no) return 0;
    if (no.tipo === 'linha') return no.valor;
    return no.filhos.reduce(function (acc, f) { return acc + totalDre(f); }, 0);
  }

  function encontrarGrupo(no, id) {
    if (!no) return null;
    if (no.id === id) return no;
    if (no.filhos) {
      for (var i = 0; i < no.filhos.length; i++) {
        var achou = encontrarGrupo(no.filhos[i], id);
        if (achou) return achou;
      }
    }
    return null;
  }

  function indicadores(raiz) {
    function t(id) {
      var g = encontrarGrupo(raiz, id);
      return g ? totalDre(g) : 0;
    }
    var receitaBruta = t('receita-bruta');
    var deducoes = t('deducoes');
    var custos = t('custos');
    var despesas = t('despesas');
    var receitaLiquida = receitaBruta - deducoes;
    var lucroBruto = receitaLiquida - custos;
    var resultado = lucroBruto - despesas;
    return {
      receitaBruta: receitaBruta,
      deducoes: deducoes,
      receitaLiquida: receitaLiquida,
      custos: custos,
      lucroBruto: lucroBruto,
      despesas: despesas,
      resultadoOperacional: resultado,
      margemOperacional: receitaBruta > 0 ? resultado / receitaBruta : null
    };
  }

  /* Reconciliation: groups with 'totalDeclarado' match the sum of their children,
     and derived subtotals are consistent with each other. */
  function conciliarDre(raiz) {
    var divergencias = [];
    function percorrer(no, caminho) {
      if (no.tipo !== 'grupo') return;
      if (typeof no.totalDeclarado === 'number') {
        var soma = totalDre(no);
        if (soma !== no.totalDeclarado) {
          divergencias.push(caminho + ': calculated ' + soma + ' ≠ declared ' + no.totalDeclarado);
        }
      }
      (no.filhos || []).forEach(function (f) { percorrer(f, caminho + ' > ' + f.nome); });
    }
    percorrer(raiz, raiz.nome);
    var ind = indicadores(raiz);
    if (ind.receitaLiquida !== ind.receitaBruta - ind.deducoes) divergencias.push('Net revenue is inconsistent.');
    if (ind.lucroBruto !== ind.receitaLiquida - ind.custos) divergencias.push('Gross profit is inconsistent.');
    if (ind.resultadoOperacional !== ind.lucroBruto - ind.despesas) divergencias.push('Operating profit is inconsistent.');
    return { ok: divergencias.length === 0, divergencias: divergencias, indicadores: ind };
  }

  function filtrarUnidade(linhas, unidadeId) {
    return linhas.filter(function (l) { return l.unidade === unidadeId; });
  }

  function filtrarMeses(linhas, mesInicio, mesFim) {
    return linhas.filter(function (l) {
      return (!mesInicio || l.mes >= mesInicio) && (!mesFim || l.mes <= mesFim);
    });
  }

  function resumoFluxo(linhas) {
    var ordenadas = linhas.slice().sort(function (a, b) { return a.mes < b.mes ? -1 : a.mes > b.mes ? 1 : 0; });
    var acumulado = 0;
    var linhasComSaldo = ordenadas.map(function (l) {
      var saldo = l.entradas - l.saidas;
      acumulado += saldo;
      return { mes: l.mes, unidade: l.unidade, entradas: l.entradas, saidas: l.saidas, saldo: saldo, saldoAcumulado: acumulado };
    });
    var totalEntradas = ordenadas.reduce(function (a, l) { return a + l.entradas; }, 0);
    var totalSaidas = ordenadas.reduce(function (a, l) { return a + l.saidas; }, 0);
    return {
      linhas: linhasComSaldo,
      totalEntradas: totalEntradas,
      totalSaidas: totalSaidas,
      saldoPeriodo: totalEntradas - totalSaidas,
      saldoFinalAcumulado: acumulado
    };
  }

  /* Cash flow reconciliation: final cumulative balance = sum of monthly balances;
     period total = sum of monthly line items. */
  function conciliarFluxo(linhas) {
    var r = resumoFluxo(linhas);
    var somaSaldos = r.linhas.reduce(function (a, l) { return a + l.saldo; }, 0);
    var divergencias = [];
    if (r.saldoFinalAcumulado !== somaSaldos) divergencias.push('Cumulative balance differs from the sum of monthly balances.');
    if (r.saldoPeriodo !== r.totalEntradas - r.totalSaidas) divergencias.push('Period balance is inconsistent.');
    var somaEntradasSaidas = r.linhas.reduce(function (a, l) { return a + l.entradas + l.saidas; }, 0);
    if (r.totalEntradas + r.totalSaidas !== somaEntradasSaidas) divergencias.push('Totals do not match monthly line items.');
    return { ok: divergencias.length === 0, divergencias: divergencias, resumo: r };
  }

  return {
    totalDre: totalDre,
    encontrarGrupo: encontrarGrupo,
    indicadores: indicadores,
    conciliarDre: conciliarDre,
    filtrarUnidade: filtrarUnidade,
    filtrarMeses: filtrarMeses,
    resumoFluxo: resumoFluxo,
    conciliarFluxo: conciliarFluxo
  };
});
