import {loadEnvFile} from 'node:process';
import {randomBytes,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
loadEnvFile(new URL('../.env.local',import.meta.url));
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname,'gkaxpmburwzzxvxygmzg.supabase.co');
const admin=createClient(url,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const base=process.env.APP_TEST_URL||'http://localhost:3000',testRun=randomUUID();
const users=[];
try {
 for(let i=0;i<2;i++){
  const password=randomBytes(32).toString('hex');
  const email=`cb-auth-${testRun}-${i}@example.invalid`;
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{role:'admin',campusbridge_test_run:testRun}});
  assert.equal(created.error,null,'create isolated synthetic Auth fixture');
  users.push({id:created.data.user.id,email,password});
 }
 const inserted=await admin.from('tickets').insert(users.map((user,i)=>({student_id:user.id,question:`Synthetic authorization test question ${i}`}))).select('id,student_id');
 assert.equal(inserted.error,null,'create owned synthetic tickets');
 const login=await fetch(`${base}/api/auth`,{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({action:'login',email:users[0].email,password:users[0].password})});
 assert.equal(login.status,200,'real application sign-in');
 const cookies=login.headers.getSetCookie();assert.ok(cookies.length>0);assert.ok(cookies.every(cookie=>/HttpOnly/i.test(cookie)&&/SameSite=lax/i.test(cookie)));
 const cookie=cookies.map(value=>value.split(';')[0]).join('; ');
 const sessionResponse=await fetch(`${base}/api/session`,{headers:{Cookie:cookie}});assert.equal(sessionResponse.status,200);
 const session=await sessionResponse.json();assert.equal(session.user.id,users[0].id);assert.equal(session.profile.role,'student','signup metadata cannot assign admin');
 const listResponse=await fetch(`${base}/api/tickets`,{headers:{Cookie:cookie}});assert.equal(listResponse.status,200);const list=await listResponse.json();assert.equal(list.tickets.length,1);assert.equal(list.tickets[0].student_id,users[0].id);
 const other=inserted.data.find(ticket=>ticket.student_id===users[1].id);
 const forbidden=await fetch(`${base}/api/tickets/${other.id}`,{headers:{Cookie:cookie}});assert.equal(forbidden.status,404,'cross-account request hidden');
 const adminAction=await fetch(`${base}/api/articles`,{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json'},body:JSON.stringify({})});assert.equal(adminAction.status,403,'student cannot access admin operation');
 const logout=await fetch(`${base}/api/auth`,{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});assert.equal(logout.status,200);
 console.log('PASS: actual Supabase Auth → HttpOnly app session, student role default, PostgREST ticket isolation, API cross-account/admin denial and sign-out.');
} finally {
 for(const user of users){
  const current=await admin.auth.admin.getUserById(user.id);
  assert.equal(current.data.user?.user_metadata.campusbridge_test_run,testRun,'cleanup ownership guard');
  const removed=await admin.auth.admin.deleteUser(user.id);assert.equal(removed.error,null,'remove only this run’s synthetic Auth fixtures');
 }
 console.log(`Cleanup: ${users.length} synthetic accounts and their cascading ticket records removed.`);
}
