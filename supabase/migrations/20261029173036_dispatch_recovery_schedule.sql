begin;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
revoke all on net.http_request_queue,net._http_response from public,anon,authenticated;

-- A derived worker token can start bounded recovery only; it cannot sign ticket callbacks.
create function public.configure_dispatch_recovery(p_token text) returns void
language plpgsql security definer set search_path='' as $$
declare secret_id uuid;
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 select id into secret_id from vault.secrets where name='campusbridge_dispatch_recovery';
 if secret_id is null then perform vault.create_secret(p_token,'campusbridge_dispatch_recovery');
 else perform vault.update_secret(secret_id,p_token); end if;
end $$;
revoke all on function public.configure_dispatch_recovery(text) from public,anon,authenticated;
grant execute on function public.configure_dispatch_recovery(text) to service_role;

create function private.dispatch_recovery_tick() returns bigint
language plpgsql security definer set search_path='' as $$
declare token text; request_id bigint;
begin
 select decrypted_secret into token from vault.decrypted_secrets where name='campusbridge_dispatch_recovery';
 if token is null then return null; end if;
 select net.http_post(url:='https://campusbridge-ai-snowy.vercel.app/api/internal/recover-dispatch',
  headers:=jsonb_build_object('Content-Type','application/json','x-campusbridge-recovery',token),
  body:='{}'::jsonb,timeout_milliseconds:=60000) into request_id;
 return request_id;
end $$;
revoke all on function private.dispatch_recovery_tick() from public,anon,authenticated,service_role;
select cron.schedule('campusbridge-dispatch-recovery','* * * * *','select private.dispatch_recovery_tick();');
commit;
