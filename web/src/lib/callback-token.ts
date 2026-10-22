import {createHmac,timingSafeEqual} from 'node:crypto';
export function callbackToken(runId:string,secret:string) {
  if(secret.length<32) throw new Error('CALLBACK_NOT_CONFIGURED');
  return createHmac('sha256',secret).update(`campusbridge:v1:${runId}`).digest('hex');
}
export function verifyCallbackToken(runId:string,token:unknown,secret:string):boolean {
  if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||secret.length<32) return false;
  return timingSafeEqual(Buffer.from(callbackToken(runId,secret),'hex'),Buffer.from(token,'hex'));
}
