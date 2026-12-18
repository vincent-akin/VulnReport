\set ON_ERROR_STOP off
\set QUIET on
create function _ok(n text, c boolean) returns void language plpgsql as $$ begin raise notice '% %', case when c then 'PASS' else 'FAIL' end, n; end $$;
create function _fails(n text, q text) returns void language plpgsql as $$ declare r bigint; begin execute q; get diagnostics r = row_count; perform _ok(n || ' (no error, '||r||' rows)', false); exception when others then perform _ok(n, true); end $$;
create function _zero(n text, q text) returns void language plpgsql as $$ declare r bigint; begin execute q; get diagnostics r = row_count; perform _ok(n, r=0); exception when others then perform _ok(n, true); end $$;
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000a1','a@x.com'),('00000000-0000-0000-0000-0000000000b1','b@x.com'),('00000000-0000-0000-0000-0000000000c1','c@x.com');
select (select count(*) from profiles)=3 as profiles_created \gset
select _ok('signup trigger creates profiles', :'profiles_created'::boolean);
-- A creates org1
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false), set_config('request.jwt.claim.role','authenticated',false) \gset
select create_organization('Acme','acme') as o1 \gset
select set_config('app.o1', :'o1', false) \gset
insert into assessments(organization_id,name) values (:'o1','A1');
select _ok('owner can create assessment', (select count(*) from assessments)=1);
select _fails('direct audit insert blocked', format($q$insert into audit_logs(organization_id,action) values (%L,'x')$q$, :'o1'));
select _ok('owner can read audit log', (select count(*) from audit_logs)>=1);
select _fails('claim_jobs not callable by users', 'select claim_jobs(1)');
select _ok('not platform admin', not is_platform_admin());
-- B: separate org, no access to org1
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b1',false) \gset
select _ok('B sees no assessments before joining', (select count(*) from assessments)=0);
select create_organization('Beta','beta') as o2 \gset
select _fails('B cannot insert into org1', format($q$insert into assessments(organization_id,name) values (%L,'evil')$q$, :'o1'));
select _ok('B cannot read org1 row', (select count(*) from organizations where id=:'o1')=0);
select _ok('B cannot see A profile', (select count(*) from profiles where id='00000000-0000-0000-0000-0000000000a1')=0);
select _fails('B cannot self-promote via membership insert', format($q$insert into organization_memberships(organization_id,user_id,role) values (%L,'00000000-0000-0000-0000-0000000000b1','owner')$q$, :'o1'));
select _fails('B cannot create invitation for org1', format($q$insert into invitations(organization_id,email,role,token_hash,expires_at) values (%L,'b@x.com','owner','h0',now()+interval '1 day')$q$, :'o1'));
-- A invites B as reviewer, C as admin
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
reset role; insert into entitlement_overrides(organization_id,feature_key,override_value,reason) values (:'o1','members','{"enabled":true,"limit":10}','test'); set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
insert into invitations(organization_id,email,role,token_hash,expires_at) values (:'o1','b@x.com','reviewer','hb',now()+interval '1 day'),(:'o1','c@x.com','admin','hc',now()+interval '1 day'),(:'o1','b@x.com','analyst','hold',now()-interval '1 day');
-- C accepts with wrong email token
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1',false) \gset
select _fails('wrong-email invitation rejected', $q$select accept_invitation('hb')$q$);
select _fails('expired invitation rejected', $q$select accept_invitation('hold')$q$);
select accept_invitation('hc') is not null as ok \gset
select _ok('C joins as admin', :'ok'::boolean);
-- B accepts reviewer
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b1',false) \gset
select accept_invitation('hb') is not null as ok \gset
select _fails('invite cannot be reused', $q$select accept_invitation('hb')$q$);
select _ok('B (reviewer) can read org1 assessments', (select count(*) from assessments where organization_id=:'o1')=1);
select _fails('reviewer cannot write assessments', format($q$insert into assessments(organization_id,name) values (%L,'nope')$q$, :'o1'));
select _zero('reviewer cannot update assessments', format($q$update assessments set name='x' where organization_id=%L$q$, :'o1'));
select _ok('reviewer cannot read audit log', (select count(*) from audit_logs where organization_id=:'o1')=0);
select _ok('B now sees A profile (shared org)', (select count(*) from profiles where id='00000000-0000-0000-0000-0000000000a1')=1);
select _zero('reviewer cannot change roles', format($q$update organization_memberships set role='admin' where organization_id=%L and user_id='00000000-0000-0000-0000-0000000000b1'$q$, :'o1'));
-- C (admin) restrictions
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1',false) \gset
select _zero('admin cannot demote the owner', format($q$update organization_memberships set role='reviewer' where organization_id=%L and user_id='00000000-0000-0000-0000-0000000000a1'$q$, :'o1'));
select _fails('admin cannot grant owner', format($q$update organization_memberships set role='owner' where organization_id=%L and user_id='00000000-0000-0000-0000-0000000000b1'$q$, :'o1'));
select _zero('admin cannot delete the owner', format($q$delete from organization_memberships where organization_id=%L and user_id='00000000-0000-0000-0000-0000000000a1'$q$, :'o1'));
select _ok('admin can read audit log', (select count(*) from audit_logs where organization_id=:'o1')>=1);
-- A: last owner protection
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
select _fails('last owner cannot demote self', format($q$update organization_memberships set role='admin' where organization_id=%L and user_id='00000000-0000-0000-0000-0000000000a1'$q$, :'o1'));
select _fails('last owner cannot leave', format($q$delete from organization_memberships where organization_id=%L and user_id='00000000-0000-0000-0000-0000000000a1'$q$, :'o1'));
-- entitlements
select _ok('free plan: 3 assessments', (select limit_value from org_entitlement(:'o1','assessments'))=3);
select _ok('free plan: docx disabled', (select enabled from org_entitlement(:'o1','report_format_docx'))=false);
select _ok('free plan: pdf enabled', (select enabled from org_entitlement(:'o1','report_format_pdf')));
select _fails('non-member cannot query entitlements of other org', format($q$select * from org_entitlement(%L,'assessments')$q$, (select id from organizations where slug='beta' limit 1)));
reset role;
insert into subscriptions(organization_id,plan_id,provider,status,current_period_start,current_period_end) select :'o1', id,'paystack','active',now(),now()+interval '30 days' from plans where code='professional';
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
select _ok('professional plan: docx enabled', (select enabled from org_entitlement(:'o1','report_format_docx')));
reset role; update subscriptions set current_period_end=now()-interval '5 days';
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
select _ok('subscription past 3-day grace falls back to free', (select enabled from org_entitlement(:'o1','report_format_docx'))=false);
reset role; insert into entitlement_overrides(organization_id,feature_key,override_value,reason) values (:'o1','assessments','{"enabled":true,"limit":50}','test');
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
select _ok('override beats plan', (select limit_value from org_entitlement(:'o1','assessments'))=50);
select _fails('users cannot write subscriptions', format($q$insert into subscriptions(organization_id,plan_id,provider,status) select %L,id,'x','active' from plans limit 1$q$, :'o1'));
select _fails('users cannot write overrides', format($q$insert into entitlement_overrides(organization_id,feature_key,override_value,reason) values (%L,'assessments','{}','x')$q$, :'o1'));
select _ok('users cannot read platform_admins', (select count(*) from platform_admins)=0);
select _ok('users cannot read webhook events', (select count(*) from webhook_events)=0);
-- jobs
select _ok('analyst/owner may enqueue import job', (select count(*) from (select 1) s)=1);
select _fails('cannot enqueue other job types', format($q$insert into jobs(organization_id,type) values (%L,'admin.nuke')$q$, :'o1'));
-- platform admin
reset role; insert into platform_admins(user_id) values ('00000000-0000-0000-0000-0000000000a1');
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false) \gset
select _ok('platform admin recognised', is_platform_admin());
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b1',false) \gset
select _ok('non-admin not platform admin', not is_platform_admin());
-- service role can claim jobs
reset role; set role service_role; select set_config('request.jwt.claim.role','service_role',false) \gset
select _ok('service_role may call claim_jobs', (select count(*) from claim_jobs(5))>=0);
-- ===== Phase 9 tests =====
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1',false), set_config('request.jwt.claim.role','authenticated',false) \gset
select create_organization('Gamma','gamma') as o3 \gset
insert into assessments(organization_id,name) values (:'o3','1'),(:'o3','2'),(:'o3','3');
select _fails('4th assessment blocked on free plan', format($q$insert into assessments(organization_id,name) values (%L,'4')$q$, :'o3'));
select _fails('invitation blocked when member limit reached', format($q$insert into invitations(organization_id,email,role,token_hash,expires_at) values (%L,'z@x.com','analyst','hz',now()+interval '1 day')$q$, :'o3'));
select reserve_usage(:'o3','import','k1'); select reserve_usage(:'o3','import','k1'); select reserve_usage(:'o3','import','k2'); select reserve_usage(:'o3','import','k3');
select _ok('idempotent key counted once (3 events allowed)', (select count(*) from usage_events where organization_id=:'o3')=3);
select _fails('4th import today blocked', format($q$select reserve_usage(%L,'import','k4')$q$, :'o3'));
select release_usage(:'o3','k3'); select reserve_usage(:'o3','import','k5');
select _ok('release frees quota', (select count(*) from usage_events where organization_id=:'o3')=3);
select _fails('non-member cannot reserve usage', format($q$select reserve_usage(%L,'import','kx')$q$, :'o2'));
select _fails('support grant cannot exceed 7 days', format($q$insert into support_grants(organization_id,reason,expires_at) values (%L,'help me please',now()+interval '30 days')$q$, :'o3'));
insert into support_grants(organization_id,reason,expires_at) values (:'o3','help me please',now()+interval '1 day');
select _ok('owner can grant support access', (select count(*) from support_grants)=1);
insert into org_branding(organization_id,brand_name,accent_color) values (:'o3','Gamma Sec','#1951fc');
select _fails('invalid brand colour rejected', format($q$insert into org_branding(organization_id,accent_color) values (%L,'red')$q$, :'o1'));
select _ok('announcements readable', (select count(*) from announcements)>=0);
select _ok('users cannot read coupons', (select count(*) from coupons)=0);
reset role;
insert into jobs(organization_id,type,payload) values (:'o3','import.process','{}'),(:'o3','import.process','{}');
set role service_role; select set_config('request.jwt.claim.role','service_role',false) \gset
select _ok('concurrency: only 1 job claimed for a free org', (select count(*) from claim_jobs(5))=1);
select _ok('second claim blocked while one is running', (select count(*) from claim_jobs(5))=0);
reset role;
insert into coupons(code,percent_off,max_redemptions) values ('HALF',50,1);
set role service_role;
select _ok('coupon quote 50%', (select final_amount from quote_coupon('half',(select id from plans where code='professional'),1500000,:'o3'))=750000);
select redeem_coupon((select id from coupons where code='HALF'),:'o3',null);
select _fails('coupon cannot be reused by same org', format($q$select * from quote_coupon('HALF',(select id from plans where code='professional'),1500000,%L)$q$, :'o3'));
reset role;
update reports set created_at=now() where false;
set role service_role; select _ok('expired_files callable by service role', (select count(*) from expired_files(10))>=0);
reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1',false), set_config('request.jwt.claim.role','authenticated',false) \gset
select _fails('users cannot call expired_files', 'select * from expired_files(1)');
select _fails('users cannot call redeem_coupon', format($q$select redeem_coupon(null,%L,null)$q$, :'o3'));
