/* Synthetic fixture — operational inventory. All data is fictional. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.FIX_INVENTARIO = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
    meta: {
      rotulo: 'Synthetic demonstration data — unrelated to real operations.',
      horasPorPessoaDia: 8,
      diasUteisHorizonte: 10
    },
    blocos: [
      { id: 'B1', nome: 'Block A — Receiving' },
      { id: 'B2', nome: 'Block B — Verification' },
      { id: 'B3', nome: 'Block C — Dispatch' }
    ],
    solicitacoes: [
      { id: 'S-001', blocoId: 'B1', tipo: 'Internal stock transfer', itens: 40, esforcoHoras: 6, janelaDia: 1, status: 'rascunho',
        checklist: [{ texto: 'Confirm destination locations', feito: false }, { texto: 'Separate material by batch', feito: false }, { texto: 'Record stock deduction', feito: false }] },
      { id: 'S-002', blocoId: 'B1', tipo: 'Replenishment', itens: 25, esforcoHoras: 4, janelaDia: 1, status: 'rascunho',
        checklist: [{ texto: 'Check source stock balance', feito: false }, { texto: 'Separate material by batch', feito: false }] },
      { id: 'S-003', blocoId: 'B2', tipo: 'Cycle count', itens: 120, esforcoHoras: 8, janelaDia: 2, status: 'rascunho',
        checklist: [{ texto: 'Generate count list', feito: false }, { texto: 'Conduct blind count by location', feito: false }, { texto: 'Investigate discrepancies', feito: false }, { texto: 'Approve adjustment', feito: false }] },
      { id: 'S-004', blocoId: 'B2', tipo: 'Rolling inventory count', itens: 60, esforcoHoras: 5, janelaDia: 3, status: 'rascunho',
        checklist: [{ texto: 'Generate count list', feito: false }, { texto: 'Conduct blind count by location', feito: false }] },
      { id: 'S-005', blocoId: 'B3', tipo: 'Order dispatch', itens: 90, esforcoHoras: 7, janelaDia: 3, status: 'rascunho',
        checklist: [{ texto: 'Verify order items', feito: false }, { texto: 'Consolidate shipment', feito: false }, { texto: 'Issue confirmation', feito: false }] },
      { id: 'S-006', blocoId: 'B3', tipo: 'Return to stock', itens: 15, esforcoHoras: 2, janelaDia: null, status: 'rascunho',
        checklist: [{ texto: 'Inspect item condition', feito: false }, { texto: 'Set return location', feito: false }] }
    ],
    checklistPadraoPlanejamento: [
      'Confirm planned day and capacity',
      'Validate estimated effort'
    ]
  };
});
