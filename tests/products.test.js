'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {deskStats,audience}=require('../assets/js/products');

test('Desk uses only handled tickets as the denominator', () => {
  assert.equal(deskStats([null,null]).rate, '—');
  assert.deepEqual(deskStats(['resolved',null,'routed']), {open:1,resolved:1,routed:1,rate:'50%'});
  assert.equal(deskStats(['routed']).rate,'0%');
});

test('Messaging filters duplicates, missing consent and opt-outs', () => {
  const list=audience('all');
  assert.equal(list.length,9);
  assert.equal(list.filter(r => r.status === 'ok').length,5);
  assert.deepEqual(list.filter(r => r.status !== 'ok').map(r => r.status).sort(),
    ['duplicate','out','unknown','unknown']);
  assert.equal(audience('clients').filter(r => r.status === 'ok').length,3);
  assert.equal(audience('leads').filter(r => r.status === 'ok').length,2);
});

test('An opt-out blocks matching contacts across segments', () => {
  const data=[[1,'Ana','clients','yes'],[1,'Ana','leads','out']];
  assert.equal(audience('clients',data)[0].status,'out');
  assert.equal(audience('clients',data.reverse())[0].status,'out');
});

const {sampleDeals,statement}=require('../assets/js/crm');
test('Revenue by practice reconciles with the selected period and simulated deductions', () => {
  const deals = sampleDeals();
  const full = statement(deals,6,false);
  assert.equal(full.billed,565000);
  assert.equal(full.balance,244000);
  assert.equal(statement(deals,3,false).billed,330000);
  const june = statement(deals,1,true);
  assert.equal(june.billed,120520);
  assert.equal(june.expenses,65000);
  assert.equal(june.byArea.reduce((a,b)=>a+b),june.billed);
});
test('Marking a deal won changes June once and can be undone', () => {
  const deals=sampleDeals();
  const before=statement(deals,6,false);
  const deal=deals[0];
  deal.stage=3;
  const after=statement(deals,6,false);
  assert.equal(after.balance-before.balance,deal.value);
  assert.equal(after.byArea[deal.area]-before.byArea[deal.area],deal.value);
  assert.deepEqual(after.months.slice(0,5),before.months.slice(0,5));
  assert.deepEqual(statement(deals,6,false),after);
  deal.stage=2;
  assert.deepEqual(statement(deals,6,false),before);
});
