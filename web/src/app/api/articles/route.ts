import {requireUser,json,failure,databaseError,body,checkOrigin,ApiError} from '@/lib/http';
import {categories,text, type Category} from '@/lib/contracts';
export async function GET(){try {const {db}=await requireUser();const {data,error}=await db.from('knowledge_articles').select('*').order('title');databaseError(error);return json({articles:data});}catch(error){return failure(error);}}
export async function POST(request:Request){try {
  checkOrigin(request);const {db,profile}=await requireUser();if(profile.role!=='admin')throw new ApiError(403,'FORBIDDEN','Administrator access is required.');
  const input=await body(request,50000);if(!categories.includes(input.department as Category)||typeof input.published!=='boolean')throw new Error('INVALID_INPUT');
  const {error}=await db.rpc('admin_save_article',{p_id:text(input.id,1,80),p_title:text(input.title,1,200),p_answer:text(input.answer,1,12000),p_department:input.department,p_published:input.published});databaseError(error);return json({ok:true});
}catch(error){return failure(error);}}
