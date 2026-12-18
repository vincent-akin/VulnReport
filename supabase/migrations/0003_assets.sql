-- Phase 3: asset inventory produced by scan parsing
create table assets(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, assessment_id uuid not null references assessments on delete cascade, import_id uuid references scan_imports on delete set null, ip text not null, hostname text, os_guess text, state text not null default 'up', first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now(), unique(assessment_id, ip));
create table services(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, asset_id uuid not null references assets on delete cascade, port int not null check (port between 0 and 65535), protocol text not null, state text not null, service_name text, product text, version text, extra_info text, unique(asset_id, port, protocol));
create index on assets(organization_id, assessment_id);
create index on services(asset_id);
alter table assets enable row level security; alter table services enable row level security;
create policy assets_read on assets for select using (is_member(organization_id));
create policy assets_write on assets for all using (has_role(organization_id,'{owner,admin,analyst}')) with check (has_role(organization_id,'{owner,admin,analyst}'));
create policy svc_read on services for select using (is_member(organization_id));
create policy svc_write on services for all using (has_role(organization_id,'{owner,admin,analyst}')) with check (has_role(organization_id,'{owner,admin,analyst}'));
create policy imp_update on scan_imports for update using (has_role(organization_id,'{owner,admin,analyst}')) with check (has_role(organization_id,'{owner,admin,analyst}'));
