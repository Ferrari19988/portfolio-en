'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {estimate, presets} = require('../assets/js/impact');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const en = html.includes('<html lang="en"');

test('Annual ROI counts implementation and 12 months of operating costs', () => {
  const r = estimate(presets.orders);
  assert.equal(r.hours, 50);
  assert.equal(r.benefit, 1800);
  assert.equal(r.cost, 15600);
  assert.equal(r.net, 6000);
  assert.equal(r.roi.toFixed(1), '38.5');
  assert.equal(r.months, 7);
  assert.equal(r.threshold, 434);
});

test('Each minimum volume covers all costs, and one fewer task does not', () => {
  for (const sample of Object.values(presets)) {
    const {threshold} = estimate(sample);
    assert.ok(estimate([threshold, ...sample.slice(1)]).net >= 0);
    assert.ok(estimate([threshold-1, ...sample.slice(1)]).net < 0);
  }
});

test('Saved time need not translate into a cash saving', () => {
  const r = estimate([600, 8, 3, 60, 0, 8400, 600]);
  assert.equal(r.hours, 50);
  assert.equal(r.benefit, 0);
  assert.equal(r.months, null);
  assert.equal(r.roi, -100);
  assert.equal(r.threshold, null);
});

test('No misleading return for slower work, negative cash flow or zero cost', () => {
  const extra = estimate([60, 2, 3, 60, 0, 500, 10]);
  assert.equal(extra.benefit, -60);
  assert.ok(extra.roi < -100);
  assert.equal(extra.months, null);
  assert.equal(estimate([60, 5, 3, 60, 100, 0, 0]).roi, null);
  assert.equal(estimate([60, 5, 3, 60, 100, 1000, 120]).months, null);
});

test('The two demonstration highlights reconcile with their fixtures', () => {
  const inv = require('../assets/js/fix-inventario');
  const work = inv.solicitacoes;
  assert.equal(work.length, 6);
  assert.equal(work.reduce((sum,x) => sum + x.itens, 0), 350);
  assert.equal(work.reduce((sum,x) => sum + x.esforcoHoras, 0), 32);
  assert.equal(inv.meta.horasPorPessoaDia, 8);
  const {indicadores} = require('../assets/js/logica-financeiro');
  const {dre} = require('../assets/js/fix-financeiro');
  const a = indicadores(dre.base), b = indicadores(dre.otimizado);
  assert.equal(b.resultadoOperacional - a.resultadoOperacional, 36300);
  for (const item of [a,b]) {
    const margin = (item.margemOperacional * 100).toFixed(1);
    assert.ok(html.includes((en ? margin : margin.replace('.', ',')) + '%'));
  }
});

test('Every project has a metric and the brief is a single local PDF page', () => {
  const cards = html.match(/<article class="project"[^>]*>[\s\S]*?<\/article>/g);
  const indicators = cards.map(body => body.match(/<p class="measure"><span>[^<]+<\/span>([^<]+)<\/p>/)[1]);
  assert.equal(new Set(indicators).size, 57);
  const brief = 'assets/Ferrari-' + (en ? 'EN' : 'PT') + '.pdf';
  assert.ok(html.includes('href="' + brief + '" download="João Pedro Ferrari - ' + (en ? 'EN' : 'PT') + '.pdf"'));
  const pdf = fs.readFileSync(path.join(__dirname, '..', brief), 'latin1');
  assert.ok(pdf.startsWith('%PDF-'));
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length, 1);
  for (const section of ['desk','messaging','order','roi']) {
    assert.ok(pdf.includes('https://ferrari19988.github.io/portfolio'+(en?'-en':'')+'/#'+section));
  }
});

test('Author name is consistent across both public and sharing views', () => {
  const author = 'João Pedro Ferrari';
  assert.ok(html.includes('<title>' + author + ' · '));
  assert.ok(html.includes('property="og:title" content="' + author + ' · '));
  assert.ok(html.includes('<span class="author">' + author + '</span>'));
  assert.ok(html.includes('<p>' + author + ' · <a'));
});
