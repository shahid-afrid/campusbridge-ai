import {loadEnvFile} from 'node:process';
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {setTimeout} from 'node:timers/promises';
import {createClient} from '@supabase/supabase-js';
loadEnvFile(new URL('../.env.local',import.meta.url));
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname,'gkaxpmburwzzxvxygmzg.supabase.co');
const admin=createClient(url,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const base=process.env.APP_TEST_URL||'http://localhost:3000',testRun=randomUUID(),users=[],evidence=[];
const evidenceFile=new URL(`../../verification/${base.startsWith('https:')?'production':'live'}-workflow.json`,import.meta.url);
async function account(label){
 const password=randomBytes(32).toString('hex'),email=`cb-flow-${testRun}-${label}@rgmcet.edu.in`;
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{campusbridge_test_run:testRun}});
 assert.equal(created.error,null,'create isolated workflow fixture');
 const user={id:created.data.user.id,email,password};users.push(user);
 const response=await fetch(`${base}/api/auth`,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'login',email,password})});
 assert.equal(response.status,200,'fixture app sign-in');
 user.cookie=response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');return user;
}
async function api(user,path,data){
 const options={method:data?'POST':'GET',headers:{Cookie:user.cookie,Origin:base,'Content-Type':'application/json',Connection:'close'},...(data?{body:JSON.stringify(data)}:{})};
 let response;
 // Retry only reads or ticket submissions whose existing request ID makes replay safe.
 for(let attempt=0;attempt<3;attempt++){try{response=await fetch(`${base}${path}`,options);break;}catch(error){if(attempt===2||(data&&!(path==='/api/tickets'&&data.requestId)))throw error;await setTimeout(500);}}
 const result=await response.json();assert.ok(response.ok,`API ${path}: ${response.status} ${JSON.stringify(result)}`);return result;
}
try {
 const denied=await fetch(`${url}/functions/v1/campusbridge-result`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:randomUUID(),result:{}})});
 assert.equal(denied.status,401,'Edge rejects unsigned delivery');
 const student=await account('student'),staff=await account('staff');
 assert.equal((await admin.from('profiles').update({role:'staff'}).eq('id',staff.id)).error,null);
 assert.equal((await admin.from('staff_department_memberships').insert({staff_id:staff.id,department_id:'fees'})).error,null);
 for(const [label,question,status] of [
  ['faq','How do I apply for a bonafide certificate?','answered'],
  ['staff','My tuition fee payment is debited but my student record says unpaid. Please investigate.','routed_to_staff'],
  ['clarify','I need help with something.','needs_clarification']
 ]){
  const requestId=randomUUID(),started=Date.now();
  const created=await api(student,'/api/tickets',{requestId,question});
  const duplicate=await api(student,'/api/tickets',{requestId,question});assert.equal(duplicate.ticketId,created.ticketId,'idempotent submission');
  let detail;
  for(let n=0;n<45;n++){
   detail=await api(student,`/api/tickets/${created.ticketId}`);
   if(detail.ticket.status!=='processing')break;
   await setTimeout(2000);
  }
  const run=await admin.from('automation_runs').select('state,error_code').eq('ticket_id',created.ticketId).single();
  assert.equal(run.error,null);
  evidence.push({case:label,ticketId:created.ticketId,status:detail.ticket.status,run:run.data,elapsedMs:Date.now()-started,messages:detail.messages.map(m=>({kind:m.kind,body:m.body}))});
  await writeFile(evidenceFile,JSON.stringify({base,testRun,cases:evidence},null,2));
  assert.equal(detail.ticket.status,status,`${label}: actual student → UiPath → Edge → persisted result; run ${JSON.stringify(run.data)}`);
  assert.equal(run.data.state,'completed');
  assert.equal(detail.messages.filter(m=>m.kind==='system').length,1,'one persisted callback message');
  if(label==='faq')assert.match(detail.ticket.resolution,/DEMO POLICY/);
  if(label==='staff'){
   const queue=await api(staff,'/api/tickets?view=staff');assert.equal(queue.tickets.some(t=>t.id===created.ticketId),true);
   await api(staff,`/api/tickets/${created.ticketId}`,{action:'staff',status:'resolved',message:'Synthetic pilot test: staff reviewed this request.'});
   const resolved=await api(student,`/api/tickets/${created.ticketId}`);assert.equal(resolved.ticket.status,'resolved');assert.equal(resolved.messages.at(-1).kind,'staff');
   evidence.at(-1).staffReplyVerified=true;
  }
  console.log(`PASS: ${label} → ${status} (${Math.round((Date.now()-started)/1000)}s)`);
 }
 await writeFile(evidenceFile,JSON.stringify({base,testRun,passed:true,cases:evidence},null,2));
} finally {
 for(const user of users){
  if(user.cookie)await api(user,'/api/auth',{action:'logout'});
  const current=await admin.auth.admin.getUserById(user.id);assert.equal(current.data.user?.user_metadata.campusbridge_test_run,testRun);
  const removed=await admin.auth.admin.deleteUser(user.id);assert.equal(removed.error,null,'guarded fixture cleanup');
 }
 console.log(`Cleanup: ${users.length} synthetic accounts and cascading records removed.`);
}
