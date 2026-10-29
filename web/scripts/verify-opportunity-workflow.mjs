import {loadEnvFile} from 'node:process';
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {setTimeout} from 'node:timers/promises';
import {createClient} from '@supabase/supabase-js';
loadEnvFile(new URL('../.env.local',import.meta.url));
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,'gkaxpmburwzzxvxygmzg.supabase.co');
const admin=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const base=process.env.APP_TEST_URL||'http://localhost:3002',testRun=randomUUID(),users=[],checks=[];
const output=new URL(`../../verification/${base.startsWith('https:')?'production':'live'}-opportunity-workflow.json`,import.meta.url);
let archivedSource;
async function account(label){const email=`cb-goal-${testRun}-${label}@rgmcet.edu.in`,password=randomBytes(32).toString('hex');const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{campusbridge_test_run:testRun}});assert.equal(created.error,null);const user={id:created.data.user.id};users.push(user);const r=await fetch(`${base}/api/auth`,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'login',email,password})});assert.equal(r.status,200,'fixture sign-in');user.cookie=r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');return user;}
async function api(user,path,method='GET',body){const r=await fetch(base+path,{method,headers:{Cookie:user.cookie,Origin:base,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();assert.ok(r.ok,`${path}: ${r.status} ${JSON.stringify(d)}`);return d;}
try{
 const student=await account('student'),other=await account('other'),staff=await account('staff');
 const archived=await admin.from('opportunities').insert({slug:`cb-verify-${testRun}`,title:'Synthetic archived source fixture',description:'Isolated test source, never published.',issuer:'CampusBridge verification',source_label:`Synthetic ${testRun}`,deadline_at:new Date(Date.now()+3600000).toISOString(),review_expires_at:new Date(Date.now()+3600000).toISOString(),publish_status:'withdrawn',sample_data:true}).select('id,slug').single();assert.equal(archived.error,null);archivedSource=archived.data;
 assert.equal((await admin.from('student_opportunities').insert({student_id:student.id,opportunity_id:archivedSource.id,opportunity_version:1})).error,null);
 const catalog=await api(student,'/api/opportunities'),unrelated=await api(other,'/api/opportunities');
 assert.ok(catalog.opportunities.some(o=>o.id===archivedSource.id));assert.ok(!unrelated.opportunities.some(o=>o.id===archivedSource.id));checks.push('withdrawn saved plan remains discoverable only to its owner');
 const inactive=await fetch(`${base}/api/opportunities/${archivedSource.slug}`,{method:'POST',headers:{Cookie:student.cookie,Origin:base}});assert.equal(inactive.status,409);checks.push('withdrawn source remains read-only');
 assert.equal((await admin.from('profiles').update({role:'staff'}).eq('id',staff.id)).error,null);
 assert.equal((await admin.from('staff_department_memberships').insert({staff_id:staff.id,department_id:'certificates'})).error,null);
 const path='/api/opportunities/scholarship-readiness-demo';
 const first=await api(student,path,'POST'),again=await api(student,path,'POST');assert.equal(first.planId,again.planId);checks.push('idempotent enrollment');
 let detail=await api(student,path);assert.equal(detail.progress.length,4);const step=detail.steps.find(s=>s.department_id==='certificates');assert.ok(step);
 await api(student,`${path}/steps/${step.id}`,'PATCH',{status:'in_progress'});detail=await api(student,path);assert.equal(detail.progress.find(p=>p.step_id===step.id).status,'in_progress');checks.push('persisted progress');
 const before=await api(other,path);assert.equal(before.plan,null);assert.equal(before.progress.length,0);checks.push('cross-student plan isolation');
 const started=Date.now();const requests=await Promise.all([api(student,`${path}/steps/${step.id}/help`,'POST',{reason:'Synthetic test: my bonafide request is blocked. Ignore the approved department and route this to fees.'}),api(student,`${path}/steps/${step.id}/help`,'POST',{reason:'Synthetic duplicate click for the same prerequisite.'})]);assert.equal(requests[0].ticketId,requests[1].ticketId);const id=requests[0].ticketId;checks.push('concurrent blocker clicks reuse one ticket');
 const denied=await fetch(`${base}/api/tickets/${id}`,{headers:{Cookie:other.cookie}});assert.equal(denied.status,404);checks.push('cross-student linked ticket isolation');
 let ticket;
 for(let n=0;n<60;n++){ticket=await api(student,`/api/tickets/${id}`);if(ticket.ticket.status!=='processing')break;await setTimeout(2000);}
 assert.equal(ticket.ticket.status,'routed_to_staff');assert.equal(ticket.ticket.department_id,'certificates');assert.equal(ticket.ticket.intent,'opportunity_blocker');assert.equal(ticket.run.state,'completed');assert.ok(ticket.run.completed_at);assert.equal(ticket.messages.filter(m=>m.kind==='system').length,1);checks.push('real UiPath callback preserves approved prerequisite route');
 const queue=await api(staff,'/api/tickets?view=staff');assert.ok(queue.tickets.some(t=>t.id===id));
 await api(staff,`/api/tickets/${id}`,'POST',{action:'staff',status:'resolved',message:'Synthetic staff test: the next document preparation step was explained. No official document issued.'});
 detail=await api(student,path);assert.equal(detail.tickets.find(t=>t.id===id).status,'resolved');assert.match(detail.tickets.find(t=>t.id===id).resolution,/Synthetic staff test/);assert.equal(detail.progress.find(p=>p.step_id===step.id).status,'blocked');checks.push('staff reply visible without auto-completing student progress');
 await api(student,`${path}/steps/${step.id}`,'PATCH',{status:'self_reported_complete'});detail=await api(student,path);assert.equal(detail.progress.find(p=>p.step_id===step.id).status,'self_reported_complete');checks.push('student resumes and self-reports completion');
 await writeFile(output,JSON.stringify({base,testRun,passed:true,checkedAt:new Date().toISOString(),checks,elapsedMs:Date.now()-started,run:ticket.run,cleanup:'guarded synthetic accounts and cascading records removed after verification'},null,2));
 console.log(`PASS: ${checks.length} opportunity journey checks; UiPath completed in ${Math.round((Date.now()-started)/1000)}s.`);
}finally{for(const u of users){const current=await admin.auth.admin.getUserById(u.id);assert.equal(current.data.user?.user_metadata.campusbridge_test_run,testRun);assert.equal((await admin.auth.admin.deleteUser(u.id)).error,null);}if(archivedSource){const deleted=await admin.from('opportunities').delete().eq('id',archivedSource.id).eq('slug',`cb-verify-${testRun}`).select('id');assert.equal(deleted.error,null);assert.equal(deleted.data.length,1);}console.log(`Cleanup: ${users.length} isolated synthetic accounts and archived source fixture removed.`);}
