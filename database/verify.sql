-- Expect seven rows, all true for rls_enabled, false for anon/auth and true for service_role.
select c.relname, c.relrowsecurity as rls_enabled,
 has_table_privilege('anon',c.oid,'SELECT') as anon_read,
 has_table_privilege('authenticated',c.oid,'SELECT') as auth_read,
 has_table_privilege('service_role',c.oid,'SELECT') as backend_read
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('mt_customers','mt_properties','mt_service_catalog','mt_messages','mt_requests','mt_consent_records','mt_service_media')
order by c.relname;
select count(*) as catalog_count, count(*) filter(where active) as active_count from public.mt_service_catalog;
