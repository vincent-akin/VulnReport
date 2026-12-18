-- Phase 2: private storage for scan files and a safe audit writer
insert into storage.buckets(id,name,public,file_size_limit) values('scan-imports','scan-imports',false,26214400) on conflict do nothing;
-- Object path convention: <organization_id>/<assessment_id>/<uuid>.xml
create policy scan_files_read on storage.objects for select using (bucket_id='scan-imports' and is_member((split_part(name,'/',1))::uuid));
create policy scan_files_write on storage.objects for insert with check (bucket_id='scan-imports' and has_role((split_part(name,'/',1))::uuid,'{owner,admin,analyst}'));
create function write_audit(p_org uuid, p_action text, p_type text, p_id uuid, p_new jsonb default null) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_member(p_org) then raise exception 'forbidden'; end if;
 insert into audit_logs(organization_id,actor_id,action,entity_type,entity_id,new_values) values(p_org,auth.uid(),p_action,p_type,p_id,p_new);
end $$;
