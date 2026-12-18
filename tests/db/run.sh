#!/usr/bin/env bash
# Applies every migration to a throwaway Postgres database and runs the row-level-security tests.
# Needs a local Postgres you can reach as a superuser (e.g. PGUSER/PGHOST set). Prints PASS/FAIL lines.
set -e; DB=${1:-vr_test}; here=$(dirname "$0")
psql -q -c "drop database if exists $DB" -c "create database $DB"
psql -q -d $DB -f "$here/supabase_stubs.sql"
for f in "$here"/../../supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d $DB -f "$f"; done
psql -d $DB -f "$here/rls.test.sql" 2>&1 | grep -E "PASS|FAIL|ERROR" | sed 's/psql:.*NOTICE:  //' | tee /tmp/rls.out
! grep -q -E "FAIL|ERROR" /tmp/rls.out
