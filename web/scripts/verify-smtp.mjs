import {loadEnvFile} from 'node:process';
import {connect} from 'node:tls';
import {createInterface} from 'node:readline';
import {writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
loadEnvFile(new URL('../../.local/smtp.env',import.meta.url));
const password=(process.env.SMTP_PASSWORD||'').replaceAll(/\s/g,'');
assert.equal(process.env.SMTP_HOST,'smtp.gmail.com');assert.match(password,/^[a-zA-Z]{16}$/);
const socket=connect({host:'smtp.gmail.com',port:465,servername:'smtp.gmail.com',rejectUnauthorized:true});
socket.setTimeout(15000,()=>socket.destroy(new Error('SMTP_TIMEOUT')));
const lines=createInterface({input:socket,crlfDelay:Infinity})[Symbol.asyncIterator]();
async function response(expected){
 let line;
 do {const next=await lines.next();assert.equal(next.done,false,'SMTP connection ended');line=next.value;}while(/^\d{3}-/.test(line));
 assert.equal(Number(line.slice(0,3)),expected,'Unexpected SMTP response code');
}
try {
 await response(220);socket.write('EHLO campusbridge.local\r\n');await response(250);
 socket.write('AUTH PLAIN '+Buffer.from(`\0${process.env.SMTP_USER}\0${password}`).toString('base64')+'\r\n');await response(235);
 socket.write('QUIT\r\n');await response(221);
 const raw=await readFile(new URL('../../.local/smtp-config-push.log',import.meta.url),'utf8');
 const push=JSON.parse(raw.split(/\r?\n/).find(line=>line.startsWith('{"schema_version"'))||'null');
 assert.ok(push);const changes=push.services.find(service=>service.service==='auth').changes.map(path=>path.join('.'));
 assert.ok(changes.includes('auth.email.smtp.enabled'));assert.ok(changes.some(path=>path.includes('template.confirmation')));assert.ok(changes.some(path=>path.includes('template.recovery')));
 await writeFile(new URL('../../verification/smtp-verification.json',import.meta.url),JSON.stringify({host:'smtp.gmail.com',port:465,tlsCertificateVerified:true,smtpAuthenticationPassed:true,supabaseConfigurationAccepted:true,otpTemplatesApplied:true,inboxDeliveryConfirmed:false,noTestMailSent:true},null,2));
 console.log('PASS: verified TLS and SMTP authentication; Supabase accepted the sender and both templates. No test email was sent.');
} finally {socket.destroy();}
