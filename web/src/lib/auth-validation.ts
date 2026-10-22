export const COLLEGE_DOMAIN='rgmcet.edu.in';
export const OTP_SECONDS=300;
export function collegeEmail(value:unknown):string {
  if(typeof value!=='string')throw new Error('COLLEGE_EMAIL_REQUIRED');
  const email=value.trim().toLowerCase();
  if(!/^[a-z0-9._%+-]{1,64}@rgmcet\.edu\.in$/.test(email))throw new Error('COLLEGE_EMAIL_REQUIRED');
  return email;
}
export function password(value:unknown):string {
  if(typeof value!=='string'||value.length<12||value.length>128)throw new Error('INVALID_PASSWORD');
  return value;
}
export function otp(value:unknown):string {
  if(typeof value!=='string'||!/^\d{6}$/.test(value.trim()))throw new Error('INVALID_OTP');
  return value.trim();
}
