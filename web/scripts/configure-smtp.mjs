import {loadEnvFile} from 'node:process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
loadEnvFile(new URL('../../.local/smtp.env',import.meta.url));
const secret=(process.env.SMTP_PASSWORD||'').replaceAll(/\s/g,'');
assert.match(secret,/^[a-zA-Z]{16}$/,'Enter the Google app password in the private SMTP file first.');
assert.equal(process.env.SMTP_HOST,'smtp.gmail.com');assert.equal(process.env.SMTP_PORT,'465');
assert.equal(process.env.SMTP_USER,'shaikmahammadshahidafrid@gmail.com');assert.equal(process.env.SMTP_SENDER,process.env.SMTP_USER);
const root=new URL('../../',import.meta.url),workdir=new URL('.local/smtp-config/',root);
await mkdir(new URL('supabase/',workdir),{recursive:true});
const config=await readFile(new URL('supabase/config.toml',root),'utf8');
// Resolve template paths inside this private CLI workdir without copying credentials.
const templates=fileURLToPath(new URL('supabase/templates/',root)).replaceAll('\\','/');
await writeFile(new URL('supabase/config.toml',workdir),config.replaceAll('./supabase/templates/',templates)+`
[auth.email.smtp]
enabled = true
host = "smtp.gmail.com"
port = 465
user = "shaikmahammadshahidafrid@gmail.com"
pass = "env(SMTP_PASSWORD)"
admin_email = "shaikmahammadshahidafrid@gmail.com"
sender_name = "CampusBridge AI Pilot"
`);
const command=`npm.cmd exec --yes --ignore-scripts --package=supabase@2.121.0 -- supabase config push --workdir "${fileURLToPath(workdir)}" --project-ref gkaxpmburwzzxvxygmzg --yes --output-format json`;
const result=spawnSync(command,{shell:true,env:{...process.env,SMTP_PASSWORD:secret},encoding:'utf8',windowsHide:true});
await writeFile(new URL('.local/smtp-config-push.log',root),(result.stdout||'')+(result.stderr||''));
if(result.status!==0){console.error('SMTP configuration did not complete. Private diagnostics saved locally.');process.exit(1);}
console.log('SMTP and OTP templates configured in the verified CampusBridge Supabase project. Inbox delivery still needs verification.');
