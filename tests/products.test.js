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
