(function () {
  'use strict';
  const en = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  const t = (pt,eng) => en ? eng : pt;
  const areas = [t('Empresarial','Corporate'), t('Tributário','Tax'), t('Trabalhista','Labor'), t('Cível','Civil')];
  const stages = [t('Qualificação','Qualification'), t('Proposta','Proposal'), t('Negociação','Negotiation'), t('Ganho','Won')];
  const owners = ['Bia Lopes','Caio Alves','Ana Vieira'];
  // Each row contains four revenue streams and one expense total, in BRL.
  const history = [
    [25000,19000,17000,11000,49000], [32000,23000,20000,13000,54000],
    [30000,20000,14000,11000,42000], [45000,24000,22000,12000,61000],
    [42000,24000,19000,11000,50000], [41000,29000,18000,12000,65000]
  ];
  function sampleDeals() {
    return [
      ['Vila Solar',0,14800,0,0], ['Estúdio Lume',3,7400,0,1], ['Vértice Log',2,9200,0,2],
      ['Orla Norte',1,26500,1,2], ['Casa Sabiá',2,11800,1,0], ['Trilha Labs',0,19500,1,1],
      ['Alto Cedro',0,32000,2,1], ['Ponte Sul',3,14500,2,2], ['Cais Design',1,8900,2,0],
      ['Serra Azul',0,18500,3,0], ['Nexo Têxtil',1,12500,3,2]
    ].map(([name,area,value,stage,owner],i) => ({id:501+i,name,area,value,stage,owner}));
  }
  const sum = values => values.reduce((a,b) => a+b,0);
  function statement(deals, period, net) {
    const amounts = history.map(row => row.slice());
    for (const deal of deals) if (deal.stage === 3) amounts[5][deal.area] += deal.value;
    const months = amounts.map((row,i) => {
      const revenue = row.slice(0,4).map(n => net ? Math.round(n*92/100) : n);
      return {i,revenue,billed:sum(revenue),expenses:row[4]};
    }).slice(-period);
    const byArea = areas.map((_,i) => sum(months.map(m => m.revenue[i])));
    const billed = sum(byArea), expenses = sum(months.map(m => m.expenses));
    return {months,byArea,billed,expenses,balance:billed-expenses};
  }
  if (typeof module !== 'undefined') module.exports = {sampleDeals,statement};
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  const currency = new Intl.NumberFormat(en ? 'en-US' : 'pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
  const money = n => currency.format(n);
  const names = en ? ['Jan','Feb','Mar','Apr','May','Jun'] : ['Jan','Fev','Mar','Abr','Mai','Jun'];
  function el(tag,text,cls) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className=cls;
    return node;
  }
  function svg(tag,attrs) {
    const node = document.createElementNS($('donut').namespaceURI,tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    return node;
  }
  let deals = sampleDeals(), net = false, month = 5;
  function plot(months) {
    const max = Math.ceil(Math.max(...months.map(m => m.billed))/40000)*40000;
    $('axis').replaceChildren();
    $('barChart').replaceChildren();
    for (let i=4;i>=0;i--) $('axis').append(el('span',i ? max*i/4000+'k' : '0'));
    function highlight(m) {
      month=m.i;
      for (const bar of $('barChart').children) bar.setAttribute('aria-pressed',String(+bar.value===month));
      $('monthDetail').textContent = names[m.i]+' · '+money(m.billed)+t(' em receitas  /  ',' revenue  /  ')+money(m.expenses)+t(' em despesas',' expenses');
    }
    if (!months.some(m => m.i === month)) month=5;
    months.forEach(m => {
      const button=el('button','');
      button.value=m.i;
      const graph=svg('svg',{viewBox:'0 0 52 180',preserveAspectRatio:'none','aria-hidden':'true'});
      [m.billed,m.expenses].forEach((value,i) => {
        const height = value/max*180;
        graph.append(svg('rect',{x:i*27+1,y:180-height,width:23,height,rx:4,class:'bar'+i}));
      });
      button.append(graph,el('span',names[m.i]));
      button.onclick=() => highlight(m);
      $('barChart').append(button);
    });
    highlight(months.find(m => m.i === month));
  }
  function finance() {
    const data=statement(deals,+$('period').value,net);
    $('netBasis').setAttribute('aria-pressed',String(net));
    $('gross').setAttribute('aria-pressed',String(!net));
    for (const id of ['billed','expenses','balance']) $(id).textContent=money(data[id]);
    plot(data.months);
    $('donut').replaceChildren();
    $('breakdown').replaceChildren();
    let offset=0;
    data.byArea.forEach((amount,i) => {
      const share=100*amount/data.billed;
      $('donut').append(svg('circle',{cx:60,cy:60,r:49,pathLength:100,'stroke-dasharray':(share-0.65)+' 100','stroke-dashoffset':-offset,class:'area'+i}));
      offset+=share;
      const row=el('div','','area'+i);
      row.append(el('span',areas[i]),el('strong',money(amount)),el('small',share.toFixed(1).replace('.',en ? '.' : ',')+'%'));
      $('breakdown').append(row);
    });
    $('wonList').replaceChildren();
    for (const d of deals.filter(d => d.stage===3)) {
      const row=el('div','');
      row.append(el('strong',d.name),el('span',areas[d.area]),el('span',owners[d.owner]),el('b',money(net ? d.value*0.92 : d.value)));
      $('wonList').append(row);
    }
    if (!$('wonList').children.length) $('wonList').textContent=t('Nenhum negócio ganho.','No deals won.');
  }
  $('period').onchange=finance;
  $('gross').onclick=() => { net=false; finance(); };
  $('netBasis').onclick=() => { net=true; finance(); };

  owners.forEach((person,i) => {
    $('owner').add(new Option(person,i));
    $('assignee').add(new Option(person,i));
  });
  stages.forEach((stage,i) => $('stage').add(new Option(stage,i)));
  let editing, dragging;
  function edit(d) {
    editing=d;
    $('dealId').textContent='#'+d.id;
    $('dealTitle').textContent=d.name;
    $('dealInfo').textContent=areas[d.area];
    $('dealAmount').textContent=money(d.value);
    $('assignee').value=d.owner;
    $('stage').value=d.stage;
    $('dealDialog').showModal();
  }
  function save(d,stage,owner) {
    d.stage=stage;
    d.owner=owner;
    $('savedDeal').textContent=d.name+' · '+stages[stage]+' · '+owners[owner];
    board();
    finance();
    const moved=$('deal'+d.id);
    (moved || $('owner')).focus();
  }
  $('dismissDeal').onclick=() => $('dealDialog').close();
  $('dealForm').onsubmit=event => {
    event.preventDefault();
    $('dealDialog').close();
    save(editing,+$('stage').value,+$('assignee').value);
  };
  function card(d) {
    const button=el('button','','deal');
    button.id='deal'+d.id;
    button.draggable=true;
    button.onclick=() => edit(d);
    button.ondragstart=e => {
      dragging=d;
      e.dataTransfer.setData('text/plain', String(d.id));
      e.dataTransfer.effectAllowed='move';
    };
    button.ondragend=() => { dragging=null; };
    const tag=el('span',areas[d.area],'tag tint'+d.area);
    const person=el('span','','person');
    const name=owners[d.owner];
    person.append(el('span',name.split(' ').map(s => s[0]).join(''),'initials tint'+d.owner),name);
    button.append(tag,el('small','#'+d.id),el('strong',d.name),el('b',money(d.value)),person);
    return button;
  }
  function board() {
    const visible=deals.filter(d => $('owner').value==='all' || d.owner===+$('owner').value);
    const total=list => money(sum(list.map(d => d.value)));
    const forecast=$('forecast');
    forecast.replaceChildren();
    for (const [label,number] of [[t('Negócios','Deals'),visible.length],
      [t('Em aberto','Open value'),total(visible.filter(d => d.stage!==3))],
      [t('Ganhos','Won value'),total(visible.filter(d => d.stage===3))]]) {
      const item=el('div',label);
      item.append(el('strong',number));
      forecast.append(item);
    }
    $('lanes').replaceChildren();
    stages.forEach((stage,i) => {
      const list=visible.filter(d => d.stage===i);
      const lane=el('div','','lane');
      const title=el('h3',stage);
      title.append(el('span',list.length));
      lane.append(title,el('p',total(list)),...list.map(card));
      if (!list.length) lane.append(el('div',t('Nenhuma proposta','No deals'),'vacant'));
      lane.ondragover=e => {
        if (!dragging) return;
        e.preventDefault();
        lane.classList.add('drop');
      };
      lane.ondragleave=e => { if (!lane.contains(e.relatedTarget)) lane.classList.remove('drop'); };
      lane.ondrop=e => {
        e.preventDefault();
        if (dragging) save(dragging,i,dragging.owner);
        dragging=null;
      };
      $('lanes').append(lane);
    });
  }
  $('owner').onchange=() => { $('savedDeal').textContent=''; board(); };
  $('crmReset').onclick=() => {
    deals=sampleDeals();
    net=false;
    month=5;
    $('period').value='6';
    $('owner').value='all';
    $('savedDeal').textContent='';
    board();
    finance();
  };
  board();
  finance();
})();
