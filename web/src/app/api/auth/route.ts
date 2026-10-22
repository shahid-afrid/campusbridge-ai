import {sessionClient,publicAuthClient} from '@/lib/supabase';
import {body,checkOrigin,json,failure,ApiError} from '@/lib/http';
import {collegeEmail,password,otp,OTP_SECONDS} from '@/lib/auth-validation';
export async function POST(request:Request) {try {
  checkOrigin(request);const input=await body(request,5000);
  if(input.action==='logout'){const db=await sessionClient();const {error}=await db.auth.signOut();if(error)throw new ApiError(503,'AUTH_UNAVAILABLE','Please try signing out again.');return json({ok:true});}
  const email=collegeEmail(input.email);
  if(input.action==='forgot') {
    const db=publicAuthClient();const {error}=await db.auth.resetPasswordForEmail(email);
    if(error)console.error('CampusBridge recovery email request failed');
    return json({message:'If this email belongs to an account, a code will be sent. Check your inbox and spam folder.',expiresIn:OTP_SECONDS});
  }
  if(input.action==='reset') {
    const newPassword=password(input.password),token=otp(input.code),db=publicAuthClient();
    const verified=await db.auth.verifyOtp({email,token,type:'recovery'});
    if(verified.error||!verified.data.session)throw new ApiError(400,'OTP_INVALID','The code is incorrect, expired or already used. Request a new code.');
    try {
      const {error}=await db.auth.updateUser({password:newPassword});
      if(error)throw new ApiError(400,'RESET_FAILED','Password could not be changed. Request a fresh code and try a different password.');
    } finally {await db.auth.signOut({scope:'global'});}
    const session=await sessionClient();
    const signedIn=await session.auth.signInWithPassword({email,password:newPassword});
    if(signedIn.error)throw new ApiError(503,'RESET_SIGNIN_FAILED','Your password changed, but automatic sign-in failed. Sign in with the new password you just chose.');
    return json({signedIn:true,message:'Password changed and verified. You are signed in.'});
  }
  if(input.action==='verify-signup') {
    const token=otp(input.code),db=await sessionClient();
    const {data,error}=await db.auth.verifyOtp({email,token,type:'signup'});
    if(error||!data.session)throw new ApiError(400,'OTP_INVALID','The code is incorrect, expired or already used. Request a new code.');
    return json({ok:true});
  }
  if(input.action==='resend-signup') {
    const {error}=await publicAuthClient().auth.resend({type:'signup',email});
    if(error)throw new ApiError(error.status===429?429:503,'EMAIL_UNAVAILABLE','A code could not be sent. Wait a minute and try again.');
    return json({message:'Check your college inbox for a new code.',expiresIn:OTP_SECONDS});
  }
  if(input.action==='signup') {
    const {error}=await publicAuthClient().auth.signUp({email,password:password(input.password)});
    if(error)throw new ApiError(error.status===429?429:400,'SIGNUP_FAILED','Sign-up could not be completed. Check your college email, or try again later.');
    return json({message:'Enter the six-digit code from your college inbox. It expires in five minutes.',expiresIn:OTP_SECONDS});
  }
  if(input.action!=='login')throw new Error('INVALID_INPUT');
  const db=await sessionClient();const {error}=await db.auth.signInWithPassword({email,password:password(input.password)});
  if(error)throw new ApiError(401,'LOGIN_FAILED','Sign-in failed. Check your email, password and account confirmation.');
  return json({ok:true});
}catch(error){return failure(error);}}
