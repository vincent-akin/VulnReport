-- Phase 4: findings, status history, evidence
alter table services add column enriched_at timestamptz;
create table findings(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, assessment_id uuid not null references assessments on delete cascade, asset_id uuid not null references assets on delete cascade, service_id uuid references services on delete set null, cve_id text, title text not null, description text, cvss numeric(3,1), severity text not null default 'info', kev boolean not null default false, status text not null default 'candidate' check (status in ('candidate','validated','remediating','remediated','false_positive','accepted_risk')), source text not null default 'nvd_keyword', created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(service_id, cve_id));
create table finding_events(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, finding_id uuid not null references findings on delete cascade, actor_id uuid default auth.uid(), from_status text, to_status text not null, note text, created_at timestamptz not null default now());
create table finding_evidence(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, finding_id uuid not null references findings on delete cascade, storage_path text not null, filename text not null, size_bytes bigint, content_type text, uploaded_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on findings(organization_id, assessment_id, severity);
create index on finding_events(finding_id); create index on finding_evidence(finding_id);
alter table findings enable row level security; alter table finding_events enable row level security; alter table finding_evidence enable row level security;
create policy f_read on findings for select using (is_member(organization_id));
create policy f_write on findings for all using (has_role(organization_id,'{owner,admin,analyst}')) with check (has_role(organization_id,'{owner,admin,analyst}'));
create policy fe_read on finding_events for select using (is_member(organization_id));
create policy fe_ins on finding_events for insert with check (has_role(organization_id,'{owner,admin,analyst}'));
create policy ev_read on finding_evidence for select using (is_member(organization_id));
create policy ev_ins on finding_evidence for insert with check (has_role(organization_id,'{owner,admin,analyst}'));
insert into storage.buckets(id,name,public,file_size_limit) values('evidence','evidence',false,10485760) on conflict do nothing;
create policy ev_files_read on storage.objects for select using (bucket_id='evidence' and is_member((split_part(name,'/',1))::uuid));
create policy ev_files_write on storage.objects for insert with check (bucket_id='evidence' and has_role((split_part(name,'/',1))::uuid,'{owner,admin,analyst}'));
