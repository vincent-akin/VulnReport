-- Phase 1: identity, organizations, roles, assessments, imports, audit log
create extension if not exists pgcrypto;
create type org_role as enum ('owner','admin','analyst','reviewer');

create table profiles(id uuid primary key references auth.users on delete cascade, display_name text, avatar_path text, preferences jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table organizations(id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, status text not null default 'active', created_by uuid references profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table organization_memberships(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, user_id uuid not null references profiles on delete cascade, role org_role not null, status text not null default 'active', joined_at timestamptz not null default now(), unique(organization_id,user_id));
create table invitations(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, email text not null, role org_role not null, token_hash text not null unique, expires_at timestamptz not null, accepted_at timestamptz, invited_by uuid references profiles(id), created_at timestamptz not null default now());
create table assessments(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, name text not null, description text, status text not null default 'draft', scope_description text, started_at timestamptz, completed_at timestamptz, created_by uuid references profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table scan_imports(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, assessment_id uuid not null references assessments on delete cascade, source_type text not null, original_filename text not null, storage_path text, file_size_bytes bigint, checksum text, status text not null default 'queued', parser_version text, job_id text, warnings jsonb not null default '[]', created_by uuid references profiles(id), created_at timestamptz not null default now(), completed_at timestamptz);
create table audit_logs(id uuid primary key default gen_random_uuid(), organization_id uuid references organizations on delete set null, actor_id uuid, action text not null, entity_type text, entity_id uuid, previous_values jsonb, new_values jsonb, created_at timestamptz not null default now());
create index on organization_memberships(user_id);
create index on assessments(organization_id);
create index on scan_imports(organization_id, assessment_id);
create index on audit_logs(organization_id, created_at desc);

create function is_member(org uuid) returns boolean language sql security definer stable set search_path=public as $$
 select exists(select 1 from organization_memberships where organization_id=org and user_id=auth.uid() and status='active') $$;
create function has_role(org uuid, roles org_role[]) returns boolean language sql security definer stable set search_path=public as $$
 select exists(select 1 from organization_memberships where organization_id=org and user_id=auth.uid() and status='active' and role=any(roles)) $$;

create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,display_name) values(new.id, split_part(new.email,'@',1)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function create_organization(p_name text, p_slug text) returns uuid language plpgsql security definer set search_path=public as $$
declare o uuid;
begin
 if auth.uid() is null then raise exception 'not authenticated'; end if;
 insert into organizations(name,slug,created_by) values(p_name,p_slug,auth.uid()) returning id into o;
 insert into organization_memberships(organization_id,user_id,role) values(o,auth.uid(),'owner');
 insert into audit_logs(organization_id,actor_id,action,entity_type,entity_id) values(o,auth.uid(),'organization.created','organization',o);
 return o; end $$;

alter table profiles enable row level security; alter table organizations enable row level security; alter table organization_memberships enable row level security; alter table invitations enable row level security; alter table assessments enable row level security; alter table scan_imports enable row level security; alter table audit_logs enable row level security;

create policy profiles_self on profiles for all using (id=auth.uid()) with check (id=auth.uid());
create policy org_read on organizations for select using (is_member(id));
create policy org_update on organizations for update using (has_role(id,'{owner,admin}'));
create policy mem_read on organization_memberships for select using (is_member(organization_id));
create policy mem_manage on organization_memberships for all using (has_role(organization_id,'{owner,admin}')) with check (has_role(organization_id,'{owner,admin}'));
create policy inv_manage on invitations for all using (has_role(organization_id,'{owner,admin}')) with check (has_role(organization_id,'{owner,admin}'));
create policy asm_read on assessments for select using (is_member(organization_id));
create policy asm_write on assessments for all using (has_role(organization_id,'{owner,admin,analyst}')) with check (has_role(organization_id,'{owner,admin,analyst}'));
create policy imp_read on scan_imports for select using (is_member(organization_id));
create policy imp_write on scan_imports for insert with check (has_role(organization_id,'{owner,admin,analyst}'));
create policy audit_read on audit_logs for select using (has_role(organization_id,'{owner,admin}'));
-- audit_logs has no insert/update/delete policy: written only by server-side service role or security definer functions.
