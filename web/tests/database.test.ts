import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('PostgreSQL executes migrations and the access/workflow abuse cases',async()=>{
 const db=new PGlite();
 try {
  // Only the Supabase-managed Auth boundary is reproduced here; RLS and SQL are real PostgreSQL.
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create role supabase_auth_admin;
   create schema auth;grant usage on schema auth to authenticated;
   create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
   create function auth.uid() returns uuid language sql stable as $$select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid$$;
  `);
  await db.exec('create publication supabase_realtime;');
  for(const name of ['20261022000100_campusbridge.sql'])await db.exec(await readFile(new URL(`../../supabase/migrations/${name}`,import.meta.url),'utf8'));
  const access=await db.exec(await readFile(new URL('../../supabase/tests/access.sql',import.meta.url),'utf8'));
  assert.match(JSON.stringify(access.at(-1)?.rows),/PASS:/);
  await db.exec(await readFile(new URL('../../supabase/migrations/20261022000200_ticket_operations.sql',import.meta.url),'utf8'));
  await db.exec('create function public.rls_auto_enable() returns void language sql security definer as $$select$$;');
  await db.exec(await readFile(new URL('../../supabase/migrations/20261022085400_restrict_auto_rls_function.sql',import.meta.url),'utf8'));
  const grants=await db.query<{anon:boolean;authenticated:boolean}>(`select has_function_privilege('anon','public.rls_auto_enable()','execute') as anon,has_function_privilege('authenticated','public.rls_auto_enable()','execute') as authenticated`);
  assert.deepEqual(grants.rows,[{anon:false,authenticated:false}]);
  await db.exec(await readFile(new URL('../../supabase/migrations/20261022092148_college_email_signup_hook.sql',import.meta.url),'utf8'));
  await db.exec('set role supabase_auth_admin;');
  const college=await db.query<{result:object}>('select private.college_email_signup($1::jsonb) as result',[JSON.stringify({user:{email:'student@rgmcet.edu.in'}})]);
  assert.deepEqual(college.rows,[{result:{}}]);
  for(const email of ['student@gmail.com','student@rgmcet.edu.in.evil.com','student@sub.rgmcet.edu.in','student@rgmcet.edu.in@evil.com','']){
   const rejected=await db.query<{result:{error:{http_code:number}}}>('select private.college_email_signup($1::jsonb) as result',[JSON.stringify({user:{email}})]);
   assert.equal(rejected.rows[0].result.error.http_code,403);
  }
  await db.exec('reset role;');
  const hookGrant=await db.query<{anon:boolean;authenticated:boolean}>(`select has_function_privilege('anon','private.college_email_signup(jsonb)','execute') as anon,has_function_privilege('authenticated','private.college_email_signup(jsonb)','execute') as authenticated`);
  assert.deepEqual(hookGrant.rows,[{anon:false,authenticated:false}]);
  await db.exec(await readFile(new URL('../../supabase/migrations/20261029134338_opportunity_completion.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../supabase/migrations/20261029172907_reliable_conversations.sql',import.meta.url),'utf8'));
  const opportunityChecks=await db.exec(await readFile(new URL('../../supabase/tests/opportunities.sql',import.meta.url),'utf8'));
  assert.match(JSON.stringify(opportunityChecks.at(-1)?.rows),/PASS:/);
  const operations=await db.exec(await readFile(new URL('../../supabase/tests/operations.sql',import.meta.url),'utf8'));
  assert.match(JSON.stringify(operations.at(-1)?.rows),/PASS:/);
  const reliability=await db.exec(await readFile(new URL('../../supabase/tests/reliability.sql',import.meta.url),'utf8'));
  assert.match(JSON.stringify(reliability.at(-1)?.rows),/PASS:/);
  const clean=await db.query<{users:number;tickets:number}>(`select (select count(*)::int from auth.users) as users,(select count(*)::int from public.tickets) as tickets`);
  assert.deepEqual(clean.rows,[{users:0,tickets:0}]);
 } finally {await db.close();}
});
