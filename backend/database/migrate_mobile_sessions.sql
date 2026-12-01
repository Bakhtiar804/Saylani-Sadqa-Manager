-- Additive native mobile sessions. Does not alter existing web sessions or records.
CREATE TABLE IF NOT EXISTS mobile_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id VARCHAR(40) NOT NULL REFERENCES team_members(team_id) ON DELETE CASCADE,
  access_token_hash CHAR(64) NOT NULL UNIQUE,
  refresh_token_hash CHAR(64) NOT NULL UNIQUE,
  previous_refresh_token_hash CHAR(64),
  previous_refresh_rotated_at TIMESTAMPTZ,
  access_expires_at TIMESTAMPTZ NOT NULL,
  refresh_expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  rotated_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS mobile_sessions_team_active_idx ON mobile_sessions(team_id, refresh_expires_at DESC) WHERE revoked_at IS NULL;
