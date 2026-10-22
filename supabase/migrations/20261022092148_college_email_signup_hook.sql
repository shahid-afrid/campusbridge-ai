begin;
create function private.college_email_signup(event jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce(event->'user'->>'email','') !~* '^[a-z0-9._%+-]{1,64}@rgmcet[.]edu[.]in$' then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Use your college email ending in @rgmcet.edu.in.'));
  end if;
  return '{}'::jsonb;
end;
$$;
grant usage on schema private to supabase_auth_admin;
revoke all on function private.college_email_signup(jsonb) from public,anon,authenticated;
grant execute on function private.college_email_signup(jsonb) to supabase_auth_admin;
commit;
