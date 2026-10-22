import test from 'node:test';
import assert from 'node:assert/strict';
import {parseResult,isUuid,text} from '../src/lib/contracts.ts';
import {callbackToken,verifyCallbackToken} from '../src/lib/callback-token.ts';
import {verifyRunToken} from '../../supabase/functions/_shared/callback-auth.ts';
const ticket='20000000-0000-4000-8000-000000000001',run='30000000-0000-4000-8000-000000000001';
const valid={schema_version:'1.0',ticket_id:ticket,status:'answered',message:'Sample answer',category:'certificates',source:{id:'SAMPLE-CERT-001'},sample_data:true};
test('result allowlist strips unexpected privilege and callback fields',()=>{
 const result=parseResult({...valid,role:'admin',callbackToken:'secret',source:{id:'SAMPLE-CERT-001',url:'javascript:alert(1)'}});
 assert.deepEqual(result,valid);
});
test('rejects invented categories, unsupported schemas and non-sample claims',()=>{
 for(const override of [{category:'admin'},{status:'resolved'},{schema_version:'2'},{sample_data:false},{source:null},{ticket_id:'invalid'},{message:'x'.repeat(12001)}])assert.throws(()=>parseResult({...valid,...override}));
});
test('errors may omit category but keep the bound ticket and sample flag',()=>{
 assert.equal(parseResult({schema_version:'1.0',ticket_id:ticket,status:'automation_error',message:'Please retry.',sample_data:true}).status,'automation_error');
 assert.throws(()=>parseResult({}));assert.throws(()=>parseResult(null));assert.throws(()=>parseResult([]));
});
test('callback credentials bind exactly one run and require a configured secret',()=>{
 const secret='a'.repeat(64),token=callbackToken(run,secret);
 assert.equal(verifyCallbackToken(run,token,secret),true);
 assert.equal(verifyCallbackToken(ticket,token,secret),false);
 for(const value of [null,'','0'.repeat(64),token+'x'])assert.equal(verifyCallbackToken(run,value,secret),false);
 assert.equal(verifyCallbackToken(run,token,'short'),false);assert.throws(()=>callbackToken(run,'short'));
});
test('question boundary enforces trimmed minimum and raw length maximum',()=>{
 assert.equal(text('  valid question  ',5,4000),'valid question');
 for(const value of ['    x   ','x'.repeat(4001),{},null])assert.throws(()=>text(value,5,4000));
 assert.equal(isUuid(ticket),true);assert.equal(isUuid('1; drop table tickets'),false);
});
test('Edge callback verifier matches server HMAC and rejects another run',async()=>{
 const secret='b'.repeat(64),token=callbackToken(run,secret);
 assert.equal(await verifyRunToken(run,token,secret),true);
 assert.equal(await verifyRunToken(ticket,token,secret),false);
 assert.equal(await verifyRunToken(run,'bad',secret),false);
});
