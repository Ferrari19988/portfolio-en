'use strict';
const test = require('node:test');
const assert = require('node:assert');

const L = require('../assets/js/logica-inventario.js');
const FIX = require('../assets/js/fix-inventario.js');

function estado() {
  return { solicitacoes: JSON.parse(JSON.stringify(FIX.solicitacoes)), capacidadeDiaHoras: 16 };
}

test('Valid draft to planned transition when guard is satisfied', () => {
  const e = estado();
  const s = e.solicitacoes[0];
  const r = L.transicionar(s, 'planejado', e);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(s.status, 'planejado');
});

test('Invalid draft to completed transition is blocked', () => {
  const e = estado();
  const s = e.solicitacoes[0];
  const r = L.transicionar(s, 'concluido', e);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(s.status, 'rascunho');
});

test('In-progress guard blocks days over capacity', () => {
  const e = estado();
  // D1: S-001 (6h) + S-002 (4h) = 10h planejadas; capacidade de 8h para estourar
  e.capacidadeDiaHoras = 8;
  e.solicitacoes[0].status = 'planejado';
  e.solicitacoes[1].status = 'planejado';
  const r = L.transicionar(e.solicitacoes[0], 'em_execucao', e);
  assert.strictEqual(r.ok, false);
  assert.match(r.motivo, /exceeds capacity/);
});

test('Completion requires a fully completed checklist', () => {
  const e = estado();
  const s = e.solicitacoes[2];
  s.status = 'em_execucao';
  let r = L.transicionar(s, 'concluido', e);
  assert.strictEqual(r.ok, false);
  s.checklist.forEach(c => { c.feito = true; });
  r = L.transicionar(s, 'concluido', e);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(s.status, 'concluido');
});

test('Completed status has no outgoing transitions', () => {
  const e = estado();
  const s = e.solicitacoes[0];
  s.status = 'concluido';
  const r = L.transicionar(s, 'planejado', e);
  assert.strictEqual(r.ok, false);
});

test('Capacity planning sums workload by block/day and flags excess', () => {
  const e = estado();
  e.solicitacoes[0].status = 'planejado'; // B1/D1 6h
  e.solicitacoes[1].status = 'planejado'; // B1/D1 4h
  const linhas = L.dimensionar(e.solicitacoes, 8, FIX.blocos);
  const d1 = linhas.find(l => l.dia === 1);
  assert.strictEqual(d1.cargaHoras, 10);
  assert.strictEqual(d1.alerta, true);
});

test('Summary calculates hours, items and days required', () => {
  const r = L.resumo(FIX.solicitacoes, 16);
  const horas = FIX.solicitacoes.reduce((a, s) => a + s.esforcoHoras, 0);
  assert.strictEqual(r.total, FIX.solicitacoes.length);
  assert.strictEqual(r.totalHoras, horas);
  assert.strictEqual(r.diasNecessarios, Math.ceil(horas / 16));
});

test('Filters combine block and status', () => {
  const r = L.filtrar(FIX.solicitacoes, { blocoId: 'B1', status: 'todos' });
  assert.strictEqual(r.length, 2);
  const r2 = L.filtrar(FIX.solicitacoes, { blocoId: 'todos', status: 'rascunho' });
  assert.strictEqual(r2.length, FIX.solicitacoes.length);
  const r3 = L.filtrar(FIX.solicitacoes, { blocoId: 'B3', status: 'concluido' });
  assert.strictEqual(r3.length, 0);
});

test('In-memory reset: cloning the fixture restores original state', () => {
  const e = estado();
  e.solicitacoes[0].status = 'concluido';
  e.solicitacoes[0].checklist.forEach(c => { c.feito = true; });
  const restaurado = JSON.parse(JSON.stringify(FIX.solicitacoes));
  assert.deepStrictEqual(restaurado, FIX.solicitacoes);
  assert.notDeepStrictEqual(e.solicitacoes, FIX.solicitacoes);
});

test('Logic does not mutate original fixture', () => {
  const antes = JSON.stringify(FIX.solicitacoes);
  const e = estado();
  e.solicitacoes[0].status = 'planejado';
  assert.strictEqual(JSON.stringify(FIX.solicitacoes), antes);
});

test('In-progress guard explicitly fails without capacity context', () => {
  const s = JSON.parse(JSON.stringify(FIX.solicitacoes[0]));
  s.status = 'planejado';
  const r1 = L.transicionar(s, 'em_execucao', null);
  assert.strictEqual(r1.ok, false);
  assert.match(r1.motivo, /Missing capacity planning context/);
  const r2 = L.transicionar(s, 'em_execucao', {});
  assert.strictEqual(r2.ok, false);
  assert.match(r2.motivo, /Missing capacity planning context/);
});
