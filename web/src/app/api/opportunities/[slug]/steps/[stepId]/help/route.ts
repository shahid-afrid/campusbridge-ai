import {after} from 'next/server';
import {requireUser,json,failure,databaseError,checkOrigin,body} from '@/lib/http';
import {isUuid,text} from '@/lib/contracts';
import {findOpportunity,findPlan} from '@/lib/opportunity-server';
import {dispatchRun} from '@/lib/dispatch';
type Context={params:Promise<{slug:string;stepId:string}>};
export async function POST(request:Request,{params}:Context){try {
 checkOrigin(request);const {db,user}=await requireUser();const {slug,stepId}=await params;if(!isUuid(stepId))throw new Error('INVALID_INPUT');
 const input=await body(request,8000),reason=text(input.reason,5,1500);
 const opportunity=await findOpportunity(db,slug),plan=await findPlan(db,opportunity.id,user.id);
 const {data,error}=await db.rpc('request_step_help',{p_enrollment_id:plan.id,p_step_id:stepId,p_reason:reason});databaseError(error);
 if(data.dispatch)after(()=>dispatchRun(data.run_id));
 return json({ticketId:data.ticket_id},data.dispatch?202:200);
}catch(error){return failure(error);}}
