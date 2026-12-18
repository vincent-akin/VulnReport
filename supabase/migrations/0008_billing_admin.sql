-- Phase 8: plans, entitlements, subscriptions, payments, platform admins
create table platform_admins(user_id uuid primary key references auth.users on delete cascade, created_at timestamptz not null default now());
alter table platform_admins enable row level security; -- no policies: readable only through is_platform_admin() or the service role
create function is_platform_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from platform_admins where user_id=auth.uid()) $$;

create table plans(id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, description text, status text not null default 'active', sort int not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table plan_price_versions(id uuid primary key default gen_random_uuid(), plan_id uuid not null references plans on delete cascade, currency text not null default 'NGN', amount_minor_units bigint not null check (amount_minor_units>=0), billing_interval text not null check (billing_interval in ('month','year')), effective_from timestamptz not null default now(), effective_until timestamptz, provider_price_reference text);
create table plan_entitlements(id uuid primary key default gen_random_uuid(), plan_id uuid not null references plans on delete cascade, feature_key text not null, enabled boolean not null default true, limit_value int, limit_period text check (limit_period in ('day','month','total')), unique(plan_id, feature_key));
create table subscriptions(id uuid primary key default gen_random_uuid(), organization_id uuid references organizations on delete cascade, user_id uuid references profiles on delete cascade, plan_id uuid not null references plans, price_version_id uuid references plan_price_versions, provider text not null, provider_subscription_id text, status text not null check (status in ('pending','active','past_due','canceled','expired')), current_period_start timestamptz, current_period_end timestamptz, cancel_at_period_end boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check ((organization_id is null) <> (user_id is null)));
create unique index one_active_sub_per_org on subscriptions(organization_id) where status='active' and organization_id is not null;
create table payments(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, subscription_id uuid references subscriptions, plan_id uuid not null references plans, price_version_id uuid not null references plan_price_versions, provider text not null, provider_payment_id text not null unique, amount_minor_units bigint not null, currency text not null, status text not null default 'pending' check (status in ('pending','success','failed')), created_at timestamptz not null default now());
create table webhook_events(id uuid primary key default gen_random_uuid(), provider text not null, event_key text not null, payload jsonb, created_at timestamptz not null default now(), unique(provider, event_key));
alter table webhook_events enable row level security; -- service role only
create table usage_events(id uuid primary key default gen_random_uuid(), organization_id uuid references organizations on delete cascade, user_id uuid default auth.uid(), feature_key text not null, quantity int not null default 1, idempotency_key text not null unique, occurred_at timestamptz not null default now(), metadata jsonb);
create table entitlement_overrides(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, feature_key text not null, override_value jsonb not null, reason text not null, created_by uuid, expires_at timestamptz, created_at timestamptz not null default now());
alter table plans enable row level security; alter table plan_price_versions enable row level security; alter table plan_entitlements enable row level security; alter table subscriptions enable row level security; alter table payments enable row level security; alter table usage_events enable row level security; alter table entitlement_overrides enable row level security;
create policy plans_read on plans for select to authenticated using (true);
create policy ppv_read on plan_price_versions for select to authenticated using (true);
create policy pe_read on plan_entitlements for select to authenticated using (true);
create policy sub_read on subscriptions for select using (organization_id is not null and is_member(organization_id));
create policy pay_read on payments for select using (has_role(organization_id,'{owner,admin}'));
create policy usage_read on usage_events for select using (organization_id is not null and is_member(organization_id));
-- subscriptions, payments, overrides and webhook events are written only by the server with the service role.

create function org_entitlement(p_org uuid, p_feature text) returns table(enabled boolean, limit_value int) language plpgsql security definer stable set search_path=public as $$
declare o jsonb; pid uuid;
begin
 if auth.role() <> 'service_role' and not is_member(p_org) then raise exception 'forbidden'; end if;
 select override_value into o from entitlement_overrides where organization_id=p_org and feature_key=p_feature and (expires_at is null or expires_at>now()) order by created_at desc limit 1;
 if found then return query select coalesce((o->>'enabled')::boolean,true), (o->>'limit')::int; return; end if;
 select plan_id into pid from subscriptions where organization_id=p_org and status='active' and current_period_end>now() limit 1;
 if pid is null then select id into pid from plans where code='free'; end if;
 return query select pe.enabled, pe.limit_value from plan_entitlements pe where pe.plan_id=pid and pe.feature_key=p_feature;
end $$;

-- Seed plans. Prices and limits are placeholders: change them in the admin console.
insert into plans(code,name,description,sort) values ('free','Free','Individual workspace, basic PDF reporting',0),('learner','Student / Learner Pro','Higher quotas and more report formats',1),('professional','Professional','Advanced formats and higher limits',2),('team','Team / Business','Multiple members and shared workspaces',3);
insert into plan_price_versions(plan_id,amount_minor_units,billing_interval) select id, case code when 'free' then 0 when 'learner' then 500000 when 'professional' then 1500000 else 5000000 end, 'month' from plans;
insert into plan_entitlements(plan_id,feature_key,enabled,limit_value,limit_period)
select p.id,f.k,f.en,f.lim,f.per from plans p join (values
 ('free','assessments',true,3,'total'),('free','imports_per_month',true,5,'month'),('free','import_size_mb',true,5,'total'),('free','members',true,1,'total'),('free','reports_per_month',true,3,'month'),
 ('free','report_format_pdf',true,null,null),('free','report_format_docx',false,null,null),('free','report_format_xlsx',false,null,null),('free','report_format_pptx',false,null,null),('free','report_format_csv',false,null,null),('free','report_format_html',false,null,null),
 ('learner','assessments',true,15,'total'),('learner','imports_per_month',true,30,'month'),('learner','import_size_mb',true,15,'total'),('learner','members',true,1,'total'),('learner','reports_per_month',true,30,'month'),
 ('learner','report_format_pdf',true,null,null),('learner','report_format_docx',true,null,null),('learner','report_format_xlsx',false,null,null),('learner','report_format_pptx',false,null,null),('learner','report_format_csv',true,null,null),('learner','report_format_html',true,null,null),
 ('professional','assessments',true,100,'total'),('professional','imports_per_month',true,200,'month'),('professional','import_size_mb',true,25,'total'),('professional','members',true,3,'total'),('professional','reports_per_month',true,200,'month'),
 ('professional','report_format_pdf',true,null,null),('professional','report_format_docx',true,null,null),('professional','report_format_xlsx',true,null,null),('professional','report_format_pptx',true,null,null),('professional','report_format_csv',true,null,null),('professional','report_format_html',true,null,null),
 ('team','assessments',true,1000,'total'),('team','imports_per_month',true,1000,'month'),('team','import_size_mb',true,25,'total'),('team','members',true,25,'total'),('team','reports_per_month',true,1000,'month'),
 ('team','report_format_pdf',true,null,null),('team','report_format_docx',true,null,null),('team','report_format_xlsx',true,null,null),('team','report_format_pptx',true,null,null),('team','report_format_csv',true,null,null),('team','report_format_html',true,null,null)
) as f(code,k,en,lim,per) on f.code=p.code;
