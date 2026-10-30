import {loadEnvFile} from 'node:process';
import {cp,mkdir,readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
loadEnvFile(new URL('../.env.local',import.meta.url));
try {loadEnvFile(new URL('../../.local/smtp.env',import.meta.url));}catch(error){if(error.code!=='ENOENT')throw error;}
const root=new URL('../../',import.meta.url),version=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version,stage=new URL(`.local/source-${version}/`,root);
const blocked=new Set(['node_modules','userProfile','.next','.git','.local','.temp','.vercel']);
const allowed=source=>{const parts=source.replaceAll('\\','/').split('/');return !parts.some(p=>blocked.has(p)||p.startsWith('.env')&&p!=='.env.example'||p.endsWith('.tsbuildinfo')||p.endsWith('.log'));};
await mkdir(stage,{recursive:true});
for(const name of ['README.md','PROJECT_STATUS.md','.gitignore','.github','CampusBridgeAI','web','supabase'])await cp(new URL(name,root),new URL(name,stage),{recursive:true,filter:allowed});
await mkdir(new URL('verification/',stage),{recursive:true});
for(const name of ['read-load.json','read-load-report.md','capacity-plan.md','github-ci.json'])await cp(new URL(`verification/${name}`,root),new URL(`verification/${name}`,stage));
for(const name of ['live-workflow.json','production-workflow.json','live-opportunity-workflow.json','production-opportunity-workflow.json','flow-recovery.json','flow-hardening.md','production-reliability.json','reliability-release.md','reliability-ui','opportunity-completion','supabase-operations-cloud.json','supabase-security-advisors.json','supabase-config-verification.json','auth-otp-config.json','auth-otp-verification.json','auth-inbox-verification.json','smtp-verification.json','recovery-delivery-incident.json','webhook-input.test.mjs','webhook-verification.json','verification-summary.json','ui-academic'])await cp(new URL(`verification/${name}`,root),new URL(`verification/${name}`,stage),{recursive:true});
const secrets=['SUPABASE_SECRET_KEY','UIPATH_WEBHOOK_SECRET','CAMPUSBRIDGE_CALLBACK_SECRET'].map(key=>{assert.ok(process.env[key]);return Buffer.from(process.env[key]);});
if(process.env.SMTP_PASSWORD)secrets.push(Buffer.from(process.env.SMTP_PASSWORD.replaceAll(/\s/g,'')));
async function scan(dir){let count=0;for(const item of await readdir(dir,{withFileTypes:true})){
 const path=new URL(item.name+(item.isDirectory()?'/':''),dir);
 assert.ok(!item.isSymbolicLink(),'No symlinks in source delivery');
 if(item.isDirectory())count+=await scan(path);else{const bytes=await readFile(path);for(const secret of secrets)assert.equal(bytes.includes(secret),false,'Secret detected in '+fileURLToPath(path));count++;}
}return count;}
const count=await scan(stage);
console.log(`Prepared ${count} source/evidence files; private directories excluded and actual credential-value scan passed.`);
