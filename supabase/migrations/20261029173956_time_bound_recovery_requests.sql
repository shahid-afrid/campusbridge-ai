begin;
-- pg_net queues HTTP headers; queue a short-lived MAC, never the Vault signing key.
create or replace function private.dispatch_recovery_tick() returns bigint
language plpgsql security definer set search_path='' as $$
declare token text; stamp text; signature text; request_id bigint;
begin
 select decrypted_secret into token from vault.decrypted_secrets where name='campusbridge_dispatch_recovery';
 if token is null then return null; end if;
 stamp:=floor(extract(epoch from now()))::bigint::text;
 signature:=encode(extensions.hmac('campusbridge:recover:'||stamp,token,'sha256'),'hex');
 select net.http_post(url:='https://campusbridge-ai-snowy.vercel.app/api/internal/recover-dispatch',
  headers:=jsonb_build_object('Content-Type','application/json','x-campusbridge-recovery',signature,'x-campusbridge-recovery-at',stamp),
  body:='{}'::jsonb,timeout_milliseconds:=60000) into request_id;
 return request_id;
end $$;
commit;
