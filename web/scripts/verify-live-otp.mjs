import {loadEnvFile} from 'node:process';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
loadEnvFile(new URL('../.env.local',import.meta.url));
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;assert.equal(new URL(url).hostname,'gkaxpmburwzzxvxygmzg.supabase.co');
const admin=createClient(url,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const base=process.env.APP_TEST_URL||'http://localhost:3000',testRun=randomUUID(),email=`cb-otp-${testRun}@rgmcet.edu.in`,users=[],sessions=[];
const originalPassword=randomBytes(24).toString('hex'),newPassword=randomBytes(24).toString('hex');
async function api(data){return fetch(`${base}/api/auth`,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(data)});}
async function recovery(){const response=await admin.auth.admin.generateLink({type:'recovery',email});assert.equal(response.error,null,'generate private recovery fixture, no email sent');return response.data.properties.email_otp;}
try {
 for(const action of ['signup','login','forgot','verify-signup','reset','resend-signup']){
  const response=await api({action,email:'blocked@gmail.com',password:originalPassword,code:'123456'});assert.equal(response.status,422,`${action}: personal email denied`);
 }
 const rejected=await fetch(`${url}/auth/v1/signup`,{method:'POST',headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:`cb-deny-${testRun}@example.invalid`,password:originalPassword})});
 assert.equal(rejected.status,403,'direct Supabase signup cannot bypass college domain hook');
 const signup=await admin.auth.admin.generateLink({type:'signup',email,password:originalPassword,options:{data:{campusbridge_test_run:testRun}}});
 assert.equal(signup.error,null,'create isolated unconfirmed signup token without sending mail');users.push(signup.data.user.id);
 const signupCode=signup.data.properties.email_otp;assert.match(signupCode,/^\d{6}$/);
 const unconfirmed=await api({action:'login',email,password:originalPassword});assert.equal(unconfirmed.status,401,'unverified signup cannot sign in');
 const wrong=await api({action:'verify-signup',email,code:signupCode.slice(0,5)+((Number(signupCode[5])+1)%10)});assert.equal(wrong.status,400,'wrong signup OTP rejected');
 const verified=await api({action:'verify-signup',email,code:signupCode});assert.equal(verified.status,200,'signup OTP verifies and establishes session');sessions.push(verified.headers.getSetCookie().map(c=>c.split(';')[0]).join('; '));
 assert.ok(verified.headers.getSetCookie().every(c=>/HttpOnly/i.test(c)&&/SameSite=lax/i.test(c)));
 const reused=await api({action:'verify-signup',email,code:signupCode});assert.equal(reused.status,400,'signup OTP cannot be reused');
 const resetCode=await recovery();
 const wrongType=await api({action:'reset',email,password:newPassword,code:signupCode});assert.equal(wrongType.status,400,'signup code cannot reset password');
 const reset=await api({action:'reset',email,password:newPassword,code:resetCode});assert.equal(reset.status,200,'recovery code changes password');
 assert.equal((await reset.json()).signedIn,true,'new password is verified and signs the user in after reset');
 const resetCookies=reset.headers.getSetCookie();assert.ok(resetCookies.length>0,'reset establishes a fresh normal session after verifying the new password');assert.ok(resetCookies.every(c=>/HttpOnly/i.test(c)&&/SameSite=lax/i.test(c)));sessions.push(resetCookies.map(c=>c.split(';')[0]).join('; '));
 const resetSession=await fetch(`${base}/api/session`,{headers:{Cookie:sessions.at(-1)}});assert.equal(resetSession.status,200);assert.equal((await resetSession.json()).user?.id,users[0],'new reset session can load the verified student workspace');
 const reusedReset=await api({action:'reset',email,password:originalPassword,code:resetCode});assert.equal(reusedReset.status,400,'recovery code cannot be reused');
 assert.equal((await api({action:'login',email,password:originalPassword})).status,401,'old password no longer works');
 const login=await api({action:'login',email,password:newPassword});assert.equal(login.status,200);sessions.push(login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; '));
 const expiredCode=await recovery();
 // Backdate only this run's disposable fixture, instead of waiting five minutes.
 const root=new URL('../../',import.meta.url),sql=new URL('.local/expire-otp-fixture.sql',root);await mkdir(new URL('.local/',root),{recursive:true});
 await writeFile(sql,`update auth.users set recovery_sent_at=now()-interval '6 minutes' where id='${users[0]}'::uuid and raw_user_meta_data->>'campusbridge_test_run'='${testRun}';`);
 const command=`npm.cmd exec --yes --ignore-scripts --package=supabase@2.121.0 -- supabase db query --linked --project-ref gkaxpmburwzzxvxygmzg --file "${fileURLToPath(sql)}" --output-format json`;
 const backdated=spawnSync(command,{shell:true,encoding:'utf8',windowsHide:true,cwd:fileURLToPath(root)});assert.equal(backdated.status,0,'backdate guarded synthetic OTP fixture');
 const expired=await api({action:'reset',email,password:originalPassword,code:expiredCode});assert.equal(expired.status,400,'code older than five minutes is rejected');
 await writeFile(new URL('../../verification/auth-otp-verification.json',import.meta.url),JSON.stringify({base,passed:true,testRun,checks:['exact college domain at app and direct Supabase signup','email confirmation required','six-digit signup OTP','wrong code rejection','one-time signup OTP','recovery type isolation','password change and old-password rejection','verified new password establishes a fresh HttpOnly session','one-time recovery OTP','expired recovery OTP rejection'],emailDeliveryTested:false},null,2));
 console.log('PASS: live college domain enforcement, signup/recovery OTP verification, one-time codes, password reset and expired-code rejection. No email was sent by these synthetic token tests.');
}finally{
 for(const cookie of sessions)await fetch(`${base}/api/auth`,{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});
 for(const id of users){const current=await admin.auth.admin.getUserById(id);assert.equal(current.data.user?.user_metadata.campusbridge_test_run,testRun);assert.equal((await admin.auth.admin.deleteUser(id)).error,null);}
 console.log(`Cleanup: ${users.length} synthetic OTP account(s) removed.`);
}
