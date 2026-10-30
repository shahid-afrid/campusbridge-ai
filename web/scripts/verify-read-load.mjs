import {loadEnvFile} from 'node:process';
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {setTimeout} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
loadEnvFile(new URL('../.env.local',import.meta.url));
const base=process.env.APP_TEST_URL||'http://localhost:3003';
assert.ok(['campusbridge-ai-snowy.vercel.app','localhost','127.0.0.1'].includes(new URL(base).hostname));
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,'gkaxpmburwzzxvxygmzg.supabase.co');
const fixtureFetch=(input,init)=>{const headers=new Headers(init?.headers);headers.set('Connection','close');return fetch(input,{...init,headers});};
const admin=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:fixtureFetch}});
const testRun=randomUUID(),users=[],stages=[];let passed=false;
function percentile(values,p){const sorted=[...values].sort((a,b)=>a-b);return Math.round(sorted[Math.ceil(sorted.length*p)-1]);}
assert.equal(percentile([5,1,3,2,4],.95),5);
async function account(label){const email=`cb-load-${testRun}-${label}@rgmcet.edu.in`,password=randomBytes(32).toString('hex');const made=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{campusbridge_test_run:testRun}});assert.equal(made.error,null);const u={id:made.data.user.id};users.push(u);const login=await fetch(base+'/api/auth',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'login',email,password})});assert.equal(login.status,200);u.cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 const ticket=await admin.from('tickets').insert({student_id:u.id,question:'Synthetic read-load fixture: sample certificate guidance.',status:'answered',category:'certificates',sample_data:true,resolution:'Synthetic load-test guidance, not college policy.'}).select('id').single();assert.equal(ticket.error,null);u.ticketId=ticket.data.id;
 assert.equal((await admin.from('ticket_messages').insert(Array.from({length:10},(_,i)=>({ticket_id:u.ticketId,kind:'system',body:`Synthetic read-load message ${i+1}.`})))).error,null);return u;}
async function read(index){const u=users[index%2],other=users[(index+1)%2];const paths=['/api/session','/api/tickets','/api/opportunities',`/api/tickets/${u.ticketId}`,`/api/tickets/${other.ticketId}`],kind=index%paths.length,path=paths[kind],expected=kind===4?404:200;const start=performance.now();let status=0,error=null;
 try{const r=await fetch(base+path,{headers:{Cookie:u.cookie,Connection:'close'},signal:AbortSignal.timeout(12000)});status=r.status;const data=await r.json();assert.equal(status,expected);assert.equal(r.headers.get('cache-control'),'private, no-store');
  if(kind===0)assert.equal(data.user.id,u.id);if(kind===1)assert.ok(data.tickets.every(t=>t.student_id===u.id));if(kind===2)assert.ok(data.plans.every(p=>p.student_id===u.id));if(kind===3){assert.equal(data.ticket.student_id,u.id);assert.equal(data.messages.length,10);}if(kind===4)assert.equal(data.ticket,undefined);
 }catch(e){error=e.name==='TimeoutError'?'TIMEOUT':e.code||e.name||'REQUEST_FAILED';}
 return {endpoint:['session','tickets','opportunities','own-ticket','foreign-ticket'][kind],status,expected,elapsedMs:Math.round(performance.now()-start),ok:!error,...(error?{error}:{})};}
try{
 await account('a');await account('b');
 for(let i=0;i<5;i++)assert.equal((await read(i)).ok,true,'warm-up ownership and response checks');
 for(const concurrency of [1,3,5]){let next=0;const samples=[],start=performance.now();await Promise.all(Array.from({length:concurrency},async()=>{while(next<20){const index=next++;samples.push(await read(index));await setTimeout(150);}}));const elapsedMs=Math.round(performance.now()-start),times=samples.map(s=>s.elapsedMs),stage={concurrency,requests:samples.length,unexpectedErrors:samples.filter(s=>!s.ok).length,p50Ms:percentile(times,.5),p95Ms:percentile(times,.95),maxMs:Math.max(...times),elapsedMs,requestsPerSecond:Math.round(samples.length*10000/elapsedMs)/10,samples};stages.push(stage);console.log(JSON.stringify({concurrency,requests:stage.requests,unexpectedErrors:stage.unexpectedErrors,p50Ms:stage.p50Ms,p95Ms:stage.p95Ms}));assert.equal(stage.unexpectedErrors,0,'bounded reads must preserve authentication, isolation and availability');}
 passed=true;
}finally{
 for(const u of users){if(u.cookie)await fetch(base+'/api/auth',{method:'POST',headers:{Cookie:u.cookie,Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});const current=await admin.auth.admin.getUserById(u.id);assert.equal(current.data.user?.user_metadata.campusbridge_test_run,testRun);assert.equal((await admin.auth.admin.deleteUser(u.id)).error,null);}
 await writeFile(new URL('../../verification/read-load.json',import.meta.url),JSON.stringify({base,testRun,checkedAt:new Date().toISOString(),passed,scope:'Bounded authenticated read-load smoke: 5 warm-up + 60 measured GETs, concurrency 1/3/5, two isolated students, no OTP emails, AI requests or real student writes. HTTP/1.1 connections closed per request; timings include network and TLS from this computer. Not a capacity or full-college scale certification.',stages,cleanup:{accountsRemoved:users.length}},null,2));
 console.log(`Cleanup: ${users.length} synthetic accounts and cascading records removed.`);
}
