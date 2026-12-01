import * as SecureStore from 'expo-secure-store';
import { mapFieldVisitLog, parsePkrAmount } from './utils/collection-history';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
const TOKEN_KEY = 'saylani-native-session';
let refreshFlight = null;
let sessionEpoch = 0;
let lastNotificationTasks = [];
let unauthorizedHandler = null;

export class AuthExpiredError extends Error { constructor(message = 'Your session expired. Sign in again.') { super(message); this.name = 'AuthExpiredError'; } }
export const setUnauthorizedHandler = (handler) => { unauthorizedHandler = handler; };
export async function readTokens() { const raw = await SecureStore.getItemAsync(TOKEN_KEY); if (!raw) return null; try { const parsed = JSON.parse(raw); return parsed?.accessToken && parsed?.refreshToken ? parsed : null; } catch { await SecureStore.deleteItemAsync(TOKEN_KEY); return null; } }
async function saveTokens(tokens) { await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(tokens)); sessionEpoch += 1; }
export async function clearTokens() { sessionEpoch += 1; await SecureStore.deleteItemAsync(TOKEN_KEY); }

function adaptRiderData(data) {
  const profile = data.profile || {};
  const tasks = (data.tasks || []).map((row) => {
    let events = [];
    try { events = Array.isArray(row.workflow_events) ? row.workflow_events : JSON.parse(row.workflow_events || '[]'); } catch { events = []; }
    const conditionEvent = [...events].reverse().find((event) => event?.event === 'box_condition_reported');
    return ({
    id: row.task_id, assignedAt: row.notification_created_at || row.created_at || null,
    date: row.task_date, type: row.task_type, status: row.task_status,
    stage: ({ assigned: 0, departed: 1, arrived: 2, counting: 3, submitted: 4, completed: 3 })[row.workflow_stage] ?? 0,
    box: row.box_id, boxId: row.box_id, loc: [row.area, row.location_description].filter(Boolean).join(' · '),
    boxCondition: conditionEvent?.condition_status || row.box_condition || null, boxConditionNote: conditionEvent?.condition_note || '',
    amount: parsePkrAmount(row.collected_amount_pkr), collectionStatus: row.collection_status || null,
  }); });
  const collections = (data.collections || []).map((row) => ({
    id: row.collection_id, date: row.collection_date, time: row.collection_time, box: row.box_id,
    amt: parsePkrAmount(row.collection_amount_pkr), status: row.collection_status,
    handoverStatus: row.cash_handover_status, depositStatus: row.deposit_status,
  }));
  const logs = (data.fieldLogs || []).map(mapFieldVisitLog);
  return { session: true, profile, tasks, cols: collections, logs, summary: { taskCount: data.summary?.taskCount || 0, completedTasks: data.summary?.completedTasks || 0, openTasks: tasks.filter((t) => ['Assigned','In Progress','Skipped'].includes(t.status)).length, activeBoxes: data.summary?.activeBoxes || 0, collectionCount: data.summary?.collectionCount || 0, collectionTotal: Number(data.summary?.verifiedTotal || 0) }, features: { boxConditionReports: true } };
}

