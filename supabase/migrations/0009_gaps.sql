-- Phase 9: atomic quotas, concurrency, retention, renewals, coupons, announcements, branding, support access, CPE
create function _ent(p_org uuid, p_feature text) returns table(enabled boolean, limit_value int) language plpgsql security definer stable set search_path=public as $$
declare o jsonb; pid uuid;
begin
 select override_value into o from entitlement_overrides where organization_id=p_org and feature_key=p_feature and (expires_at is null or expires_at>now()) order by created_at desc limit 1;
 if found then return query select coalesce((o->>'enabled')::boolean,true), (o->>'limit')::int; return; end if;
 select plan_id into pid from subscriptions where organization_id=p_org and status='active' and current_period_end + interval '3 days' > now() limit 1; -- 3-day grace after period end
 if pid is null then select id into pid from plans where code='free'; end if;
 return query select pe.enabled, pe.limit_value from plan_entitlements pe where pe.plan_id=pid and pe.feature_key=p_feature;
end $$;
revoke execute on function _ent(uuid,text) from public, anon, authenticated;
create or replace function org_entitlement(p_org uuid, p_feature text) returns table(enabled boolean, limit_value int) language plpgsql security definer stable set search_path=public as $$
begin
 if auth.role() <> 'service_role' and not is_member(p_org) then raise exception 'forbidden'; end if;
 return query select e.enabled, e.limit_value from _ent(p_org, p_feature) e;
end $$;

insert into plan_entitlements(plan_id,feature_key,enabled,limit_value,limit_period)
select p.id,f.k,f.en,f.lim,f.per from plans p join (values
 ('free','imports_per_day',true,3,'day'),('free','reports_per_day',true,3,'day'),('free','concurrent_jobs',true,1,'total'),('free','retention_days',true,30,'total'),('free','report_branding',false,null,null),('free','advanced_analytics',false,null,null),
 ('learner','imports_per_day',true,15,'day'),('learner','reports_per_day',true,15,'day'),('learner','concurrent_jobs',true,2,'total'),('learner','retention_days',true,90,'total'),('learner','report_branding',false,null,null),('learner','advanced_analytics',false,null,null),
 ('professional','imports_per_day',true,60,'day'),('professional','reports_per_day',true,60,'day'),('professional','concurrent_jobs',true,3,'total'),('professional','retention_days',true,365,'total'),('professional','report_branding',true,null,null),('professional','advanced_analytics',true,null,null),
 ('team','imports_per_day',true,300,'day'),('team','reports_per_day',true,300,'day'),('team','concurrent_jobs',true,10,'total'),('team','retention_days',true,730,'total'),('team','report_branding',true,null,null),('team','advanced_analytics',true,null,null)
) as f(code,k,en,lim,per) on f.code=p.code;

-- Atomic total-count quotas: enforced by triggers under an advisory lock, so concurrent inserts cannot overshoot.
create function quota_assessments() returns trigger language plpgsql security definer set search_path=public as $$
declare e boolean; l int; n int;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.organization_id::text||':assessments',0));
 select x.enabled, x.limit_value into e, l from _ent(new.organization_id,'assessments') x;
 if not coalesce(e,false) then raise exception 'quota_exceeded: assessments are not in your plan'; end if;
 select count(*) into n from assessments where organization_id=new.organization_id;
 if l is not null and n+1>l then raise exception 'quota_exceeded: assessment limit of % reached', l; end if;
 return new; end $$;
create trigger quota_assessments_trg before insert on assessments for each row execute function quota_assessments();
create function quota_members() returns trigger language plpgsql security definer set search_path=public as $$
declare e boolean; l int; n int;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.organization_id::text||':members',0));
 select x.enabled, x.limit_value into e, l from _ent(new.organization_id,'members') x;
 select count(*) into n from organization_memberships where organization_id=new.organization_id and status='active';
 if tg_table_name='invitations' then n := n + (select count(*) from invitations where organization_id=new.organization_id and accepted_at is null and expires_at>now()); end if;
 if not coalesce(e,false) or (l is not null and n+1>l) then raise exception 'quota_exceeded: member limit of % reached', coalesce(l,0); end if;
 return new; end $$;
