(function () {
  'use strict';
  const presets = {
    orders: [600, 8, 3, 60, 60, 8400, 600],
    inventory: [120, 30, 15, 55, 50, 4400, 300],
    finance: [24, 180, 90, 85, 50, 9000, 500]
  };

  function estimate([volume, before, after, rate, share, upfront, monthly]) {
    const hours = volume * (before - after) / 60;
    // Extra work is a cost in full. Only realizable freed time counts as savings.
    const benefit = hours * rate * (hours > 0 ? share / 100 : 1);
    const cost = upfront + 12 * monthly;
    const net = 12 * benefit - cost;
    const perTask = (before - after) / 60 * rate * (share / 100);
    const threshold = cost > 0 && perTask > 0 ? Math.ceil(cost / (12 * perTask) - 1e-9) : null;
    return {
      hours, benefit, cost, net, threshold,
      roi: cost ? 100 * net / cost : null,
      months: benefit > monthly ? upfront / (benefit - monthly) : null
    };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { presets, estimate };
    return;
  }

  const $ = id => document.getElementById(id);
  const en = document.documentElement.lang === 'en';
  const locale = en ? 'en-US' : 'pt-BR';
  const fmt = new Intl.NumberFormat(locale, {maximumFractionDigits:1});
  const money = new Intl.NumberFormat(locale, {style:'currency',currency:'BRL',maximumFractionDigits:2,minimumFractionDigits:0});
  const inputs = Array.from(document.querySelectorAll('#roi input'));
  const result = $('projection');
  const dash = '—';
  function render() {
    const valid = inputs.every(el => el.value !== '' && el.validity.valid);
    $('invalid').hidden = valid;
    result.hidden = !valid;
    if (!valid) return;
    const r = estimate(inputs.map(el => el.valueAsNumber));
    $('hours').textContent = fmt.format(r.hours) + ' h';
    $('benefit').textContent = money.format(r.benefit);
    $('cost').textContent = money.format(r.cost);
    $('net').textContent = money.format(r.net);
    $('percent').textContent = r.roi === null ? dash : fmt.format(r.roi) + '%';
    $('threshold').textContent = r.threshold === null ? dash : fmt.format(r.threshold);
    $('payback').textContent = r.months === null ? (en ? 'No payback' : 'Sem retorno') :
      fmt.format(r.months) + (en ? ' mo.' : r.months === 1 ? ' mês' : ' meses');
    result.dataset.loss = String(r.net < 0);
  }
  function reset() {
    const key = $('scenario').value;
    inputs.forEach((el, i) => { el.value = presets[key][i]; });
    $('minimum').textContent = (en ?
      {orders:'Break-even orders/month',inventory:'Break-even counts/month',finance:'Break-even reports/month'} :
      {orders:'Mínimo de pedidos/mês',inventory:'Mínimo de contagens/mês',finance:'Mínimo de relatórios/mês'})[key];
    $('unit').textContent = (en ?
      {orders:'Orders per month',inventory:'Counts per month',finance:'Reports per month'} :
      {orders:'Pedidos por mês',inventory:'Contagens por mês',finance:'Relatórios por mês'})[key];
    $('sourceProject').href = {orders:'#p03',inventory:'#p01',finance:'#p02'}[key];
    render();
  }
  $('scenario').addEventListener('change', reset);
  $('resetROI').addEventListener('click', reset);
  inputs.forEach(el => el.addEventListener('input', render));
  reset();

  // A self-contained example of a single validation rule in the order pilot.
  const count = $('sizeCount');
  function checkOrder() {
    const pairs = Array.from(document.querySelectorAll('#sizes b')).reduce((sum, el) => sum + Number(el.textContent), 0);
    $('observed').textContent = String(pairs);
    $('pack').dataset.match = String(pairs === 12);
    $('decision').textContent = pairs === 12
      ? (en ? 'Ready for human review' : 'Pronto para revisão humana')
      : (en ? 'On hold · check size 37' : 'Bloqueado · confira o tamanho 37');
    $('correct').textContent = pairs === 12
      ? (en ? 'Reset example' : 'Reiniciar exemplo')
      : (en ? 'Correct to 3 pairs' : 'Corrigir para 3 pares');
  }
  $('correct').addEventListener('click', () => {
    count.textContent = count.textContent === '3' ? '2' : '3';
    checkOrder();
  });
  checkOrder();
}());
