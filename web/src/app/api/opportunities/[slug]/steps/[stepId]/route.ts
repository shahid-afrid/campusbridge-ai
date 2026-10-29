import {requireUser,json,failure,databaseError,checkOrigin,body} from '@/lib/http';
import {isUuid} from '@/lib/contracts';
import {parseProgress} from '@/lib/opportunities';
import {findOpportunity,findPlan} from '@/lib/opportunity-server';
type Context={params:Promise<{slug:string;stepId:string}>};
export async function PATCH(request:Request,{params}:Context){try {
 checkOrigin(request);const {db,user}=await requireUser();const {slug,stepId}=await params;if(!isUuid(stepId))throw new Error('INVALID_INPUT');
 const input=await body(request,3000),status=parseProgress(input.status);
 const opportunity=await findOpportunity(db,slug),plan=await findPlan(db,opportunity.id,user.id);
 const {error}=await db.rpc('update_opportunity_step',{p_enrollment_id:plan.id,p_step_id:stepId,p_status:status});databaseError(error);
 return json({ok:true});
}catch(error){return failure(error);}}
