/* Smoke de navegador (somente dev). Requisitos: playwright instalado em dev-tests
   (npm install && npx playwright install chromium) e site servido em localhost:8000. */
const { chromium } = require('playwright');

(async () => {
  const base = process.argv[2] || 'http://localhost:8000';
  const erros = [];
  const resultados = [];
  function check(nome, ok, detalhe) {
    resultados.push({ nome, ok, detalhe: detalhe || '' });
    if (!ok) erros.push(nome + ' ' + (detalhe || ''));
  }

  async function rodar(rotulo, viewport, isMobile, hasTouch) {
    const browser = await chromium.launch(process.argv[3] ? {channel: process.argv[3]} : {});
    const contexto = await browser.newContext({ viewport, isMobile, hasTouch });
    const pagina = await contexto.newPage();
    const reqs = [];
    pagina.on('console', m => { if (m.type() === 'error') erros.push(`${rotulo}: console: ${m.text()}`); });
    pagina.on('pageerror', e => erros.push(`${rotulo}: pageerror: ${e.message}`));
    pagina.on('request', r => reqs.push(r.url()));
    await pagina.goto(base, { waitUntil: 'networkidle' });

    const csp = await pagina.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '');
    check(`${rotulo}: CSP sem unsafe-inline e connect-src none`, csp.includes("connect-src 'none'") && !csp.includes('unsafe-inline'));

    // overflow do documento em nenhuma direção
    // overflow relevante é o horizontal: conteúdo mais largo que a viewport
    const doc = await pagina.evaluate(() => ({
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth
    }));
    check(`${rotulo}: sem overflow horizontal do documento (${doc.sw}<=${doc.cw})`,
      doc.sw <= doc.cw + 1);

    check(rotulo + ' catalog', await pagina.locator('.project:visible').count() === 9);
    await pagina.click('a.showcase[href="#desk"]');
    await pagina.waitForSelector('#queue button');
    check(rotulo + ' desk', await pagina.innerText('#desk-open') === '4');
    await pagina.click('#routeTicket');
    check(rotulo + ' escalation', await pagina.innerText('#desk-routed') === '1');
    await pagina.click('#nextTicket');
    await pagina.click('#routeTicket');
    check(rotulo + ' resolution', await pagina.innerText('#desk-rate') === '50%');
    await pagina.click('#deskReset');
    await pagina.locator('#queue button').nth(1).click();
    await pagina.click('#escalate');
    check(rotulo + ' manual review', await pagina.innerText('#desk-rate') === '0%');
    await pagina.click('#returnDemo');
    await pagina.click('a.showcase[href="#crm"]');
    await pagina.waitForSelector('#ledger');
    const initial = await pagina.innerText('#billed');
    await pagina.selectOption('#period','1');
    await pagina.click('#netBasis');
    const number = async id => Number((await pagina.innerText(id)).replace(/[^0-9]/g,''));
    check(rotulo + ' net', await number('#billed') === 120520);
    await pagina.click('#toKanban');
    await pagina.click('#deal501');
    await pagina.selectOption('#stage','3');
    await pagina.selectOption('#assignee','1');
    await pagina.click('#dealForm button.action');
    check(rotulo + ' won', await pagina.locator('.lane:last-child .deal').count() === 3);
    await pagina.click('#toFinance');
    await pagina.waitForSelector('#ledger');
    check(rotulo + ' net after win', await number('#billed') === 134136);
    await pagina.click('#crmReset');
    check(rotulo + ' CRM reset', await pagina.innerText('#billed') === initial);
    await pagina.goto(base+'#messaging');
    await pagina.waitForSelector('#audience tr');
    check(rotulo + ' suppression', await pagina.innerText('#allowed') === '5' && await pagina.innerText('#blocked') === '4');
    await pagina.selectOption('#segment','leads');
    await pagina.selectOption('#template','catalog');
    await pagina.click('#review');
    check(rotulo + ' preview', (await pagina.innerText('#delivery')).includes('Elis, Fred'));
    await pagina.selectOption('#sender',{index:1});
    check(rotulo + ' change requires review', !await pagina.isVisible('#simulate'));
    await pagina.click('#review');
    await pagina.click('#simulate');
    check(rotulo + ' simulation', await pagina.isDisabled('#segment') && await pagina.locator('#audience tr').count() === 3);
    await pagina.click('#messagingReset');
    check(rotulo + ' reset', await pagina.innerText('#records') === '9');
    await pagina.click('#returnDemo');
    await pagina.click('#p03 .project-demo');
    await pagina.click('#correct');
    check(rotulo + ' order validated', await pagina.innerText('#observed') === '12');
    await pagina.click('#correct');
    check(rotulo + ' order held', await pagina.innerText('#observed') === '11');
    await pagina.click('a[href="#roi"]');
    await pagina.waitForSelector('#projection');
    check(rotulo + ' ROI', await pagina.innerText('#hours') === '50 h' && await pagina.innerText('#threshold') === '434');
    const share = pagina.locator('#roi input').nth(4);
    await share.fill('0');
    check(rotulo + ' no cash benefit', await pagina.innerText('#percent') === '-100%');
    await share.fill('101');
    check(rotulo + ' guard', await pagina.isVisible('#invalid') && !await pagina.isVisible('#projection'));
    await pagina.selectOption('#scenario','finance');
    check(rotulo + ' reports', await pagina.innerText('#hours') === '36 h');
    check(rotulo + ' width', await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await pagina.click('#roi > summary');
    await pagina.selectOption('#area', 'engineering');
    check(rotulo + ' area', await pagina.locator('.project:visible').count() === 2);
    await pagina.selectOption('#tech', 'Python');
    check(rotulo + ' filters', await pagina.isVisible('#empty'));
    await pagina.click('#clear');
    await pagina.click('#more');
    check(rotulo + ' more', await pagina.locator('.project:visible').count() === 18);
    await pagina.click('#p15 a');
    await pagina.waitForSelector('#p15 details p');
    check(rotulo + ' language', (await pagina.getAttribute('#language','href')).endsWith('#p15'));
    await pagina.click('#p01 .project-demo');
    await pagina.waitForSelector('#painel-inventario');

    // inventário: filtros
    const antes = await pagina.locator('#inv-solicitacoes tbody tr').count();
    await pagina.selectOption('#inv-bloco', 'B1');
    check(`${rotulo}: filtro bloco reduz linhas`, await pagina.locator('#inv-solicitacoes tbody tr').count() === 2);
    await pagina.click('#inv-reset');
    check(`${rotulo}: reset restaura linhas`, await pagina.locator('#inv-solicitacoes tbody tr').count() === antes);

    // guarda: S-006 sem janela não planeja
    await pagina.locator('#inv-solicitacoes tbody tr', { hasText: 'S-006' }).getByRole('button', { name: 'Mark as planned' }).click();
    check(`${rotulo}: guarda bloqueia S-006 sem janela`,
      /Planned day/.test(await pagina.locator('.erro-guarda').first().textContent().catch(() => '') || ''));

    // conclusão + checkbox terminal desabilitado + histórico da demo
    const l1 = pagina.locator('#inv-solicitacoes tbody tr', { hasText: 'S-001' });
    await l1.getByRole('button', { name: 'Mark as planned' }).click();
    await pagina.locator('#inv-solicitacoes tbody tr', { hasText: 'S-001' }).getByRole('button', { name: 'Mark as in progress' }).click();
    const caixas = pagina.locator('#inv-solicitacoes tbody tr', { hasText: 'S-001' }).getByRole('checkbox');
    for (let i = 0; i < await caixas.count(); i++) await caixas.nth(i).check();
    await pagina.locator('#inv-solicitacoes tbody tr', { hasText: 'S-001' }).getByRole('button', { name: 'Mark as completed' }).click();
    const l1c = pagina.locator('#inv-solicitacoes tbody tr', { hasText: 'S-001' });
    check(`${rotulo}: S-001 concluída após checklist`, (await l1c.locator('.selo').first().textContent()).includes('Completed'));
    check(`${rotulo}: checkbox terminal desabilitado após concluir`, await l1c.getByRole('checkbox').first().isDisabled());

    // reset limpa histórico do inventário e preserva o do financeiro
    await pagina.click('#returnDemo');
    await pagina.click('#p02 .project-demo');
    check(`${rotulo}: aba financeira visível`, await pagina.locator('#painel-financeiro').isVisible());

    // financeiro: sem total-raiz, margem em percentual
    const dreTxt = await pagina.locator('#fin-dre').textContent();
    check(`${rotulo}: sem total-raiz heterogêneo (796,500 ausente)`, !dreTxt.includes('796,500'));
    check(`${rotulo}: raiz sem linha de total (só grupos)`, !(await pagina.locator('#fin-dre tr.total').count() > 1));
    const margem = await pagina.locator('#fin-dre tr', { hasText: 'Operating margin' }).locator('td').nth(1).textContent();
    check(`${rotulo}: margem em percentage en-GB (${margem.trim()})`, /\.\d\s?%/.test(margem) && !margem.includes('R$'));
    const conc = await pagina.locator('#fin-conciliacao').textContent();
    check(`${rotulo}: reconciliação consistente exibida`, (conc.match(/consistent/g) || []).length === 2);

    // eventos financeiros registrados; reset do financeiro limpa os dele e preserva inventário
    await pagina.selectOption('#fin-cenario', 'otimizado');
    check(`${rotulo}: cenário muda resultado`, (await pagina.locator('#fin-dre tr.total td').nth(1).textContent()) !== 'R$\u00a033,500.00');
    await pagina.click('#fin-reset');
    const evFinDepois = await pagina.locator('#inv-eventos').textContent();
    check(`${rotulo}: reset financeiro limpa histórico do financeiro`, !evFinDepois.includes('Financial scenario: Optimised scenario (fictional)'));
    // reset do inventário preserva eventos do financeiro
    await pagina.click('#returnDemo');
    await pagina.click('#p01 .project-demo');
    await pagina.click('#inv-reset');
    const evTxt = await pagina.locator('#inv-eventos').textContent();
    check(`${rotulo}: reset do inventário limpa histórico do inventário`, !evTxt.includes('checklist]') && !evTxt.includes('Block: B1'));
    check(`${rotulo}: reset do inventário preserva eventos do financeiro`, evTxt.includes('Finance: state reset'));

    // Keyboard navigation between project pages.
    await pagina.focus('#returnDemo');
    await pagina.keyboard.press('Enter');
    await pagina.waitForSelector('#painel-projects');
    check(rotulo + ' project focus', await pagina.evaluate(() => document.activeElement.matches('#p01 .project-demo')));
    await pagina.focus('#p02 .project-demo');
    await pagina.keyboard.press('Enter');
    await pagina.waitForSelector('#painel-financeiro');
    check(rotulo + ' demo focus', await pagina.evaluate(() => document.activeElement.matches('#painel-financeiro h2')));
    // colunas alcançáveis via rolagem interna (fluxo tem 5 colunas)
    const alcancavel = await pagina.evaluate(() => {
      const c = document.querySelector('#fin-fluxo');
      c.scrollLeft = c.scrollWidth; // rola ao máximo
      const tabela = c.querySelector('table');
      const ultima = tabela.rows[tabela.rows.length - 1].cells[tabela.rows[0].cells.length - 1];
      const rC = c.getBoundingClientRect(), rU = ultima.getBoundingClientRect();
      return rU.left < rC.right - 8 && rU.right > rC.left + 8;
    });
    check(`${rotulo}: todas as colunas do fluxo alcançáveis via scroll interno`, alcancavel);

    const externas = reqs.filter(u => !u.startsWith(base));
    check(`${rotulo}: sem requisições externas (${reqs.length} no total)`, externas.length === 0);

    await pagina.screenshot({ path: `smoke-${rotulo}.png`, fullPage: true });
    await browser.close();
  }

  await rodar('desktop', { width: 1280, height: 800 }, false, false);
  await rodar('mobile', { width: 390, height: 844 }, true, true);

  console.log('=== RESULTADOS ===');
  resultados.forEach(r => console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.nome} ${r.detalhe}`));
  console.log(`=== RESUMO: ${resultados.filter(r => r.ok).length}/${resultados.length} OK; erros console/página: ${erros.length === 0 ? 'nenhum' : erros.join(' | ')} ===`);
  process.exit(resultados.every(r => r.ok) && erros.length === 0 ? 0 : 1);
})();
