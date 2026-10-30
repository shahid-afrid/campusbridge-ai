import 'server-only';
import {serviceClient} from './supabase';
import {callbackToken} from './callback-token';
export async function dispatchRun(runId:string) {
  const db=serviceClient();
  const claimed=await db.rpc('claim_automation_dispatch',{p_run_id:runId});
  if(claimed.error||!claimed.data)return;
  try {
    const url=new URL(process.env.UIPATH_WEBHOOK_URL || '');
    if(url.protocol!=='https:'||url.hostname!=='cloud.uipath.com'||!process.env.UIPATH_WEBHOOK_SECRET)throw new Error('NOT_CONFIGURED');
    const callbackUrl='https://gkaxpmburwzzxvxygmzg.supabase.co/functions/v1/campusbridge-result';
    const response=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-campusbridge-secret':process.env.UIPATH_WEBHOOK_SECRET},
      body:JSON.stringify({ticketId:claimed.data.ticket_id,studentQuestion:claimed.data.question,...(claimed.data.goal_context?{goalContext:claimed.data.goal_context}:{}),runId,callbackUrl,callbackToken:callbackToken(runId,process.env.CAMPUSBRIDGE_CALLBACK_SECRET||'')}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('DISPATCH_FAILED');
  } catch {
    // A timed-out request may still run. Keep it eligible for a valid callback.
    await db.from('automation_runs').update({error_code:'DISPATCH_UNCONFIRMED'}).eq('id',runId).eq('state','dispatched');
  }
}
export async function recoverDispatches(){const db=serviceClient();const pending=await db.rpc('dispatch_candidates');if(pending.error)throw new Error('RECOVERY_UNAVAILABLE');await Promise.all((pending.data||[]).map((id:string)=>dispatchRun(id)));return pending.data?.length||0;}
