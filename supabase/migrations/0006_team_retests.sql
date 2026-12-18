-- Phase 6: invitations flow, member safety rules, retests
create function shares_org(uid uuid) returns boolean language sql security definer stable set search_path=public as $$
 select exists(select 1 from organization_memberships a join organization_memberships b on a.organization_id=b.organization_id where a.user_id=auth.uid() and b.user_id=uid and a.status='active' and b.status='active') $$;
drop policy profiles_self on profiles;
create policy profiles_read on profiles for select using (id=auth.uid() or shares_org(id));
create policy profiles_write on profiles for update using (id=auth.uid()) with check (id=auth.uid());
create policy profiles_insert on profiles for insert with check (id=auth.uid());

drop policy mem_manage on organization_memberships;
create policy mem_manage on organization_memberships for all
 using (has_role(organization_id,'{owner,admin}') and (role<>'owner' or has_role(organization_id,'{owner}')))
 with check (has_role(organization_id,'{owner,admin}') and (role<>'owner' or has_role(organization_id,'{owner}')));
create policy mem_leave on organization_memberships for delete using (user_id=auth.uid());

create function keep_one_owner() returns trigger language plpgsql set search_path=public as $$
begin
 if ((tg_op='DELETE' and old.role='owner') or (tg_op='UPDATE' and old.role='owner' and (new.role<>'owner' or new.status<>'active')))
    and exists(select 1 from organizations where id=old.organization_id)
    and not exists(select 1 from organization_memberships where organization_id=old.organization_id and role='owner' and status='active' and id<>old.id) then
   raise exception 'organization must keep at least one owner';
 end if;
 return coalesce(new,old);
end $$;
create trigger keep_one_owner_trg before update or delete on organization_memberships for each row execute function keep_one_owner();

create function accept_invitation(p_hash text) returns uuid language plpgsql security definer set search_path=public as $$
declare i invitations%rowtype; em text;
begin
 if auth.uid() is null then raise exception 'not authenticated'; end if;
 select * into i from invitations where token_hash=p_hash and accepted_at is null and expires_at>now();
 if not found then raise exception 'invalid or expired invitation'; end if;
 select email into em from auth.users where id=auth.uid();
 if lower(em)<>lower(i.email) then raise exception 'this invitation was sent to a different email address'; end if;
 insert into organization_memberships(organization_id,user_id,role) values(i.organization_id,auth.uid(),i.role)
  on conflict (organization_id,user_id) do update set role=excluded.role, status='active';
 update invitations set accepted_at=now() where id=i.id;
 insert into audit_logs(organization_id,actor_id,action,entity_type,entity_id,new_values) values(i.organization_id,auth.uid(),'invitation.accepted','invitation',i.id,jsonb_build_object('role',i.role));
 return i.organization_id;
end $$;

create table retests(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, finding_id uuid not null references findings on delete cascade, result text not null check (result in ('passed','failed')), note text, tested_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on retests(finding_id);
alter table retests enable row level security;
create policy rt_read on retests for select using (is_member(organization_id));
create policy rt_ins on retests for insert with check (has_role(organization_id,'{owner,admin,analyst}'));
