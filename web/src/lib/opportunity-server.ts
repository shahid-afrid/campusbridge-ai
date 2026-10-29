import 'server-only';
import {ApiError,databaseError} from './http';
import type {sessionClient} from './supabase';
type Database=Awaited<ReturnType<typeof sessionClient>>;
export async function findOpportunity(db:Database,slug:string) {
  if(!/^[a-z0-9-]{3,80}$/.test(slug))throw new ApiError(404,'NOT_FOUND','Opportunity not found.');
  const result=await db.from('opportunities').select('*').eq('slug',slug).maybeSingle();databaseError(result.error);
  if(!result.data)throw new ApiError(404,'NOT_FOUND','Opportunity not found.');
  return result.data;
}
export async function findPlan(db:Database,opportunityId:string,userId:string) {
  const result=await db.from('student_opportunities').select('*').eq('opportunity_id',opportunityId).eq('student_id',userId).maybeSingle();databaseError(result.error);
  if(!result.data)throw new ApiError(409,'PLAN_REQUIRED','Start your action plan before updating a step.');
  return result.data;
}
