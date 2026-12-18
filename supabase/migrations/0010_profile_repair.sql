-- Fix: accounts created before the signup trigger existed have no profile row, which made organization creation fail.
insert into profiles(id, display_name) select u.id, split_part(u.email,'@',1) from auth.users u where not exists (select 1 from profiles p where p.id=u.id);
create or replace function create_organization(p_name text, p_slug text) returns uuid language plpgsql security definer set search_path=public as $$
declare o uuid;
begin
 if auth.uid() is null then raise exception 'not authenticated'; end if;
 insert into profiles(id, display_name) select u.id, split_part(u.email,'@',1) from auth.users u where u.id=auth.uid() on conflict (id) do nothing;
 insert into organizations(name,slug,created_by) values(p_name,p_slug,auth.uid()) returning id into o;
 insert into organization_memberships(organization_id,user_id,role) values(o,auth.uid(),'owner');
 insert into audit_logs(organization_id,actor_id,action,entity_type,entity_id) values(o,auth.uid(),'organization.created','organization',o);
 return o; end $$;
