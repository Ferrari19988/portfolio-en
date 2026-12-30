/* Synthetic fixture — financial management. Fictional scenarios, units and amounts. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.FIX_FINANCEIRO = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function drePara(receitas, deducoes, custos, despesas) {
    return {
      id: 'raiz', tipo: 'grupo', nome: 'P&L — ' + 'period summary', filhos: [
        { id: 'receita-bruta', tipo: 'grupo', nome: 'Gross operating revenue', filhos: receitas },
        { id: 'deducoes', tipo: 'grupo', nome: 'Revenue deductions', filhos: deducoes },
        { id: 'custos', tipo: 'grupo', nome: 'Operating costs', filhos: custos },
        { id: 'despesas', tipo: 'grupo', nome: 'Operating expenses', filhos: [
          { id: 'despesas-comerciais', tipo: 'grupo', nome: 'Sales', filhos: despesas.comerciais },
          { id: 'despesas-administrativas', tipo: 'grupo', nome: 'Administrative', filhos: despesas.administrativas }
        ] }
      ]
    };
  }

  function linha(id, nome, valor) { return { id: id, tipo: 'linha', nome: nome, valor: valor }; }

  return {
    meta: {
      rotulo: 'Fictional scenario, unit and amounts — for demonstration only.',
      moeda: 'BRL'
    },
    cenarios: [
      { id: 'base', nome: 'Base scenario (fictional)' },
      { id: 'otimizado', nome: 'Optimised scenario (fictional)' }
    ],
    unidades: [
      { id: 'A', nome: 'Demo Unit A' },
      { id: 'B', nome: 'Demo Unit B' }
    ],
    dre: {
      base: drePara(
        [ linha('rv-produtos', 'Product sales', 320000), linha('rv-servicos', 'Services revenue', 95000) ],
        [ linha('rd-impostos', 'Sales taxes', 41500), linha('rd-devolucoes', 'Returns and allowances', 3500) ],
        [ linha('c-insumos', 'Supplies and materials', 128000), linha('c-servicos-terceiros', 'Third-party services', 46000), linha('c-logistica', 'Logistics', 23000) ],
        { comerciais: [ linha('dc-equipe', 'Sales team', 38000), linha('dc-marketing', 'Marketing', 16500) ],
          administrativas: [ linha('da-equipe', 'Administrative team', 52000), linha('da-ocupacao', 'Occupancy and utilities', 21000), linha('da-sistemas', 'Systems', 12000) ] }
      ),
      otimizado: drePara(
        [ linha('rv-produtos', 'Product sales', 338000), linha('rv-servicos', 'Services revenue', 104000) ],
        [ linha('rd-impostos', 'Sales taxes', 44200), linha('rd-devolucoes', 'Returns and allowances', 3800) ],
        [ linha('c-insumos', 'Supplies and materials', 121000), linha('c-servicos-terceiros', 'Third-party services', 44000), linha('c-logistica', 'Logistics', 21500) ],
        { comerciais: [ linha('dc-equipe', 'Sales team', 38000), linha('dc-marketing', 'Marketing', 15200) ],
          administrativas: [ linha('da-equipe', 'Administrative team', 52000), linha('da-ocupacao', 'Occupancy and utilities', 20500), linha('da-sistemas', 'Systems', 12000) ] }
      )
    },
    fluxo: [
      { mes: '2026-01', unidade: 'A', entradas: 78000, saidas: 64500 },
      { mes: '2026-02', unidade: 'A', entradas: 82000, saidas: 68900 },
      { mes: '2026-03', unidade: 'A', entradas: 91500, saidas: 71200 },
      { mes: '2026-04', unidade: 'A', entradas: 74000, saidas: 63800 },
      { mes: '2026-05', unidade: 'A', entradas: 88300, saidas: 70100 },
      { mes: '2026-06', unidade: 'A', entradas: 96000, saidas: 75400 },
      { mes: '2026-01', unidade: 'B', entradas: 52000, saidas: 47300 },
      { mes: '2026-02', unidade: 'B', entradas: 49500, saidas: 51200 },
      { mes: '2026-03', unidade: 'B', entradas: 61000, saidas: 50800 },
      { mes: '2026-04', unidade: 'B', entradas: 57000, saidas: 46400 },
      { mes: '2026-05', unidade: 'B', entradas: 63200, saidas: 52900 },
      { mes: '2026-06', unidade: 'B', entradas: 68900, saidas: 55600 }
    ]
  };
});
