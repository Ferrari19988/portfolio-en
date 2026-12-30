(function () {
  'use strict';
  const en = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  const t = (pt, english) => en ? english : pt;
  const tickets = [
    { name:'Lia', channel:'WhatsApp', subject:t('Cobrança em dobro','Duplicate charge'),
      message:t('Fiz uma compra ontem e apareceram duas cobranças de R$ 89. Podem conferir?', 'I made one purchase yesterday but I see two charges of BRL 89. Can you check?'),
      team:t('Financeiro','Billing'), reason:t('Há duas transações com o mesmo valor. O financeiro precisa validar os registros antes de autorizar um estorno.', 'Two transactions have the same amount. Billing needs to verify both records before authorizing a refund.'),
      reply:t('Lia, encaminhei as duas transações para conferência. Vamos atualizar você por aqui.', 'Lia, I’ve sent both transactions to our billing team for review. We’ll follow up here.') },
    { name:'Tom', channel:'Email', subject:t('Segunda via da nota','Invoice copy'),
      message:t('Onde encontro o PDF da minha nota fiscal?', 'Where can I download my invoice?'),
      reason:t('A nota já está disponível na conta. A orientação pode ser enviada no primeiro contato.', 'The invoice is already in the account. You can answer this in one interaction.'),
      reply:t('Tom, abra Meus pedidos, escolha a compra e clique em Baixar nota fiscal.', 'Tom, open My orders, select your purchase and click Download invoice.') },
    { name:'Eva', channel:'Chat', subject:t('Cancelar assinatura','Cancel membership'),
      message:t('Quero cancelar minha assinatura antes da próxima cobrança.', 'I want to cancel before my next billing date.'),
      team:t('Assinaturas','Subscriptions'), reason:t('O time de assinaturas precisa validar a titularidade e a data de renovação. A solicitação fica registrada no protocolo.', 'The subscriptions team must verify ownership and the renewal date. The request stays on the ticket.'),
      reply:t('Eva, registrei seu pedido de cancelamento. A equipe vai confirmar a data de encerramento por aqui.', 'Eva, I’ve recorded your cancellation request. The team will confirm the end date here.') },
    { name:'Rui', channel:'WhatsApp', subject:t('Prazo de entrega','Delivery date'),
      message:t('Meu pedido já saiu? Quando chega?', 'Has my order shipped? When will it arrive?'),
      reason:t('O rastreio indica que o pedido está em trânsito, com entrega prevista para sexta.', 'The tracking record shows the order is in transit and due Friday.'),
      reply:t('Rui, seu pedido está a caminho. A previsão de entrega é sexta-feira.', 'Rui, your order is on the way. Delivery is expected on Friday.') }
  ];
  function deskStats(decisions) {
    const resolved = decisions.filter(value => value === 'resolved').length;
    const routed = decisions.filter(value => value === 'routed').length;
    const handled = resolved + routed;
    return {resolved, routed, open:decisions.length - handled,
      rate:handled ? Math.round(100 * resolved / handled) + '%' : '—'};
  }
  const contacts = [
    [1,'Ana','clients','yes'], [2,'Beto','clients','out'], [3,'Carla','leads','unknown'],
    [4,'Davi','clients','yes'], [1,'Ana','clients','yes'], [5,'Elis','leads','yes'],
    [6,'Fred','leads','yes'], [7,'Gui','clients','unknown'], [8,'Iza','clients','yes']
  ];
  function audience(segment, records = contacts) {
    const blocked = new Set(records.filter(row => row[3] === 'out').map(row => row[0]));
    const seen = new Set();
    return records.filter(row => segment === 'all' || row[2] === segment).map(([id,name,group,consent]) => {
      const status = blocked.has(id) ? 'out' : consent !== 'yes' ? 'unknown' : seen.has(id) ? 'duplicate' : 'ok';
      if (status === 'ok') seen.add(id);
      return {id,name,group,status};
    });
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = {deskStats, audience};
    return;
  }
  const $ = id => document.getElementById(id);
  function make(tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  const decisions = tickets.map(() => null);
  let active = 0;
  const ticketLabels = {resolved:t('Resolvido','Resolved'), routed:t('Encaminhado','Escalated')};
  const queue = tickets.map((ticket,i) => {
    const button = make('button','');
    button.type = 'button';
    button.append(make('span',ticket.name[0],'face'),make('strong',ticket.subject),make('small',''));
    button.onclick = () => { active = i; drawDesk(); };
    $('queue').append(button);
    return button;
  });
  function drawDesk() {
    const stats = deskStats(decisions);
    for (const key of ['open','routed','resolved','rate']) $('desk-'+key).textContent = stats[key];
    queue.forEach((button,i) => {
      button.setAttribute('aria-pressed',String(active === i));
      button.lastChild.textContent = tickets[i].channel + ' · ' + (ticketLabels[decisions[i]] || t('Em aberto','Open'));
    });
    const ticket = tickets[active], done = decisions[active];
    $('caseName').textContent = ticket.name + '   ·   ' + ticket.channel + '   /   #' + (2041 + active);
    $('caseBody').textContent = ticket.message;
    $('reason').textContent = ticket.reason;
    const team = ticket.team || t('Supervisão','Supervision');
    $('response').textContent = done === 'routed' && !ticket.team ?
      t('Estou conferindo seu caso com a supervisão.','I’m checking this with my supervisor.') : ticket.reply;
    $('escalate').hidden = !!done || !!ticket.team;
    $('routeTicket').hidden = !!done;
    $('routeTicket').textContent = ticket.team ? t('Encaminhar para ','Escalate to ') + ticket.team : t('Responder e resolver','Reply and resolve');
    $('nextTicket').hidden = !done || !stats.open;
    $('outcome').textContent = done ? (done === 'routed' ? t('Encaminhado para ','Escalated to ') + team : t('Resolvido no primeiro contato','Resolved on first contact')) : '';
    if (!stats.open) $('outcome').textContent += t(' · Fila concluída',' · Queue complete');
    $('replyLabel').textContent = done ? t('Resposta simulada','Simulated reply') : t('Resposta sugerida','Suggested reply');
  }
  function record(action) {
    if (decisions[active]) return;
    decisions[active] = action;
    drawDesk();
    ($('nextTicket').hidden ? $('deskReset') : $('nextTicket')).focus({preventScroll:true});
  }
  $('routeTicket').onclick = () => record(tickets[active].team ? 'routed' : 'resolved');
  $('escalate').onclick = () => record('routed');
  $('nextTicket').onclick = () => {
    active = decisions.findIndex(value => !value);
    drawDesk();
    queue[active].scrollIntoView({block:'nearest',inline:'nearest'});
    $('routeTicket').focus({preventScroll:true});
  };
  $('deskReset').onclick = () => { decisions.fill(null); active = 0; drawDesk(); };
  drawDesk();

  const statuses = {ok:t('Elegível','Eligible'), out:t('Descadastro','Opted out'),
    unknown:t('Sem consentimento','No consent'), duplicate:t('Duplicado','Duplicate')};
  const groups = {clients:t('Clientes','Customers'), leads:'Leads'};
  const controls = [$('segment'),$('sender'),$('template')];
  let stage = 'editing';
  function drawMessaging() {
    const list = audience($('segment').value);
    const eligible = list.filter(row => row.status === 'ok');
    const sent = stage === 'done';
    $('records').textContent = list.length;
    $('allowed').textContent = eligible.length;
    $('blocked').textContent = list.length - eligible.length;
    $('audience').replaceChildren(...list.map(row => {
      const tr = document.createElement('tr');
      const name = make('td', row.name);
      name.append(make('small',groups[row.group]));
      const status = make('td','');
      status.append(make('span',sent && row.status === 'ok' ? t('Simulado','Simulated') : statuses[row.status],
        row.status === 'ok' ? 'valid' : 'excluded'));
      tr.append(name,status);
      return tr;
    }));
    const sender = $('sender').selectedOptions[0].textContent;
    $('fromAccount').textContent = sender;
    const person = eligible[0]?.name;
    $('previewText').textContent = !person ? t('Sem destinatários','No recipients') :
      $('template').value === 'event' ?
        t('Olá, '+person+'! Quer participar da nossa oficina gratuita na quinta? Responda SIM para reservar uma vaga.',
          'Hi '+person+'! Interested in our free workshop on Thursday? Reply YES to reserve a spot.') :
        t('Olá, '+person+'! Nosso catálogo de inverno está disponível. Quer receber uma cópia?',
          'Hi '+person+'! Our winter catalog is ready. Would you like a copy?');
    $('review').hidden = stage !== 'editing';
    $('review').disabled = !eligible.length;
    $('simulate').hidden = stage !== 'review';
    $('edit').hidden = stage !== 'review';
    controls.forEach(control => { control.disabled = sent; });
    $('delivery').textContent = sent ?
      t('Simulação concluída. ','Simulation complete. ') + eligible.length + t(' contatos incluídos e ',' contacts included and ') +
        (list.length - eligible.length) + t(' registros excluídos. Nenhuma mensagem enviada.',' records excluded. No messages sent.') :
      stage === 'review' ? sender + ' · ' + eligible.map(row => row.name).join(', ') : '';
  }
  function edit() { stage = 'editing'; drawMessaging(); }
  controls.forEach(control => control.addEventListener('change',edit));
  $('review').onclick = () => { stage = 'review'; drawMessaging(); $('simulate').focus({preventScroll:true}); };
  $('edit').onclick = () => { edit(); $('segment').focus(); };
  $('simulate').onclick = () => {
    if (stage !== 'review') return;
    stage = 'done'; drawMessaging(); $('messagingReset').focus({preventScroll:true});
  };
  $('messagingReset').onclick = () => { controls.forEach(control => { control.selectedIndex = 0; }); edit(); };
  drawMessaging();
}());
