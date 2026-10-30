import {after} from 'next/server';
import {body,checkOrigin,requireUser,json,failure,databaseError,ApiError} from '@/lib/http';
import {isUuid,text} from '@/lib/contracts';
import {dispatchRun} from '@/lib/dispatch';
import {serviceClient} from '@/lib/supabase';
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,context:Context){try {
  const {id}=await context.params;if(!isUuid(id))throw new ApiError(404,'NOT_FOUND','Request not found.');const {db}=await requireUser();
  const ticket=await db.from('tickets').select('*').eq('id',id).maybeSingle();databaseError(ticket.error);
  if(!ticket.data)throw new ApiError(404,'NOT_FOUND','Request not found.');
  const query=new URL(request.url).searchParams,time=query.get('before')||query.get('after'),cursorId=query.get('beforeId')||query.get('afterId'),newer=query.has('after');
  if((query.has('before')&&query.has('after'))||Boolean(time)!==Boolean(cursorId)||(time&&(!/^\d{4}-\d{2}-\d{2}T[0-9:.+-]+Z?$/.test(time)||time.length>40||!Number.isFinite(Date.parse(time))||!isUuid(cursorId))))throw new Error('INVALID_INPUT');
  const messages=await db.rpc('ticket_message_page',{p_ticket_id:id,p_time:time,p_id:cursorId,p_newer:newer,p_limit:51});databaseError(messages.error);
  const pageRows=(messages.data||[]).slice(0,50),hasMore=(messages.data||[]).length>50,cursor=pageRows.at(-1);
  // Ticket visibility was checked with the caller's RLS session before reading its run.
  const run=ticket.data.active_run_id?await serviceClient().from('automation_runs').select('state,attempt,created_at,dispatched_at,completed_at,error_code').eq('id',ticket.data.active_run_id).eq('ticket_id',id).maybeSingle():{data:null,error:null};databaseError(run.error);
  return json({ticket:ticket.data,messages:newer?pageRows:pageRows.reverse(),run:run.data,page:{direction:newer?'newer':'older',hasMore,time:cursor?.created_at||null,id:cursor?.id||null}});
}catch(error){return failure(error);}}
export async function POST(request:Request,context:Context){try {
  checkOrigin(request);const {id}=await context.params;if(!isUuid(id))throw new Error('INVALID_INPUT');
  const {db}=await requireUser();const input=await body(request,50000);
  if(input.action==='retry') {
    const question=input.question===undefined?null:text(input.question,1,2000);
    const {data,error}=await db.rpc('retry_ticket',{p_ticket_id:id,p_question:question});databaseError(error);if(data.dispatch)after(()=>dispatchRun(data.run_id));return json({ok:true},202);
  }
  if(input.action==='staff') {
    const {error}=await db.rpc('staff_update_ticket',{p_ticket_id:id,p_status:text(input.status,1,30),p_body:text(input.message,1,12000)});databaseError(error);return json({ok:true});
  }
  if(input.action!=='message')throw new Error('INVALID_INPUT');
  if(!isUuid(input.requestId))throw new Error('INVALID_INPUT');
  const {error}=await db.rpc('student_reply',{p_ticket_id:id,p_body:text(input.message,1,12000),p_request_id:input.requestId});databaseError(error);return json({ok:true},201);
}catch(error){return failure(error);}}
