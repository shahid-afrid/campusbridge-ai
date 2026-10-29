import {requireUser,json,failure,databaseError} from '@/lib/http';
export async function GET(){try {
 const {db,user}=await requireUser();
 const [catalog,plans]=await Promise.all([
  db.from('opportunities').select('*').eq('publish_status','published').order('deadline_at').limit(30),
  db.from('student_opportunities').select('*,opportunities(*)').eq('student_id',user.id).order('created_at',{ascending:false}).limit(50)
 ]);
 databaseError(catalog.error);databaseError(plans.error);
 const opportunities=[...(catalog.data||[])];
 // Retain the caller's saved plans when a source is withdrawn from the public catalog.
 for(const plan of plans.data||[]){const source=plan.opportunities;if(source&&!opportunities.some(o=>o.id===source.id))opportunities.push(source);}
 return json({opportunities,plans:plans.data});
}catch(error){return failure(error);}}
