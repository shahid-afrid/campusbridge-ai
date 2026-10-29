import {NextResponse} from 'next/server';
import {sessionClient} from './supabase';
import {collegeEmail} from './auth-validation';
export class ApiError extends Error { constructor(public status:number,public code:string,message:string) {super(message);} }
export function json(value:unknown,status=200) {return NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store'}});}
export function checkOrigin(request:Request) {
  const expected=process.env.APP_URL || new URL(request.url).origin;
  if(request.headers.get('origin')!==new URL(expected).origin) throw new ApiError(403,'FORBIDDEN','This request could not be verified. Refresh the page and try again.');
}
export async function body(request:Request,max=16000):Promise<Record<string,unknown>> {
  if(!request.headers.get('content-type')?.startsWith('application/json')) throw new ApiError(415,'INVALID_INPUT','Send a JSON request.');
  const reader=request.body?.getReader(); if(!reader) throw new ApiError(400,'INVALID_INPUT','A request body is required.');
  let count=0; const parts:Uint8Array[]=[];
  try { while(true) {const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>max){await reader.cancel();throw new ApiError(413,'TOO_LARGE','This request is too large.');}parts.push(value);} }
  finally {reader.releaseLock();}
  try {const value=JSON.parse(Buffer.concat(parts).toString('utf8')); if(!value||typeof value!=='object'||Array.isArray(value)) throw new Error();return value;} catch {throw new ApiError(400,'INVALID_INPUT','Check the form and try again.');}
}
export async function requireUser() {
  const db=await sessionClient(); const {data,error}=await db.auth.getUser();
  if(error||!data.user) throw new ApiError(401,'UNAUTHORIZED','Please sign in to continue.');
  collegeEmail(data.user.email);
  const profile=await db.from('profiles').select('id,display_name,role').eq('id',data.user.id).single();
  if(profile.error) throw new ApiError(503,'PROFILE_UNAVAILABLE','Your profile could not be loaded. Please try again.');
  return {db,user:data.user,profile:profile.data};
}
export function databaseError(error:{message:string;code?:string}|null) {
  if(!error)return;
  if(error.message==='OPPORTUNITY_INACTIVE')throw new ApiError(409,'OPPORTUNITY_INACTIVE','This opportunity is expired, withdrawn or awaiting a source review. Your saved progress is still available.');
  if(error.message==='SOURCE_CHANGED')throw new ApiError(409,'SOURCE_CHANGED','The source requirements changed. Ask the pilot operator to review your existing plan before continuing.');
  if(error.message==='DEPARTMENT_UNAVAILABLE')throw new ApiError(409,'DEPARTMENT_UNAVAILABLE','The approved department route is unavailable. Please contact the pilot operator.');
  if(error.message==='RATE_LIMIT')throw new ApiError(429,'RATE_LIMIT','You can submit up to 10 requests per hour. Please try later.');
  if(error.message==='RETRY_LIMIT')throw new ApiError(409,'RETRY_LIMIT','This request has reached its retry limit. Contact the pilot operator.');
  if(error.code==='42501')throw new ApiError(403,'FORBIDDEN','You do not have access to this action.');
  if(error.code==='22023'||error.code==='23514')throw new ApiError(409,'INVALID_ACTION','This action is not available for the current request. Refresh and try again.');
  throw new ApiError(503,'DATABASE_UNAVAILABLE','This action could not be saved. Please try again.');
}
export function failure(error:unknown) {
  if(error instanceof ApiError)return json({error:{code:error.code,message:error.message}},error.status);
  if(error instanceof Error && error.message==='COLLEGE_EMAIL_REQUIRED')return json({error:{code:'COLLEGE_EMAIL_REQUIRED',message:'Use your college email ending in @rgmcet.edu.in.'}},422);
  if(error instanceof Error && error.message==='INVALID_PASSWORD')return json({error:{code:'INVALID_PASSWORD',message:'Use a password of 12–128 characters.'}},422);
  if(error instanceof Error && error.message==='INVALID_OTP')return json({error:{code:'INVALID_OTP',message:'Enter the six-digit code from your email.'}},422);
  if(error instanceof Error && ['INVALID_INPUT','INVALID_RESULT','INVALID_CATEGORY','INVALID_SOURCE'].includes(error.message))return json({error:{code:'INVALID_INPUT',message:'Check the submitted values and try again.'}},422);
  if(error instanceof Error && ['NOT_CONFIGURED','CALLBACK_NOT_CONFIGURED'].includes(error.message))return json({error:{code:'SETUP_REQUIRED',message:'The pilot connection is being configured. Please try again later.'}},503);
  console.error('CampusBridge request failed');
  return json({error:{code:'UNAVAILABLE',message:'Something went wrong. Please try again.'}},500);
}
