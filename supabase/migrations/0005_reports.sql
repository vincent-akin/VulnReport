-- Phase 5: generated reports built from a frozen snapshot
create table reports(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, assessment_id uuid not null references assessments on delete cascade, template text not null check (template in ('executive','technical','iso27001')), format text not null check (format in ('pdf','docx','xlsx','pptx','csv','html')), storage_path text not null, snapshot jsonb not null, created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on reports(organization_id, created_at desc);
alter table reports enable row level security;
create policy rep_read on reports for select using (is_member(organization_id));
create policy rep_ins on reports for insert with check (has_role(organization_id,'{owner,admin,analyst}'));
insert into storage.buckets(id,name,public,file_size_limit) values('reports','reports',false,52428800) on conflict do nothing;
create policy rep_files_read on storage.objects for select using (bucket_id='reports' and is_member((split_part(name,'/',1))::uuid));
create policy rep_files_write on storage.objects for insert with check (bucket_id='reports' and has_role((split_part(name,'/',1))::uuid,'{owner,admin,analyst}'));
