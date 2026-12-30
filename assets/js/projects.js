'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const cards = Array.from(document.querySelectorAll('.project'));
  const areas = $('area');
  const technologies = $('tech');
  const more = $('more');
  const sibling = $('language').getAttribute('href');
  const en = document.documentElement.lang === 'en';
  const batch = 9;
  let limit = batch;

  function display() {
    const subset = cards.filter(card =>
      (!areas.value || card.dataset.area === areas.value) &&
      (!technologies.value || card.dataset.tech.split(',').includes(technologies.value))
    );
    const visible = subset.slice(0, limit);
    cards.forEach(card => { card.hidden = !visible.includes(card); });
    $('total').textContent = en
      ? 'Showing ' + visible.length + ' of ' + subset.length
      : 'Exibindo ' + visible.length + ' de ' + subset.length;
    $('empty').hidden = subset.length > 0;
    $('clear').disabled = !(areas.value || technologies.value);
    more.hidden = limit >= subset.length;
    return visible;
  }
  function setLink(hash) {
    $('language').setAttribute('href', sibling + hash);
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
  }
  function fresh() {
    limit = batch;
    setLink('');
    display();
  }
  function clear() { areas.value = ''; technologies.value = ''; }
  $('clear').addEventListener('click', () => { clear(); fresh(); areas.focus(); });
  areas.addEventListener('change', fresh);
  technologies.addEventListener('change', fresh);
  more.addEventListener('click', () => {
    const offset = limit;
    limit += batch;
    const next = display()[offset];
    if (next) next.querySelector('summary').focus();
  });

  const pages = new Map([
    ['#desk','demo-desk'], ['#crm','demo-crm'], ['#kanban','demo-crm'], ['#messaging','demo-messaging'], ['#order','demo-order'],
    ['#inventory','painel-inventario'], ['#finance','painel-financeiro'], ['#about','painel-sobre']
  ]);
  const title = document.title;
  const main = $('painel-projects');
  let originLink;
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && !link.closest('.product-ui') && pages.has(link.hash) && !event.ctrlKey && !event.metaKey) originLink = link;
  });
  function restore() {
    const hash = location.hash;
    if (hash === '#conteudo') return;
    const page = pages.get(hash);
    const returning = main.hidden;
    document.body.classList.toggle('showroom', page === 'demo-crm' || page === 'demo-desk');
    if ($('dealDialog').open) $('dealDialog').close();
    $('ledger').hidden = hash === '#kanban';
    $('pipeline').hidden = hash !== '#kanban';
    $('toFinance').setAttribute('aria-current',hash === '#crm' ? 'page' : 'false');
    $('toKanban').setAttribute('aria-current',hash === '#kanban' ? 'page' : 'false');
    main.hidden = !!page;
    for (const id of pages.values()) $(id).hidden = id !== page;
    $('demo-nav').hidden = !page;
    $('demo-nav').querySelector('span').hidden = hash === '#about';
    document.querySelector('.aviso').hidden = !['#inventory','#finance'].includes(hash);
    setLink(hash);
    document.title = title;
    if (page) {
      const heading = hash === '#kanban' ? $('pipeline').querySelector('h2') : $(page).querySelector('h1, h2');
      document.title = hash === '#about' ? heading.textContent : heading.textContent + ' · ' + document.querySelector('.author').textContent;
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      window.scrollTo(0,0);
      return;
    }
    if (hash === '#home' && returning && originLink && originLink.offsetWidth) {
      originLink.focus({preventScroll:true});
      originLink.scrollIntoView({block:'center'});
      originLink = null;
      return;
    }
    if (hash === '#roi' || hash === '#catalog') {
      const target = $(hash.slice(1));
      if (hash === '#roi') target.open = true;
      else { clear(); limit = batch; display(); }
      target.scrollIntoView({block:'start'});
      return;
    }

    const index = cards.findIndex(card => '#' + card.id === hash);
    if (index < 0) {
      display();
      window.scrollTo(0,0);
      return;
    }
    clear();
    limit = batch * (Math.floor(index / batch) + 1);
    display();
    const card = cards[index];
    card.querySelector('details').open = true;
    setLink(hash);
    card.scrollIntoView({block:'center'});
    card.querySelector('summary').focus({preventScroll:true});
  }
  $('roi').addEventListener('toggle', () => {
    if ($('painel-projects').hidden) return;
    if ($('roi').open && ['', '#home','#catalog'].includes(location.hash)) setLink('#roi');
    if (!$('roi').open && location.hash === '#roi') setLink('');
  });
  window.addEventListener('hashchange', restore);
  display();
  restore();
}());