async function rawFetch(path, { method = 'GET', body, accessToken, timeout = 20000 } = {}) {
  if (!API_URL) throw new Error('The Saylani service URL is not configured.');
  const localHttp = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(API_URL);
  const lanHttp = /^http:\/\/(10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(:\d+)?$/i.test(API_URL);
  if (!/^https:\/\//i.test(API_URL) && !localHttp && !lanHttp) throw new Error('Use HTTPS for the Saylani service outside local development.');
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${API_URL}${path}`, { method, headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }, signal: controller.signal, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { const error = new Error(data.error || 'The request could not be completed.'); error.status = response.status; throw error; }
    return data;
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('The Saylani service timed out. Check your connection and retry.');
    if (error?.status) throw error;
    throw new Error('Could not connect to the Saylani service. Check your connection and retry.');
  } finally { clearTimeout(timer); }
}

export async function login(email, password) { const tokens = await rawFetch('/api/mobile/auth/login', { method: 'POST', body: { email, password } }); await saveTokens(tokens); return tokens; }
async function refreshTokens() {
  if (!refreshFlight) refreshFlight = (async () => {
    const epoch = sessionEpoch; const current = await readTokens(); if (!current) throw new AuthExpiredError();
    try { const next = await rawFetch('/api/mobile/auth/refresh', { method: 'POST', body: { refreshToken: current.refreshToken } }); if (epoch !== sessionEpoch) throw new AuthExpiredError(); await saveTokens(next); return next.accessToken; }
    catch (error) {
      if (error.status === 401) {
        if (epoch === sessionEpoch) { await clearTokens(); unauthorizedHandler?.(); }
        throw new AuthExpiredError();
      }
      throw error;
    }
  })().finally(() => { refreshFlight = null; });
  return refreshFlight;
}

function mapPath(path, body) {
  if (path === '/api/state') return { path: '/api/mobile/auth/me', adapt: adaptRiderData };
  if (path === '/api/notifications') return { path: '/api/dashboard/rider/notifications', adapt: (d) => { lastNotificationTasks = d.notifications || []; return { notifications: lastNotificationTasks.map((n) => ({ notification_id: n.taskId, task_id: n.taskId, event_type: 'task_assigned', title: n.taskType || 'Task update', body: `${n.boxId || ''}${n.area ? ` · ${n.area}` : ''}`, created_at: n.taskDate, read_at: n.read ? 'read' : null })), unreadCount: Number(d.unreadCount) || 0 }; } };
  const taskMatch = path.match(/^\/api\/tasks\/([^/]+)\/(progress|skip|complete|submit|condition)$/);
  if (taskMatch) {
    const [, id, action] = taskMatch; const taskPath = `/api/dashboard/tasks/${id}`;
    if (action === 'progress') {
      if (body?.taskStatus === 'Skipped') return { path: taskPath, method: 'PATCH', body: { status: 'In Progress' } };
      if (body?.taskType === 'Scheduled Collection') return { path: taskPath, method: 'PATCH', body: { status: 'In Progress', stage: ['assigned','departed','arrived','counting'][Number(body?.stage)] } };
      return { path: taskPath, method: 'PATCH', body: { status: 'In Progress' } };
    }
    if (action === 'skip') return { path: taskPath, method: 'PATCH', body: { status: 'Skipped', notes: body?.reason || '' } };
    if (action === 'complete') return { path: taskPath, method: 'PATCH', body: { status: 'Completed', notes: body?.reason || '', ...(body?.conditionStatus ? { conditionStatus: body.conditionStatus, conditionNote: body.conditionNote || '' } : {}) } };
    if (action === 'submit') return { path: `${taskPath}/collection`, method: 'POST', body: { counts: body?.counts, notes: body?.note || '', ...(body?.conditionStatus ? { boxCondition: body.conditionStatus, boxConditionNote: body.conditionNote || '' } : {}) } };
    if (action === 'condition') return { path: taskPath, method: 'PATCH', body: { conditionStatus: body?.conditionStatus, conditionNote: body?.conditionNote || '' } };
  }
  const notificationRead = path.match(/^\/api\/notifications\/([^/]+)\/read$/);
  if (notificationRead) return { path: '/api/dashboard/rider/notifications', method: 'PATCH', body: { taskIds: [decodeURIComponent(notificationRead[1])] }, adapt: () => ({ ok: true }) };
  if (path === '/api/notifications/read-all') return { path: '/api/dashboard/rider/notifications', method: 'PATCH', body: { taskIds: lastNotificationTasks.map((n) => n.taskId) }, adapt: () => ({ ok: true }) };
  throw new Error('This feature is not available through the Saylani backend.');
}

export async function request(path, _legacyToken, body) {
  if (path === '/api/auth/login') return login(body?.email, body?.password);
  if (path === '/api/auth/logout') return logout();
  const mapped = mapPath(path, body); const tokens = await readTokens(); if (!tokens) throw new AuthExpiredError();
  try { const result = await rawFetch(mapped.path, { method: mapped.method || (body === undefined ? 'GET' : 'POST'), body: mapped.body, accessToken: tokens.accessToken }); return mapped.adapt ? mapped.adapt(result) : result; }
  catch (error) {
    if (error.status !== 401) throw error;
    const latest = await readTokens();
    const accessToken = latest?.accessToken && latest.accessToken !== tokens.accessToken ? latest.accessToken : await refreshTokens();
    try {
      const result = await rawFetch(mapped.path, { method: mapped.method || (body === undefined ? 'GET' : 'POST'), body: mapped.body, accessToken });
      return mapped.adapt ? mapped.adapt(result) : result;
    } catch (retryError) {
      if (retryError.status === 401) { await clearTokens(); unauthorizedHandler?.(); throw new AuthExpiredError(); }
      throw retryError;
    }
  }
}

export async function logout() { const tokens = await readTokens(); try { if (tokens?.refreshToken) await rawFetch('/api/mobile/auth/logout', { method: 'POST', body: { refreshToken: tokens.refreshToken } }); } finally { await clearTokens(); } }
export async function restoreSession() { const tokens = await readTokens(); if (!tokens) return null; try { const data = await request('/api/state'); return { tokens: await readTokens(), state: data }; } catch (error) { if (error instanceof AuthExpiredError || error.status === 401) { await clearTokens(); return null; } throw error; } }