create trigger quota_members_trg before insert on organization_memberships for each row when (new.status='active') execute function quota_members();
create trigger quota_invites_trg before insert on invitations for each row execute function quota_members();

-- Atomic per-day and per-month usage quotas (imports, reports) with idempotency keys.
create function reserve_usage(p_org uuid, p_kind text, p_key text) returns void language plpgsql security definer set search_path=public as $$
declare per text; e boolean; l int; u bigint;
begin
 if p_kind not in ('import','report') then raise exception 'bad kind'; end if;
 if not has_role(p_org,'{owner,admin,analyst}') then raise exception 'forbidden'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||':'||p_kind,0));
 if exists(select 1 from usage_events where idempotency_key=p_key) then return; end if;
 foreach per in array array['day','month'] loop
  select x.enabled, x.limit_value into e, l from _ent(p_org, p_kind||'s_per_'||per) x;
  if not coalesce(e,false) then raise exception 'quota_exceeded: % is not in your plan', p_kind; end if;
  if l is not null then
   select coalesce(sum(quantity),0) into u from usage_events where organization_id=p_org and feature_key=p_kind and occurred_at >= (date_trunc(per, now() at time zone 'utc') at time zone 'utc');
   if u+1>l then raise exception 'quota_exceeded: % limit of % per % reached', p_kind, l, per; end if;
  end if;
 end loop;
 insert into usage_events(organization_id,feature_key,idempotency_key) values (p_org,p_kind,p_key);
end $$;
create function release_usage(p_org uuid, p_key text) returns void language sql security definer set search_path=public as $$
 delete from usage_events where organization_id=p_org and idempotency_key=p_key and has_role(p_org,'{owner,admin,analyst}') $$;

-- Per-organization concurrent job limit
create or replace function claim_jobs(p_limit int) returns setof jobs language plpgsql security definer set search_path=public as $$
declare jid uuid; rec jobs; i int;
begin
 update jobs set status='queued', locked_at=null where status='running' and locked_at < now() - interval '10 minutes';
 for i in 1..p_limit loop
  jid := null;
  select j.id into jid from jobs j where j.status='queued' and j.run_after<=now()
   and (select count(*) from jobs r where r.organization_id=j.organization_id and r.status='running') < coalesce((select e.limit_value from _ent(j.organization_id,'concurrent_jobs') e), 1)
   order by j.created_at for update of j skip locked limit 1;
  exit when jid is null;
  update jobs set status='running', locked_at=now(), attempts=attempts+1 where id=jid returning * into rec;
  return next rec;
 end loop;
 return;
end $$;

-- History retention (reports and raw scan files); findings are never deleted by retention
create function expired_files(p_limit int default 200) returns table(kind text, ref_id uuid, org_id uuid, bucket text, path text) language sql security definer stable set search_path=public as $$
 (select 'report'::text, r.id, r.organization_id, 'reports'::text, r.storage_path from reports r
   where r.created_at < now() - make_interval(days => coalesce((select x.limit_value from _ent(r.organization_id,'retention_days') x),30)))
 union all
 (select 'scan'::text, s.id, s.organization_id, 'scan-imports'::text, s.storage_path from scan_imports s
   where s.storage_path is not null and s.created_at < now() - make_interval(days => coalesce((select x.limit_value from _ent(s.organization_id,'retention_days') x),30)))
 limit p_limit $$;
revoke execute on function expired_files(int) from public, anon, authenticated; grant execute on function expired_files(int) to service_role;

-- Renewals
alter table subscriptions add column auto_renew boolean not null default true, add column reminded_at timestamptz, add column renewal_attempted_at timestamptz;
alter table payments add column coupon_id uuid, add column discount_minor_units bigint not null default 0, add column is_renewal boolean not null default false;
create table payment_methods(organization_id uuid primary key references organizations on delete cascade, provider text not null, authorization_code text not null, last4 text, card_type text, exp_month text, exp_year text, email text, updated_at timestamptz not null default now());
alter table payment_methods enable row level security; -- service role only; the code is never sent to browsers

