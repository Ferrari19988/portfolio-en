/* UI layer — native DOM via createElement/textContent, no innerHTML or inline handlers. */
(function () {
  'use strict';

  var FIX_INV = window.FIX_INVENTARIO;
  var FIX_FIN = window.FIX_FINANCEIRO;
  var INV = window.LogicaInventario;
  var FIN = window.LogicaFinanceiro;

  function clonar(v) { return JSON.parse(JSON.stringify(v)); }

  function el(tag, attrs, filhos) {
    var nodo = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') nodo.className = attrs[k];
        else if (k === 'text') nodo.textContent = attrs[k];
        else nodo.setAttribute(k, attrs[k]);
      });
    }
    (filhos || []).forEach(function (f) { nodo.appendChild(f); });
    return nodo;
  }
  function limpar(nodo) { while (nodo.firstChild) nodo.removeChild(nodo.firstChild); }
  function fmtNum(v) { return new Intl.NumberFormat('en-GB').format(v); }
  function fmtMoeda(v) {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'BRL' }).format(v);
  }
  function fmtPct(fracao) {
    return new Intl.NumberFormat('en-GB', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(fracao);
  }
  function fmtMes(m) {
    var p = m.split('-');
    return p[1] + '/' + p[0];
  }

  /* ---------- tabs ---------- */
  var abas = [
    { botao: 'aba-projects', painel: 'painel-projects' },
    { botao: 'aba-inventario', painel: 'painel-inventario' },
    { botao: 'aba-financeiro', painel: 'painel-financeiro' },
    { botao: 'aba-sobre', painel: 'painel-sobre' }
  ];
  function selecionarAba(idBotao) {
    document.querySelector('.aviso').hidden = !['aba-inventario', 'aba-financeiro'].includes(idBotao);
    abas.forEach(function (a) {
      var ativo = a.botao === idBotao;
      document.getElementById(a.botao).setAttribute('aria-selected', ativo ? 'true' : 'false');
      document.getElementById(a.painel).hidden = !ativo;
    });
  }
  abas.forEach(function (a) {
    document.getElementById(a.botao).addEventListener('click', function () {
      selecionarAba(a.botao);
      sincronizarTabindex();
    });
  });
  function sincronizarTabindex() {
    abas.forEach(function (a) {
      var b = document.getElementById(a.botao);
      b.tabIndex = b.getAttribute('aria-selected') === 'true' ? 0 : -1;
    });
  }
  document.querySelector('.abas').addEventListener('keydown', function (e) {
    var idx = abas.findIndex(function (a) { return a.botao === document.activeElement.id; });
    if (idx < 0) return;
    var novo = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') novo = (idx + 1) % abas.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') novo = (idx - 1 + abas.length) % abas.length;
    else if (e.key === 'Home') novo = 0;
    else if (e.key === 'End') novo = abas.length - 1;
    if (novo === null) return;
    e.preventDefault();
    document.getElementById(abas[novo].botao).focus();
    selecionarAba(abas[novo].botao);
    sincronizarTabindex();
  });
  sincronizarTabindex();

  /* ---------- event log (in memory only) ---------- */
  var eventos = [];

  /* ============ DEMO 1: OPERATIONAL INVENTORY ============ */
  var invEstado = null;

  function registrar(demo, tipo, texto) {
    eventos.unshift({ quando: new Date().toISOString(), demo: demo, tipo: tipo, texto: texto });
    invRenderEventos();
  }
  function invRegistrar(tipo, texto) { registrar('inventario', tipo, texto); }

  function invResetar() {
    invEstado = {
      solicitacoes: clonar(FIX_INV.solicitacoes),
      filtro: { blocoId: 'todos', status: 'todos' },
      capacidadeDiaHoras: FIX_INV.meta.horasPorPessoaDia * 2
    };
    eventos = eventos.filter(function (e) { return e.demo !== 'inventario'; });
    document.getElementById('inv-bloco').value = 'todos';
    document.getElementById('inv-status').value = 'todos';
    registrar('inventario', 'system', 'Inventory: state reset from synthetic fixture; demo event history cleared.');
  }

  function invRenderEventos() {
    var alvo = document.getElementById('inv-eventos');
    limpar(alvo);
    alvo.appendChild(el('h3', { text: 'Event log (in memory, on this page)' }));
    var ul = el('ul', { class: 'evento-lista' });
    eventos.slice(0, 40).forEach(function (ev) {
      var hora = ev.quando.replace('T', ' ').slice(0, 19);
      ul.appendChild(el('li', null, [
        el('time', { text: hora }),
        document.createTextNode('[' + ev.tipo + '] ' + ev.texto)
      ]));
    });
    alvo.appendChild(ul);
  }

  function invRenderDimensionamento() {
    var alvo = document.getElementById('inv-dimensionamento');
    limpar(alvo);
    alvo.appendChild(el('h3', { text: 'Capacity planning by block and day' }));

    var filtroBloco = invEstado.filtro.blocoId;
    var lista = filtroBloco === 'todos' ? invEstado.solicitacoes
      : invEstado.solicitacoes.filter(function (s) { return s.blocoId === filtroBloco; });
    var linhas = INV.dimensionar(lista, invEstado.capacidadeDiaHoras, FIX_INV.blocos);
    var resumo = INV.resumo(lista, invEstado.capacidadeDiaHoras);

    var tabela = el('table');
    tabela.appendChild(el('caption', { text: 'Planned workload versus daily capacity (2 people × 8h = 16h/day) — synthetic data.' }));
    var thead = el('thead', null, [el('tr', null, [
      el('th', { text: 'Block', scope: 'col' }),
      el('th', { text: 'Day', scope: 'col', class: 'num' }),
      el('th', { text: 'Requests', scope: 'col', class: 'num' }),
      el('th', { text: 'Items', scope: 'col', class: 'num' }),
      el('th', { text: 'Workload (h)', scope: 'col', class: 'num' }),
      el('th', { text: 'Capacity (h)', scope: 'col', class: 'num' }),
      el('th', { text: 'Capacity status', scope: 'col' })
    ])]);
    var tbody = el('tbody');
    linhas.forEach(function (l) {
      tbody.appendChild(el('tr', null, [
        el('td', { text: l.bloco }),
        el('td', { text: 'D' + l.dia, class: 'num' }),
        el('td', { text: fmtNum(l.solicitacoes), class: 'num' }),
        el('td', { text: fmtNum(l.itens), class: 'num' }),
        el('td', { text: fmtNum(l.cargaHoras), class: 'num' }),
        el('td', { text: fmtNum(l.capacidadeHoras), class: 'num' }),
        el('td', { text: l.alerta ? 'Over capacity' : 'Within capacity' })
      ]));
    });
    if (linhas.length === 0) {
      tbody.appendChild(el('tr', null, [el('td', { text: 'No planned workload for the current filter.', colspan: '7' })]));
    }
    tabela.appendChild(thead); tabela.appendChild(tbody);
    alvo.appendChild(tabela);
    alvo.appendChild(el('p', {
      text: 'Total: ' + resumo.total + ' request(s), ' + resumo.totalHoras + 'h estimated, '
        + fmtNum(resumo.totalItens) + ' items, ~' + resumo.diasNecessarios + ' day(s) of capacity.',
      class: 'descricao'
    }));
  }

  function invRenderSolicitacoes() {
    var alvo = document.getElementById('inv-solicitacoes');
    limpar(alvo);
    alvo.appendChild(el('h3', { text: 'Requests and checklists' }));

    var lista = INV.filtrar(invEstado.solicitacoes, invEstado.filtro);
    var tabela = el('table', { class: 'tabela-larga' });
    tabela.appendChild(el('caption', { text: 'Guarded transitions; changes are stored in memory. Scroll horizontally within the table if needed.' }));
    tabela.appendChild(el('thead', null, [el('tr', null, [
      el('th', { text: 'ID', scope: 'col' }),
      el('th', { text: 'Type', scope: 'col' }),
      el('th', { text: 'Block', scope: 'col' }),
      el('th', { text: 'Day', scope: 'col', class: 'num' }),
      el('th', { text: 'Hours', scope: 'col', class: 'num' }),
      el('th', { text: 'Status', scope: 'col' }),
      el('th', { text: 'Checklist and actions', scope: 'col' })
    ])]));
    var tbody = el('tbody');
    lista.forEach(function (s) {
      var nomeBloco = (FIX_INV.blocos.filter(function (b) { return b.id === s.blocoId; })[0] || { nome: s.blocoId }).nome;

      var divAcoes = el('div', { class: 'acoes' });
      (INV.TRANSICOES[s.status] || []).forEach(function (destino) {
        var rotulo = destino === 'rascunho' ? 'Return to draft' : 'Mark as ' + INV.ROTULOS_STATUS[destino].toLowerCase();
        var botao = el('button', { type: 'button', text: rotulo });
        botao.addEventListener('click', function () {
          var resultado = INV.transicionar(s, destino, invEstado, invRegistrar);
          invRenderTudo();
          if (!resultado.ok) {
            alvo.insertBefore(el('p', {
              class: 'erro-guarda', role: 'alert',
              text: 'Transition blocked for ' + s.id + ': ' + resultado.motivo
            }), alvo.firstChild);
          }
        });
        divAcoes.appendChild(botao);
      });

      var pendentes = INV.checklistPendentes(s);
      var celCheck = el('td', null, [el('span', { class: 'selo', text: (s.checklist.length - pendentes) + '/' + s.checklist.length + ' checklist' })]);
      s.checklist.forEach(function (c) {
        var rotulo = el('label', { class: 'rotulo-check' });
        var caixa = document.createElement('input');
        caixa.type = 'checkbox';
        caixa.checked = c.feito;
        caixa.disabled = s.status === 'concluido';
        caixa.addEventListener('change', function () {
          c.feito = caixa.checked;
          invRegistrar('checklist', s.id + ': "' + c.texto + '" ' + (c.feito ? 'completed' : 'reopened'));
          invRenderTudo();
        });
        rotulo.appendChild(caixa);
        rotulo.appendChild(document.createTextNode(' ' + c.texto));
        celCheck.appendChild(rotulo);
      });

      tbody.appendChild(el('tr', null, [
        el('td', { text: s.id }),
        el('td', { text: s.tipo }),
        el('td', { text: nomeBloco }),
        el('td', { text: s.janelaDia == null ? '—' : 'D' + s.janelaDia, class: 'num' }),
        el('td', { text: fmtNum(s.esforcoHoras), class: 'num' }),
        el('td', null, [el('span', { class: 'selo ' + s.status, text: INV.ROTULOS_STATUS[s.status] })]),
        el('td', null, [divAcoes, celCheck])
      ]));
    });
    if (lista.length === 0) {
      tbody.appendChild(el('tr', null, [el('td', { text: 'No requests match the current filter.', colspan: '7' })]));
    }
    tabela.appendChild(tbody);
    alvo.appendChild(tabela);
  }

  function invRenderTudo() {
    invRenderDimensionamento();
    invRenderSolicitacoes();
    invRenderEventos();
  }

  function invMontar() {
    var selBloco = document.getElementById('inv-bloco');
    limpar(selBloco);
    selBloco.appendChild(el('option', { value: 'todos', text: 'All blocks' }));
    FIX_INV.blocos.forEach(function (b) { selBloco.appendChild(el('option', { value: b.id, text: b.nome })); });
    selBloco.addEventListener('change', function () {
      invEstado.filtro.blocoId = selBloco.value;
      invRegistrar('filter', 'Block: ' + selBloco.value);
      invRenderTudo();
    });
    document.getElementById('inv-status').addEventListener('change', function (e) {
      invEstado.filtro.status = e.target.value;
      invRegistrar('filter', 'Status: ' + (INV.ROTULOS_STATUS[e.target.value] || 'All'));
      invRenderTudo();
    });
    document.getElementById('inv-reset').addEventListener('click', function () {
      invResetar();
      invRenderTudo();
    });
    invResetar();
    invRenderTudo();
  }

  /* ============ DEMO 2: FINANCIAL MANAGEMENT ============ */
  var finEstado = null;

  function finRegistrar(tipo, texto) { registrar('financeiro', tipo, texto); }

  function finResetar() {
    finEstado = { cenarioId: FIX_FIN.cenarios[0].id, unidadeId: FIX_FIN.unidades[0].id };
    eventos = eventos.filter(function (e) { return e.demo !== 'financeiro'; });
    document.getElementById('fin-cenario').value = finEstado.cenarioId;
    document.getElementById('fin-unidade').value = finEstado.unidadeId;
    registrar('financeiro', 'system', 'Finance: state reset from synthetic fixture; demo event history cleared.');
  }

  function finRenderDre() {
    var alvo = document.getElementById('fin-dre');
    limpar(alvo);
    var nomeCenario = (FIX_FIN.cenarios.filter(function (c) { return c.id === finEstado.cenarioId; })[0] || {}).nome;
    alvo.appendChild(el('h3', { text: 'Hierarchical P&L — ' + nomeCenario }));

    var raiz = FIX_FIN.dre[finEstado.cenarioId];
    var tabela = el('table');
    tabela.appendChild(el('caption', { text: FIX_FIN.meta.rotulo + ' Subtotals are calculated from line items.' }));
    var tbody = el('tbody');

    function linhaTabela(nome, textoValor, classe) {
      var tr = el('tr', { class: classe || '' });
      tr.appendChild(el('td', { text: nome }));
      tr.appendChild(el('td', { text: textoValor, class: 'num' }));
      return tr;
    }
    /* The root groups heterogeneous categories (revenue, deductions, costs, expenses):
       it is not a valid accounting total and is not displayed as a summary. */
    function percorrer(no, nivel) {
      if (no.tipo === 'linha') {
        tbody.appendChild(linhaTabela('\u00a0'.repeat(nivel * 4) + no.nome, fmtMoeda(no.valor)));
      } else {
        if (no.id !== 'raiz') {
          tbody.appendChild(linhaTabela('\u00a0'.repeat(nivel * 4) + no.nome, fmtMoeda(FIN.totalDre(no)), 'subtotal'));
        }
        (no.filhos || []).forEach(function (f) { percorrer(f, nivel + 1); });
      }
    }
    (raiz.filhos || []).forEach(function (f) { percorrer(f, 0); });

    var ind = FIN.indicadores(raiz);
    tbody.appendChild(linhaTabela('Net revenue (gross − deductions)', fmtMoeda(ind.receitaLiquida), 'subtotal'));
    tbody.appendChild(linhaTabela('Gross profit (net revenue − costs)', fmtMoeda(ind.lucroBruto), 'subtotal'));
    tbody.appendChild(linhaTabela('Operating profit (gross profit − expenses)', fmtMoeda(ind.resultadoOperacional), 'total'));
    tbody.appendChild(linhaTabela('Operating margin', fmtPct(ind.margemOperacional), 'subtotal'));

    tabela.appendChild(tbody);
    alvo.appendChild(tabela);
  }

  function finRenderFluxo() {
    var alvo = document.getElementById('fin-fluxo');
    limpar(alvo);
    var unidade = (FIX_FIN.unidades.filter(function (u) { return u.id === finEstado.unidadeId; })[0] || {}).nome || finEstado.unidadeId;
    alvo.appendChild(el('h3', { text: 'Cash flow — ' + unidade }));

    var linhas = FIN.filtrarUnidade(FIX_FIN.fluxo, finEstado.unidadeId);
    var r = FIN.resumoFluxo(linhas);

    var tabela = el('table', { class: 'tabela-larga' });
    tabela.appendChild(el('caption', { text: FIX_FIN.meta.rotulo + ' Balance and cumulative balance are calculated from monthly line items. Scroll horizontally within the table if needed.' }));
    tabela.appendChild(el('thead', null, [el('tr', null, [
      el('th', { text: 'Month', scope: 'col' }),
      el('th', { text: 'Inflows', scope: 'col', class: 'num' }),
      el('th', { text: 'Outflows', scope: 'col', class: 'num' }),
      el('th', { text: 'Monthly balance', scope: 'col', class: 'num' }),
      el('th', { text: 'Cumulative balance', scope: 'col', class: 'num' })
    ])]));
    var tbody = el('tbody');
    r.linhas.forEach(function (l) {
      tbody.appendChild(el('tr', null, [
        el('td', { text: fmtMes(l.mes) }),
        el('td', { text: fmtMoeda(l.entradas), class: 'num' }),
        el('td', { text: fmtMoeda(l.saidas), class: 'num' }),
        el('td', { text: fmtMoeda(l.saldo), class: 'num' }),
        el('td', { text: fmtMoeda(l.saldoAcumulado), class: 'num' })
      ]));
    });
    tbody.appendChild(el('tr', { class: 'total' }, [
      el('td', { text: 'Period total' }),
      el('td', { text: fmtMoeda(r.totalEntradas), class: 'num' }),
      el('td', { text: fmtMoeda(r.totalSaidas), class: 'num' }),
      el('td', { text: fmtMoeda(r.saldoPeriodo), class: 'num' }),
      el('td', { text: fmtMoeda(r.saldoFinalAcumulado), class: 'num' })
    ]));
    tabela.appendChild(tbody);
    alvo.appendChild(tabela);
  }

  function nomeCenarioLabel(id) { return (FIX_FIN.cenarios.find(function (c) { return c.id === id; }) || {}).nome || id; }

  function finRenderConciliacao() {
    var alvo = document.getElementById('fin-conciliacao');
    limpar(alvo);
    alvo.appendChild(el('h3', { text: 'Arithmetic reconciliation' }));

    var dre = FIN.conciliarDre(FIX_FIN.dre[finEstado.cenarioId]);
    var fluxo = FIN.conciliarFluxo(FIN.filtrarUnidade(FIX_FIN.fluxo, finEstado.unidadeId));

    alvo.appendChild(el('p', null, [
      document.createTextNode('P&L (' + (nomeCenarioLabel(finEstado.cenarioId)) + '): '),
      el('span', { class: dre.ok ? 'ok' : 'falha', text: dre.ok ? 'consistent — derived subtotals match line items.' : 'inconsistent.' })
    ]));
    if (!dre.ok) dre.divergencias.forEach(function (d) { alvo.appendChild(el('p', { class: 'falha', text: d })); });

    alvo.appendChild(el('p', null, [
      document.createTextNode('Cash flow (unit ' + finEstado.unidadeId + '): '),
      el('span', { class: fluxo.ok ? 'ok' : 'falha', text: fluxo.ok ? 'consistent — cumulative balance and totals match monthly line items.' : 'inconsistent.' })
    ]));
    if (!fluxo.ok) fluxo.divergencias.forEach(function (d) { alvo.appendChild(el('p', { class: 'falha', text: d })); });

    alvo.appendChild(el('p', { class: 'descricao', text: 'Displayed totals are recalculated in the browser from fixture line items; no figures are manually hard-coded in the interface.' }));
  }

  function finRenderTudo() {
    finRenderDre();
    finRenderFluxo();
    finRenderConciliacao();
    invRenderEventos();
  }

  function finMontar() {
    var selCen = document.getElementById('fin-cenario');
    var selUni = document.getElementById('fin-unidade');
    limpar(selCen); limpar(selUni);
    FIX_FIN.cenarios.forEach(function (c) { selCen.appendChild(el('option', { value: c.id, text: c.nome })); });
    FIX_FIN.unidades.forEach(function (u) { selUni.appendChild(el('option', { value: u.id, text: u.nome })); });
    selCen.addEventListener('change', function () {
      finEstado.cenarioId = selCen.value;
      finRegistrar('filter', 'Financial scenario: ' + nomeCenarioLabel(selCen.value));
      finRenderTudo();
    });
    selUni.addEventListener('change', function () {
      finEstado.unidadeId = selUni.value;
      finRegistrar('filter', 'Cash flow unit: ' + selUni.value);
      finRenderTudo();
    });
    document.getElementById('fin-reset').addEventListener('click', function () {
      finResetar();
      finRenderTudo();
    });
    finResetar();
    finRenderTudo();
  }

  /* ---------- horizontal scrolling indicator for table panels ---------- */
  function atualizarSinalRolagem() {
    document.querySelectorAll('.cartao').forEach(function (c) {
      c.classList.toggle('rolando', c.scrollWidth > c.clientWidth + 1 && c.scrollLeft + c.clientWidth < c.scrollWidth - 1);
    });
  }
  document.querySelectorAll('.cartao').forEach(function (c) {
    c.addEventListener('scroll', atualizarSinalRolagem);
  });
  window.addEventListener('resize', atualizarSinalRolagem);

  /* ---------- initialisation ---------- */
  invMontar();
  finMontar();
  atualizarSinalRolagem();
})();
