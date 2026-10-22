export async function verifyRunToken(runId:string,token:unknown,secret:string):Promise<boolean> {
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||secret.length<32)return false;
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signed=await crypto.subtle.sign('HMAC',key,encoder.encode(`campusbridge:v1:${runId}`));
 const expected=Array.from(new Uint8Array(signed),value=>value.toString(16).padStart(2,'0')).join('');
 let difference=0;for(let i=0;i<64;i++)difference|=expected.charCodeAt(i)^token.charCodeAt(i);
 return difference===0;
}