-- Coupons
create table coupons(id uuid primary key default gen_random_uuid(), code text not null unique, percent_off int check (percent_off between 1 and 90), amount_off_minor bigint check (amount_off_minor>0), plan_id uuid references plans on delete set null, max_redemptions int, redeemed_count int not null default 0, expires_at timestamptz, active boolean not null default true, created_by uuid, created_at timestamptz not null default now(), check ((percent_off is null) <> (amount_off_minor is null)));
create table coupon_redemptions(id uuid primary key default gen_random_uuid(), coupon_id uuid not null references coupons, organization_id uuid not null references organizations on delete cascade, payment_id uuid references payments on delete set null, created_at timestamptz not null default now(), unique(coupon_id, organization_id));
alter table coupons enable row level security; alter table coupon_redemptions enable row level security;
create function quote_coupon(p_code text, p_plan uuid, p_amount bigint, p_org uuid) returns table(out_coupon_id uuid, final_amount bigint, discount_amount bigint) language plpgsql security definer set search_path=public as $$
declare c coupons; d bigint;
begin
 select * into c from coupons where lower(code)=lower(p_code) and active and (expires_at is null or expires_at>now()) and (plan_id is null or plan_id=p_plan) and (max_redemptions is null or redeemed_count<max_redemptions);
 if not found then raise exception 'invalid coupon'; end if;
 if exists(select 1 from coupon_redemptions where coupon_id=c.id and organization_id=p_org) then raise exception 'coupon already used'; end if;
 d := coalesce(p_amount*c.percent_off/100, c.amount_off_minor);
 return query select c.id, greatest(p_amount-d, 100), least(d, p_amount-100);
end $$;
create function redeem_coupon(p_coupon uuid, p_org uuid, p_payment uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 perform 1 from coupons where id=p_coupon for update;
 insert into coupon_redemptions(coupon_id,organization_id,payment_id) values (p_coupon,p_org,p_payment) on conflict do nothing;
 if found then update coupons set redeemed_count=redeemed_count+1 where id=p_coupon; end if;
end $$;
revoke execute on function quote_coupon(text,uuid,bigint,uuid), redeem_coupon(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function quote_coupon(text,uuid,bigint,uuid), redeem_coupon(uuid,uuid,uuid) to service_role;

-- Announcements
create table announcements(id uuid primary key default gen_random_uuid(), title text not null, body text not null, level text not null default 'info' check (level in ('info','warning','critical')), starts_at timestamptz not null default now(), ends_at timestamptz, active boolean not null default true, created_by uuid, created_at timestamptz not null default now());
alter table announcements enable row level security;
create policy ann_read on announcements for select to authenticated using (active and starts_at<=now() and (ends_at is null or ends_at>now()));

-- Report branding (plan check is done server-side; role check here)
create table org_branding(organization_id uuid primary key references organizations on delete cascade, brand_name text check (length(brand_name)<=80), accent_color text check (accent_color ~ '^#[0-9a-fA-F]{6}$'), footer_text text check (length(footer_text)<=200), updated_at timestamptz not null default now());
alter table org_branding enable row level security;
create policy br_read on org_branding for select using (is_member(organization_id));
create policy br_write on org_branding for all using (has_role(organization_id,'{owner,admin}')) with check (has_role(organization_id,'{owner,admin}'));

-- Customer-granted, time-limited support access (every use is written to audit_logs)
create table support_grants(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, granted_by uuid default auth.uid(), reason text not null check (length(reason)>=5), expires_at timestamptz not null, revoked_at timestamptz, created_at timestamptz not null default now(), check (expires_at <= created_at + interval '7 days'));
alter table support_grants enable row level security;
create policy sg_read on support_grants for select using (has_role(organization_id,'{owner,admin}'));
create policy sg_ins on support_grants for insert with check (has_role(organization_id,'{owner}'));
create policy sg_upd on support_grants for update using (has_role(organization_id,'{owner}')) with check (has_role(organization_id,'{owner}'));

-- CPE-based matching
alter table services add column cpe text[] not null default '{}';
