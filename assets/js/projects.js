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

  const links = { projects: '', inventario: '#inventory', financeiro: '#finance', sobre: '#about' };
  function sync() {
    const active = document.querySelector('.aba[aria-selected="true"]').id.slice(4);
    setLink(links[active]);
  }
  document.querySelector('.abas').addEventListener('click', sync);
  document.querySelector('.abas').addEventListener('keydown', event => {
    if (event.defaultPrevented) sync();
  });
  function activate(key) {
    $('aba-' + key).click();
    $('aba-' + key).focus({preventScroll: true});
  }
  document.querySelectorAll('[data-go]').forEach(button => {
    button.addEventListener('click', () => {
      activate(button.dataset.go);
      document.querySelector('.abas').scrollIntoView();
    });
  });
  function restore() {
    const hash = location.hash;
    if (hash === '#conteudo') return;
    if (hash === '#roi' || hash === '#catalog') {
      if ($('painel-projects').hidden) activate('projects');
      const target = $(hash.slice(1));
      if (hash === '#roi') target.open = true;
      else { clear(); limit = batch; display(); }
      setLink(hash);
      target.scrollIntoView({block:'start'});
      return;
    }
    const key = Object.keys(links).find(k => links[k] === hash);
    if (key && hash) { activate(key); return; }
    const index = cards.findIndex(card => '#' + card.id === hash);
    if (index < 0) {
      if (!$('painel-projects').hidden) display();
      else activate('projects');
      return;
    }
    if ($('painel-projects').hidden) activate('projects');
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
    if ($('roi').open && !location.hash) setLink('#roi');
    if (!$('roi').open && location.hash === '#roi') setLink('');
  });
  window.addEventListener('hashchange', restore);
  display();
  restore();
}());
