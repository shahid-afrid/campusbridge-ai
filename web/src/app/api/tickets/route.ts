import {after} from 'next/server';
import {body,checkOrigin,requireUser,json,failure,databaseError} from '@/lib/http';
import {isUuid,text} from '@/lib/contracts';
import {dispatchRun} from '@/lib/dispatch';
export async function GET(request:Request) {try {
  const {db,user,profile}=await requireUser();const url=new URL(request.url);const staff=url.searchParams.get('view')==='staff';
  let query=db.from('tickets').select('id,student_id,question,category,department_id,status,resolution,created_at,updated_at,assigned_to,sample_data').order('created_at',{ascending:false}).limit(100);
  if(!staff||profile.role==='student')query=query.eq('student_id',user.id);
  const {data,error}=await query;databaseError(error);return json({tickets:data});
}catch(error){return failure(error);}}
export async function POST(request:Request) {try {
  checkOrigin(request);const {db}=await requireUser();const input=await body(request,18000);
  if(!isUuid(input.requestId))throw new Error('INVALID_INPUT');const question=text(input.question,5,4000);
  const {data,error}=await db.rpc('submit_ticket',{p_request_id:input.requestId,p_question:question});databaseError(error);
  if(data.dispatch)after(()=>dispatchRun(data.run_id));return json({ticketId:data.ticket_id},202);
}catch(error){return failure(error);}}
