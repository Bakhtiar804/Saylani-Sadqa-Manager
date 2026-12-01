import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { getDatabasePool } from '@/lib/db';
import type { UserSession } from '@/lib/session';
import { isCurrentLoginSession } from '@/lib/admin-accounts';

const ACCESS_SECONDS = 15 * 60;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const token = () => randomBytes(32).toString('base64url');

export async function issueMobileSession(user: UserSession) {
  const accessToken = token(), refreshToken = token();
  const { rows: [session] } = await getDatabasePool().query<{ access_expires_at: Date; refresh_expires_at: Date }>(`INSERT INTO mobile_sessions(team_id,access_token_hash,refresh_token_hash,access_expires_at,refresh_expires_at)
    VALUES($1,$2,$3,CURRENT_TIMESTAMP + INTERVAL '15 minutes',CURRENT_TIMESTAMP + INTERVAL '30 days')
    RETURNING access_expires_at,refresh_expires_at`, [user.userId, hash(accessToken), hash(refreshToken)]);
  const accessExpiresAt = session.access_expires_at;
  const refreshExpiresAt = session.refresh_expires_at;
  return { accessToken, refreshToken, accessExpiresAt: accessExpiresAt.toISOString(), refreshExpiresAt: refreshExpiresAt.toISOString(), user: { id: user.userId, email: user.email, name: user.name, role: user.role } };
}

export async function resolveMobileAccessToken(value: string): Promise<UserSession | null> {
  const { rows } = await getDatabasePool().query<{team_id:string; email:string; full_name:string; role_key:string; city_id:string|null}>(`SELECT m.team_id,u.email,u.full_name,r.role_key,u.city_id
    FROM mobile_sessions m JOIN team_members u ON u.team_id=m.team_id JOIN roles r ON r.role_id=u.role_id
    WHERE m.access_token_hash=$1 AND m.revoked_at IS NULL AND m.access_expires_at>CURRENT_TIMESTAMP
      AND m.refresh_expires_at>CURRENT_TIMESTAMP AND u.identity_type='login_account'
      AND u.account_status='active' AND u.deleted_at IS NULL LIMIT 1`, [hash(value)]);
  const row=rows[0]; if(!row)return null;
  const role = row.role_key === 'city_admin' ? 'admin' : row.role_key === 'branch_admin' ? 'city_manager' : row.role_key;
  if(role!=='rider')return null;
  const session:UserSession={userId:row.team_id,email:row.email,name:row.full_name,role,cityId:row.city_id,expiresAt:Math.floor(Date.now()/1000)+ACCESS_SECONDS};
  return await isCurrentLoginSession(session)?session:null;
}

export async function rotateMobileSession(value:string) {
  const client=await getDatabasePool().connect();
  try {
    await client.query('BEGIN');
    const suppliedHash=hash(value);
    const found=await client.query<{session_id:string;team_id:string;email:string;full_name:string;role_key:string;city_id:string|null;refresh_token_hash:string;previous_refresh_token_hash:string|null;previous_refresh_retryable:boolean}>(`SELECT m.session_id,m.team_id,u.email,u.full_name,r.role_key,u.city_id,m.refresh_token_hash,m.previous_refresh_token_hash, COALESCE(m.previous_refresh_rotated_at > CURRENT_TIMESTAMP - INTERVAL '15 seconds',FALSE) AS previous_refresh_retryable FROM mobile_sessions m
      JOIN team_members u ON u.team_id=m.team_id JOIN roles r ON r.role_id=u.role_id
      WHERE (m.refresh_token_hash=$1 OR m.previous_refresh_token_hash=$1) AND m.revoked_at IS NULL AND m.refresh_expires_at>CURRENT_TIMESTAMP
        AND u.identity_type='login_account' AND u.account_status='active' AND u.deleted_at IS NULL FOR UPDATE OF m`,[hash(value)]);
    const row=found.rows[0]; if(!row){await client.query('COMMIT');return null;}
    const currentRole=row.role_key==='city_admin'?'admin':row.role_key==='branch_admin'?'city_manager':row.role_key;
    if(currentRole!=='rider'){await client.query('UPDATE mobile_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE session_id=$1',[row.session_id]);await client.query('COMMIT');return null;}
    if(row.refresh_token_hash!==suppliedHash){

      if(!row.previous_refresh_retryable) await client.query('UPDATE mobile_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE session_id=$1',[row.session_id]);
      await client.query('COMMIT');return null;
    }
    const accessToken=token(),refreshToken=token();

    const { rows: [session] } = await client.query<{ access_expires_at: Date; refresh_expires_at: Date }>(`UPDATE mobile_sessions SET access_token_hash=$2,previous_refresh_token_hash=refresh_token_hash,previous_refresh_rotated_at=CURRENT_TIMESTAMP,refresh_token_hash=$3,access_expires_at=CURRENT_TIMESTAMP + INTERVAL '15 minutes',refresh_expires_at=CURRENT_TIMESTAMP + INTERVAL '30 days',rotated_at=CURRENT_TIMESTAMP WHERE session_id=$1 RETURNING access_expires_at,refresh_expires_at`,[row.session_id,hash(accessToken),hash(refreshToken)]);
    const accessExpiresAt=session.access_expires_at,refreshExpiresAt=session.refresh_expires_at;
    await client.query('COMMIT');
    const role=row.role_key==='city_admin'?'admin':row.role_key==='branch_admin'?'city_manager':row.role_key;
    return {accessToken,refreshToken,accessExpiresAt:accessExpiresAt.toISOString(),refreshExpiresAt:refreshExpiresAt.toISOString(),user:{id:row.team_id,email:row.email,name:row.full_name,role}};
  } catch(e){await client.query('ROLLBACK').catch(()=>undefined);throw e;} finally{client.release();}
}

export async function revokeMobileSession(refreshToken:string) {
  await getDatabasePool().query('UPDATE mobile_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE refresh_token_hash=$1 AND revoked_at IS NULL',[hash(refreshToken)]);
}
