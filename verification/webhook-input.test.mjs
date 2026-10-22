import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const flow = JSON.parse(readFileSync(new URL('../CampusBridgeAI/CampusHelpdesk/CampusHelpdesk.flow',import.meta.url),'utf8'));
const run = (id,vars) => {
  const node = flow.nodes.find(n=>n.id===id);
  assert.ok(node,`Missing ${id}`);
  assert.equal(typeof node.inputs.script,'string');
  return new Function('$vars',node.inputs.script)(vars);
};
const validate = data => run('validateInput',{normalizeInput:{output:data}});
const webhook = request_body => run('normalizeInput',{webhook:{output:{request_body}}});
const standalone = input => ({...input,runId:'',callbackToken:'',callbackReady:false});

test('manual input still reaches validation',()=>{
 const input = {ticketId:'CB-MANUAL',studentQuestion:'How do I get a bonafide certificate?'};
 assert.deepEqual(run('normalizeInput',{start:{output:input}}),standalone(input));
 assert.equal(validate(input).valid,true);
});
test('webhook parses the raw body and ignores unrelated fields',()=>{
 const input = {ticketId:'CB-WEBHOOK',studentQuestion:'My fees payment is pending.'};
 assert.deepEqual(webhook(JSON.stringify({...input,role:'admin',status:'answered'})),standalone(input));
 assert.equal(validate(input).valid,true);
});
test('callback metadata requires a run UUID and per-run HMAC shape',()=>{
 const base={ticketId:'CB-TEST',studentQuestion:'How do I apply for a certificate?'};
 const valid={...base,runId:'a6c098c1-c4da-45da-b540-2c2effbc66c4',callbackToken:'a'.repeat(64)};
 assert.equal(webhook(JSON.stringify(valid)).callbackReady,true);
 for(const input of [{...valid,runId:'../elsewhere'},{...valid,callbackToken:'short'}])assert.equal(webhook(JSON.stringify(input)).callbackReady,false);
});
test('malformed and oversized webhook bodies are rejected',()=>{
 for(const body of ['{','null','[]','"hello"',' '.repeat(12001),{ticketId:'CB-1'}]) {
   assert.equal(validate(webhook(body)).valid,false);
 }
});
test('invalid field types and ticket identifiers are rejected',()=>{
 for(const input of [{ticketId:'../secret',studentQuestion:'A valid length question'},
   {ticketId:'CB-1',studentQuestion:42},{ticketId:'CB-1',studentQuestion:' '},
   {ticketId:'CB-1',studentQuestion:'x'.repeat(4001)}]) {
   assert.equal(validate(webhook(JSON.stringify(input))).valid,false);
 }
});
