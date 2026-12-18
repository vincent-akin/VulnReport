-- Phase 7: background job queue (worker claims jobs with SKIP LOCKED)
create table jobs(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, type text not null, payload jsonb not null default '{}', status text not null default 'queued' check (status in ('queued','running','done','failed')), attempts int not null default 0, max_attempts int not null default 3, run_after timestamptz not null default now(), locked_at timestamptz, last_error text, created_by uuid default auth.uid(), created_at timestamptz not null default now(), finished_at timestamptz);
create index on jobs(status, run_after);
alter table jobs enable row level security;
create policy jobs_read on jobs for select using (is_member(organization_id));
create policy jobs_ins on jobs for insert with check (has_role(organization_id,'{owner,admin,analyst}') and type='import.process' and status='queued');
create function claim_jobs(p_limit int) returns setof jobs language plpgsql security definer set search_path=public as $$
begin
 update jobs set status='queued', locked_at=null where status='running' and locked_at < now() - interval '10 minutes';
 return query update jobs set status='running', locked_at=now(), attempts=attempts+1
  where id in (select id from jobs where status='queued' and run_after<=now() order by created_at for update skip locked limit p_limit) returning *;
end $$;
revoke execute on function claim_jobs(int) from public, anon, authenticated;
grant execute on function claim_jobs(int) to service_role;
