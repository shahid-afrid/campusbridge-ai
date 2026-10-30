import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeMessages,messageCursor} from '../src/lib/conversation.ts';
import {recoveryToken,validRecoveryToken} from '../src/lib/recovery-auth.ts';
test('cursor pages merge without duplicates and retain timestamp ties',()=>{
 const a={id:'a',kind:'student' as const,body:'first',created_at:'2026-10-29T00:00:00Z'},b={...a,id:'b',body:'second'};
 assert.deepEqual(mergeMessages([b],[a,b]).map(m=>m.id),['a','b']);
 assert.match(messageCursor({direction:'older',hasMore:true,time:a.created_at,id:a.id}),/before=/);
 assert.match(messageCursor({direction:'newer',hasMore:true,time:a.created_at,id:a.id},true),/after=/);
});
test('recovery authentication is domain-separated, bounded and rejects public callers',()=>{
 const secret='s'.repeat(64),stamp='1793295000',now=Number(stamp),token=recoveryToken(secret,stamp);
 assert.equal(validRecoveryToken(token,stamp,secret,now),true);assert.equal(validRecoveryToken(null,stamp,secret,now),false);
 assert.equal(validRecoveryToken('a'.repeat(64),stamp,secret,now),false);assert.equal(validRecoveryToken('short',stamp,secret,now),false);
 assert.equal(validRecoveryToken(token,stamp,secret,now+121),false);assert.equal(validRecoveryToken(token,stamp,secret,now-16),false);
 assert.throws(()=>recoveryToken('short',stamp));
});
