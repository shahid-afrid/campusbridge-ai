import {after} from 'next/server';
import {body,checkOrigin,requireUser,json,failure,databaseError,ApiError} from '@/lib/http';
import {isUuid,text} from '@/lib/contracts';
import {dispatchRun} from '@/lib/dispatch';
import {serviceClient} from '@/lib/supabase';
type Context={params:Promise<{id:string}>};
export async function GET(_request:Request,context:Context){try {
  const {id}=await context.params;if(!isUuid(id))throw new ApiError(404,'NOT_FOUND','Request not found.');const {db}=await requireUser();
  const ticket=await db.from('tickets').select('*').eq('id',id).maybeSingle();databaseError(ticket.error);
  if(!ticket.data)throw new ApiError(404,'NOT_FOUND','Request not found.');
  const messages=await db.from('ticket_messages').select('id,kind,body,created_at').eq('ticket_id',id).order('created_at').limit(200);databaseError(messages.error);
  // Ticket visibility was checked with the caller's RLS session before reading its run.
  const run=ticket.data.active_run_id?await serviceClient().from('automation_runs').select('state,attempt,created_at,dispatched_at,completed_at,error_code').eq('id',ticket.data.active_run_id).eq('ticket_id',id).maybeSingle():{data:null,error:null};databaseError(run.error);
  return json({ticket:ticket.data,messages:messages.data,run:run.data});
}catch(error){return failure(error);}}
export async function POST(request:Request,context:Context){try {
  checkOrigin(request);const {id}=await context.params;if(!isUuid(id))throw new Error('INVALID_INPUT');
  const {db,user}=await requireUser();const input=await body(request,50000);
  if(input.action==='retry') {
    const question=input.question===undefined?null:text(input.question,5,4000);
    const {data,error}=await db.rpc('retry_ticket',{p_ticket_id:id,p_question:question});databaseError(error);if(data.dispatch)after(()=>dispatchRun(data.run_id));return json({ok:true},202);
  }
  if(input.action==='staff') {
    const {error}=await db.rpc('staff_update_ticket',{p_ticket_id:id,p_status:text(input.status,1,30),p_body:text(input.message,1,12000)});databaseError(error);return json({ok:true});
  }
  if(input.action!=='message')throw new Error('INVALID_INPUT');
  const {error}=await db.from('ticket_messages').insert({ticket_id:id,author_id:user.id,kind:'student',body:text(input.message,1,12000)});databaseError(error);return json({ok:true},201);
}catch(error){return failure(error);}}
