import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV, receiptsFromCSV, normalizeStatus, summarizeDelivery} from '../src/delivery.mjs';

test('parses quoted fields, commas, escapes, BOM and CRLF',()=>{
  assert.deepEqual(parseCSV('\uFEFFid,status\r\n"abc,def","sent"\r\n"a""b",read'), [
    ['id','status'],['abc,def','sent'],['a"b','read']
  ]);
});
test('accepts multiline quoted fields',()=>assert.deepEqual(parseCSV('"a\nb",sent'), [['a\nb','sent']]));
test('rejects malformed quotes',()=>{
  assert.throws(()=>parseCSV('"broken'),/Unclosed/);
  assert.throws(()=>parseCSV('"abc"x'),/Unexpected/);
});
test('validates CSV schema and widths',()=>{
  assert.throws(()=>receiptsFromCSV('status\nsent'),/Required/);
  assert.throws(()=>receiptsFromCSV('message_id,status\nx,sent,extra'),/mismatch/);
  assert.throws(()=>receiptsFromCSV('message_id,status,status\nx,sent,sent'),/Duplicate/);
});
test('normalizes status without interpreting sent as delivered',()=>{
  assert.equal(normalizeStatus(' HTTP_ACCEPTED '),'accepted');
  assert.equal(normalizeStatus('sent'),'sent');
  assert.equal(normalizeStatus('new-provider-state'),'unknown');
});
test('deduplicates and preserves confirmed read even with late sent and failed',()=>{
  const out = summarizeDelivery([
    {id:'a',status:'read'}, {id:'a',status:'sent'}, {id:'a',status:'failed'},
    {id:'b',status:'delivered'}, {id:'b',status:'delivered'},
    {id:'c',status:'sent'}, {id:'d',status:'failed'},
    {id:'e',status:'strange'}, {id:'z',status:'read',direction:'in'}
  ]);
  assert.deepEqual(out,{total:5, delivered:2,read:1,deliveredOnly:1,pending:1,failed:1,unknown:1,ignoredInbound:1,deliveryRatePercent:40});
});
test('does not treat a late pending event as recovery from a confirmed failure',()=>{
  assert.equal(summarizeDelivery([{id:'demo',status:'failed'},{id:'demo',status:'queued'}]).failed,1);
});
test('confirmed success wins regardless of receipt ordering',()=>{
  const records = [{id:'a',status:'sent'},{id:'a',status:'failed'},{id:'a',status:'delivered'}];
  assert.deepEqual(summarizeDelivery(records),summarizeDelivery([...records].reverse()));
  assert.equal(summarizeDelivery(records).delivered,1);
});
test('empty input reports no denominator and rejects bad identifiers',()=>{
  assert.equal(summarizeDelivery([]).deliveryRatePercent,null);
  assert.throws(()=>summarizeDelivery([{status:'sent'}]),/identifier/);
  assert.throws(()=>summarizeDelivery([{id:'a',direction:'bad'}]),/direction/);
});
test('imports only allowlisted reporting columns',()=>{
  const parsed=receiptsFromCSV('message_id,status,display_name\ndemo,queued,Example Person');
  assert.deepEqual(parsed,[{id:'demo',status:'queued',direction:'out',timestamp:''}]);
  assert.ok(!JSON.stringify(summarizeDelivery(parsed)).includes('demo'));
});
