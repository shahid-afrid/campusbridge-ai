import {loadEnvFile} from 'node:process';
import {randomBytes,randomUUID,createHmac} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {setTimeout} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
loadEnvFile(new URL('../.env.local',import.meta.url));
const base=process.env.APP_TEST_URL||'http://localhost:3002',testRun=randomUUID(),startedAt=new Date().toISOString();
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,'gkaxpmburwzzxvxygmzg.supabase.co');
assert.equal(new URL(process.env.UIPATH_WEBHOOK_URL).hostname,'cloud.uipath.com');
const options={auth:{persistSession:false,autoRefreshToken:false}},admin=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,options);
const userDb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,options);
const results=[],seenJobs=new Map();let user,cookie;
function cli(args){const command=['uip.cmd',...args];const r=JSON.parse(execFileSync('cmd.exe',['/d','/c',...command],{encoding:'utf8',timeout:45000,windowsHide:true}));assert.equal(r.Result,'Success');return r.Data;}
async function request(path,body){const r=await fetch(base+path,{method:body?'POST':'GET',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json',Connection:'close'},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();assert.ok(r.ok,`${path}: ${r.status}`);return data;}
async function deliver(ticketId,runId,{invalidGoal=false,invalidToken=false}={}){
 const token=invalidToken?'0'.repeat(64):createHmac('sha256',process.env.CAMPUSBRIDGE_CALLBACK_SECRET).update(`campusbridge:v1:${runId}`).digest('hex');
 const r=await fetch(process.env.UIPATH_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json','x-campusbridge-secret':process.env.UIPATH_WEBHOOK_SECRET},body:JSON.stringify({ticketId,runId,callbackToken:token,studentQuestion:'How do I apply for a bonafide certificate?',...(invalidGoal?{goalContext:{kind:'opportunity_blocker',department:'admin'}}:{})}),signal:AbortSignal.timeout(20000)});
 assert.ok(r.ok,'protected webhook accepts isolated probe');
}
async function waitTicket(id,status){for(let i=0;i<60;i++){const d=await request(`/api/tickets/${id}`);if(d.ticket.status===status)return d;await setTimeout(1500);}throw new Error(`Fixture did not reach ${status}`);}
async function waitOutput(ticketId,predicate){for(let attempt=0;attempt<40;attempt++){
 const jobs=cli(['or','jobs','list','--folder-key','fe57e3e2-6dc4-4059-b0a2-ab02f8611aa0','--process-name','CampusHelpdesk','--created-after',startedAt,'--limit','20','--output','json']);
 for(const j of jobs){if(!['Successful','Faulted'].includes(j.State))continue;if(!seenJobs.has(j.Key)){
  assert.match(j.Key,/^[a-f0-9-]{36}$/i);const d=cli(['or','jobs','get',j.Key,'--no-download','--output','json','--output-filter','{State:State,OutputArguments:OutputArguments}']);
  const output=d.OutputArguments?JSON.parse(d.OutputArguments):null;seenJobs.set(j.Key,{jobKey:j.Key,state:d.State,result:output?.result});
 }const hit=seenJobs.get(j.Key);if(hit?.result?.ticket_id===ticketId&&predicate(hit.result))return hit;}
 await setTimeout(2000);
 }throw new Error('Expected delivery outcome not found in actual UiPath job outputs');}
try{
 const email=`cb-recovery-${testRun}@rgmcet.edu.in`,password=randomBytes(32).toString('hex');
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{campusbridge_test_run:testRun}});assert.equal(created.error,null);user=created.data.user;
 assert.equal((await userDb.auth.signInWithPassword({email,password})).error,null);
 const login=await fetch(`${base}/api/auth`,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'login',email,password})});assert.equal(login.status,200);cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 // Prepare a private fixture without the normal app's automatic dispatch, then inject bad context.
 const submitted=await userDb.rpc('submit_ticket',{p_request_id:randomUUID(),p_question:'How do I apply for a bonafide certificate?'});assert.equal(submitted.error,null);
 const {ticket_id:id,run_id:runId}=submitted.data;
 assert.equal((await admin.from('automation_runs').update({state:'dispatched',dispatched_at:new Date().toISOString()}).eq('id',runId).eq('ticket_id',id)).error,null);
 await deliver(id,runId,{invalidGoal:true});await waitTicket(id,'automation_error');
 const invalid=await waitOutput(id,r=>r.status==='automation_error'&&r.delivery_ack==='applied');assert.equal(invalid.result.delivery_status,'saved');results.push({case:'invalid context keeps ticket binding and saves a recoverable error',jobKey:invalid.jobKey,delivery:invalid.result.delivery_status,ack:invalid.result.delivery_ack});
 console.log('PASS: invalid context saved a bound, recoverable error.');
 await request(`/api/tickets/${id}`,{action:'retry'});await waitTicket(id,'answered');
 const recovered=await waitOutput(id,r=>r.status==='answered'&&r.delivery_ack==='applied');results.push({case:'normal student retry recovers to an approved FAQ answer',jobKey:recovered.jobKey,delivery:recovered.result.delivery_status,ack:recovered.result.delivery_ack});
 console.log('PASS: student retry recovered to a saved answer.');
 const current=await admin.from('tickets').select('active_run_id').eq('id',id).single();assert.equal(current.error,null);
 const before=await admin.from('ticket_messages').select('id',{count:'exact',head:true}).eq('ticket_id',id);assert.equal(before.error,null);
 await deliver(id,current.data.active_run_id);const duplicate=await waitOutput(id,r=>r.delivery_ack==='duplicate');assert.equal(duplicate.result.delivery_status,'saved');
 const after=await admin.from('ticket_messages').select('id',{count:'exact',head:true}).eq('ticket_id',id);assert.equal(after.error,null);assert.equal(after.count,before.count);results.push({case:'replayed callback acknowledges duplicate without another message',jobKey:duplicate.jobKey,delivery:duplicate.result.delivery_status,ack:duplicate.result.delivery_ack});
 console.log('PASS: duplicate callback acknowledged without another message.');
 await deliver(id,current.data.active_run_id,{invalidToken:true});const rejected=await waitOutput(id,r=>r.delivery_status==='failed');assert.equal(rejected.result.status,'automation_error');assert.equal((await request(`/api/tickets/${id}`)).ticket.status,'answered');results.push({case:'real rejected callback returns failed delivery and preserves the saved answer',jobKey:rejected.jobKey,delivery:rejected.result.delivery_status,ack:rejected.result.delivery_ack});
 await writeFile(new URL('../../verification/flow-recovery.json',import.meta.url),JSON.stringify({base,testRun,checkedAt:new Date().toISOString(),passed:true,cases:results,scope:'Isolated synthetic fixture; bad callback signature rather than a service outage. Actual UiPath job outputs checked.'},null,2));
 console.log(`PASS: ${results.length} live failure/retry/replay cases, checked against actual UiPath outputs.`);
}finally{if(user){const current=await admin.auth.admin.getUserById(user.id);assert.equal(current.data.user?.user_metadata.campusbridge_test_run,testRun);assert.equal((await admin.auth.admin.deleteUser(user.id)).error,null);}console.log('Cleanup: isolated synthetic recovery account and dependent records removed.');}
