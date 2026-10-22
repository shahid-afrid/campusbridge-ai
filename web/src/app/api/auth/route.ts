import {sessionClient} from '@/lib/supabase';
import {body,checkOrigin,json,failure,ApiError} from '@/lib/http';
import {text} from '@/lib/contracts';
export async function POST(request:Request) {try {
  checkOrigin(request);const input=await body(request,5000);const db=await sessionClient();
  if(input.action==='logout'){const {error}=await db.auth.signOut();if(error)throw new ApiError(503,'AUTH_UNAVAILABLE','Please try signing out again.');return json({ok:true});}
  const email=text(input.email,3,254);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('INVALID_INPUT');
  // Do not trim passwords: leading/trailing whitespace may be intentional.
  if(typeof input.password!=='string'||input.password.length<12||input.password.length>128)throw new Error('INVALID_INPUT');
  if(input.action==='signup') {
    const {error}=await db.auth.signUp({email,password:input.password});
    if(error)throw new ApiError(400,'SIGNUP_FAILED','Sign-up could not be completed. Check your details or try later.');
    return json({message:'Check your email to confirm your account, then sign in.'});
  }
  if(input.action!=='login')throw new Error('INVALID_INPUT');
  const {error}=await db.auth.signInWithPassword({email,password:input.password});
  if(error)throw new ApiError(401,'LOGIN_FAILED','Sign-in failed. Check your email, password and account confirmation.');
  return json({ok:true});
}catch(error){return failure(error);}}
