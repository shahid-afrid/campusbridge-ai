export const categories = ['exams','fees','certificates','hostels','placements','attendance','events','other'] as const;
export type Category = typeof categories[number];
export const statusLabels: Record<string,string> = {submitted:'Submitted',processing:'Processing',answered:'Answered',needs_clarification:'Needs your reply',routed_to_staff:'With your department',in_progress:'In progress',resolved:'Resolved',closed:'Closed',automation_error:'Needs retry'};
export function isUuid(value: unknown): value is string { return typeof value==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
export function text(value: unknown,min: number,max: number): string {
  if(typeof value!=='string'||value.length>max||value.trim().length<min) throw new Error('INVALID_INPUT');
  return value.trim();
}
export type AutomationResult = {schema_version:'1.0';ticket_id:string;status:'answered'|'needs_clarification'|'referral_prepared'|'automation_error'|'invalid_input';message:string;category?:Category;intent?:string;summary?:string;source?:{id:string};sample_data:true};
export function parseResult(input: unknown): AutomationResult {
  if(!input || typeof input!=='object'||Array.isArray(input)) throw new Error('INVALID_RESULT');
  const r=input as Record<string,unknown>;
  const statuses=['answered','needs_clarification','referral_prepared','automation_error','invalid_input'];
  if(r.schema_version!=='1.0'||!isUuid(r.ticket_id)||!statuses.includes(String(r.status))||r.sample_data!==true) throw new Error('INVALID_RESULT');
  const message=text(r.message,1,12000);
  const needsCategory=['answered','needs_clarification','referral_prepared'].includes(String(r.status));
  if(needsCategory && !categories.includes(r.category as Category)) throw new Error('INVALID_CATEGORY');
  let source: {id:string}|undefined;
  if(r.status==='answered') {
    if(!r.source||typeof r.source!=='object'||Array.isArray(r.source)) throw new Error('INVALID_SOURCE');
    source={id:text((r.source as Record<string,unknown>).id,1,80)};
  }
  return {schema_version:'1.0',ticket_id:r.ticket_id,status:r.status as AutomationResult['status'],message,
    ...(needsCategory?{category:r.category as Category}:{}),
    ...(typeof r.intent==='string'?{intent:text(r.intent,0,200)}:{}),
    ...(typeof r.summary==='string'?{summary:text(r.summary,0,2000)}:{}),
    ...(source?{source}:{}),sample_data:true};
}
export type Ticket = {id:string;student_id:string;question:string;category:Category|null;department_id:string|null;status:string;resolution:string|null;created_at:string;updated_at:string;assigned_to:string|null;sample_data:boolean};
export type Message = {id:string;kind:'student'|'staff'|'system';body:string;created_at:string};
export type Article = {id:string;title:string;answer:string;department_id:Category;published:boolean;sample_data:boolean;reviewed_at:string|null};
export type Profile = {id:string;display_name:string;role:'student'|'staff'|'admin'};
