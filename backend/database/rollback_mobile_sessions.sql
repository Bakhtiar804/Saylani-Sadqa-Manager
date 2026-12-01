-- Optional rollback for database/migrate_mobile_sessions.sql.
-- Run only in the same confirmed non-production environment after native
-- sessions are no longer needed. This removes session rows and signs users out.
DROP INDEX IF EXISTS mobile_sessions_team_active_idx;
DROP TABLE IF EXISTS mobile_sessions;
