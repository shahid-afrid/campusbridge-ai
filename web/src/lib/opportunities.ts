export const progressStates=['not_started','in_progress','blocked','self_reported_complete'] as const;
export type ProgressState=typeof progressStates[number];
export const progressLabels:Record<ProgressState,string>={not_started:'Not started',in_progress:'In progress',blocked:'Blocked',self_reported_complete:'Done — self-reported'};
export type Opportunity={id:string;slug:string;title:string;description:string;issuer:string;source_label:string;source_url:string|null;application_url:string|null;deadline_at:string;timezone:string;reviewed_at:string;review_expires_at:string;version:number;publish_status:'draft'|'published'|'withdrawn';sample_data:boolean};
export type OpportunityStep={id:string;opportunity_id:string;sequence:number;title:string;instructions:string;department_id:string|null;required:boolean};
export type StepProgress={id:string;enrollment_id:string;step_id:string;status:ProgressState;note:string;ticket_id:string|null;updated_at:string};
export type StudentPlan={id:string;student_id:string;opportunity_id:string;opportunity_version:number;created_at:string};
export type GoalContext={kind:'opportunity_blocker';opportunity_id:string;step_id:string;opportunity_title:string;step_title:string;department:string;source_version:number;sample_data:boolean};
export type RunSummary={state:string;attempt:number;created_at:string;dispatched_at:string|null;completed_at:string|null;error_code:string|null};
export function availability(opportunity:Opportunity,now=Date.now()):{active:boolean;message:string} {
  if(opportunity.publish_status!=='published')return {active:false,message:'This opportunity is no longer published. Your saved progress remains available.'};
  const deadline=Date.parse(opportunity.deadline_at),review=Date.parse(opportunity.review_expires_at);
  if(!Number.isFinite(deadline)||!Number.isFinite(review))return {active:false,message:'The source dates need review before you continue.'};
  if(deadline<=now)return {active:false,message:'The deadline has passed. Saved progress is shown for reference.'};
  if(review<=now)return {active:false,message:'This guidance needs a source review before you continue.'};
  return {active:true,message:'Reviewed guidance available'};
}
export function parseProgress(value:unknown):ProgressState {
  if(!progressStates.includes(value as ProgressState))throw new Error('INVALID_INPUT');
  return value as ProgressState;
}
