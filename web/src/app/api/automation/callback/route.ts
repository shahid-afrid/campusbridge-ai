import {body,json,failure,ApiError,databaseError} from '@/lib/http';
import {serviceClient} from '@/lib/supabase';
import {isUuid,parseResult} from '@/lib/contracts';
import {verifyCallbackToken} from '@/lib/callback-token';
export async function POST(request:Request){try {
  const input=await body(request,50000);
  if(!isUuid(input.runId)||!verifyCallbackToken(input.runId,request.headers.get('x-campusbridge-callback'),process.env.CAMPUSBRIDGE_CALLBACK_SECRET||''))throw new ApiError(401,'UNAUTHORIZED','Callback authentication failed.');
  const result=parseResult(input.result);
  const {data,error}=await serviceClient().rpc('complete_automation',{p_run_id:input.runId,p_result:result});databaseError(error);
  return json({status:data});
}catch(error){return failure(error);}}
