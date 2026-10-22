import {configured} from '@/lib/supabase';
import {requireUser,json,failure,ApiError} from '@/lib/http';
export async function GET() {
  if(!configured())return json({user:null,profile:null,configured:false});
  try {const {user,profile}=await requireUser();return json({user:{id:user.id,email:user.email},profile,configured:true});}
  catch(error) {if(error instanceof ApiError&&error.status===401)return json({user:null,profile:null,configured:true});return failure(error);}
}
