import {requireUser,json,failure,databaseError,checkOrigin} from '@/lib/http';
import {findOpportunity} from '@/lib/opportunity-server';
type Context={params:Promise<{slug:string}>};
export async function GET(_request:Request,{params}:Context){try {
 const {db,user}=await requireUser();const {slug}=await params;const opportunity=await findOpportunity(db,slug);
 const [steps,plan]=await Promise.all([
  db.from('opportunity_steps').select('*').eq('opportunity_id',opportunity.id).order('sequence'),
  db.from('student_opportunities').select('*').eq('opportunity_id',opportunity.id).eq('student_id',user.id).maybeSingle()
 ]);
 databaseError(steps.error);databaseError(plan.error);
 const progress=plan.data?await db.from('student_step_progress').select('*').eq('enrollment_id',plan.data.id):{data:[],error:null};databaseError(progress.error);
 const ids=(progress.data||[]).map(p=>p.ticket_id).filter(Boolean);
 const tickets=ids.length?await db.from('tickets').select('id,status,updated_at,resolution').in('id',ids):{data:[],error:null};databaseError(tickets.error);
 return json({opportunity,steps:steps.data,plan:plan.data,progress:progress.data,tickets:tickets.data});
}catch(error){return failure(error);}}
export async function POST(request:Request,{params}:Context){try {
 checkOrigin(request);const {db}=await requireUser();const opportunity=await findOpportunity(db,(await params).slug);
 const {data,error}=await db.rpc('enroll_opportunity',{p_opportunity_id:opportunity.id});databaseError(error);
 return json({planId:data},201);
}catch(error){return failure(error);}}
