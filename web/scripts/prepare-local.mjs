import {readFile,writeFile,access} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const envPath=new URL('../.env.local',import.meta.url);
try {await access(envPath);console.log('Existing .env.local preserved.');process.exit(0);} catch {}
const config=JSON.parse(await readFile(new URL('../../.local/webhook-config.json',import.meta.url),'utf8'));
const webhookUrl=config.Data?.WebhookUrl;
if(typeof webhookUrl!=='string'||new URL(webhookUrl).hostname!=='cloud.uipath.com')throw new Error('Expected existing UiPath webhook configuration.');
const webhookSecret=(await readFile(new URL('../../.local/campusbridge-webhook-secret.txt',import.meta.url),'utf8')).trim();
if(!/^[a-fA-F0-9]{64}$/.test(webhookSecret))throw new Error('Expected existing webhook header secret.');
const values={NEXT_PUBLIC_SUPABASE_URL:'https://gkaxpmburwzzxvxygmzg.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'',SUPABASE_SECRET_KEY:'',APP_URL:'http://localhost:3000',UIPATH_WEBHOOK_URL:webhookUrl,UIPATH_WEBHOOK_SECRET:webhookSecret,CAMPUSBRIDGE_CALLBACK_SECRET:randomBytes(32).toString('hex')};
await writeFile(envPath,Object.entries(values).map(([key,value])=>`${key}=${value}`).join('\n')+'\n',{flag:'wx'});
console.log('Private local configuration prepared. Existing webhook credentials were reused without printing them. Supabase publishable and server secret keys are still required.');
