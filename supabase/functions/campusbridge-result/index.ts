import {createClient} from 'npm:@supabase/supabase-js@2.118.0';
import {isUuid,parseResult} from '../_shared/contracts.ts';
import {verifyRunToken} from '../_shared/callback-auth.ts';
const respond=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
Deno.serve(async(request:Request)=>{
 if(request.method!=='POST')return respond({error:'METHOD_NOT_ALLOWED'},405);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return respond({error:'JSON_REQUIRED'},415);
 try {
  const reader=request.body?.getReader();if(!reader)return respond({error:'INVALID_INPUT'},400);
  const parts:Uint8Array[]=[];let length=0;
  try {while(true){const next=await reader.read();if(next.done)break;length+=next.value.byteLength;if(length>50000){await reader.cancel();return respond({error:'TOO_LARGE'},413);}parts.push(next.value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  const input=JSON.parse(new TextDecoder().decode(bytes));
  const secret=Deno.env.get('CAMPUSBRIDGE_CALLBACK_SECRET')||'';
  if(!isUuid(input?.runId)||!await verifyRunToken(input.runId,request.headers.get('x-campusbridge-callback'),secret))return respond({error:'UNAUTHORIZED'},401);
  const result=parseResult(input.result);
  const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');
  const serviceKey=keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!serviceKey)return respond({error:'SETUP_REQUIRED'},503);
  const db=createClient(Deno.env.get('SUPABASE_URL')!,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.rpc('complete_automation',{p_run_id:input.runId,p_result:result});
  if(error)return respond({error:error.code==='22023'?'INVALID_RESULT':'SAVE_UNAVAILABLE'},error.code==='22023'?422:503);
  return respond({status:data});
 }catch(error){return respond({error:error instanceof SyntaxError?'INVALID_JSON':'INVALID_RESULT'},error instanceof SyntaxError?400:422);}
});
