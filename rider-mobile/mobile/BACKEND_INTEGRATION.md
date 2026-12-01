# Rider mobile API integration

The Expo client uses the Saylani Manager Next.js API and does not connect directly to PostgreSQL. Set `EXPO_PUBLIC_API_URL` to the Next.js origin. For a physical phone on the same Wi-Fi, use the development computer's LAN IPv4 address and Next.js port (usually `3000`); local HTTP is accepted only for localhost/private LAN development. Use the deployed HTTPS origin for a release build.

## Development

1. In the Manager project, configure its existing server-only environment variables and database access as usual.
2. Confirm the additive `../backend/database/migrate_mobile_sessions.sql` migration is applied in the approved development/test Manager database before testing native login. Do not apply it to production without approval and a verified backup. The mobile app does not run migrations.
3. Start Next.js from the copied Manager project with `npm run dev`. Do not start the retained legacy Rider Node server.
4. Set `EXPO_PUBLIC_API_URL=http://<computer-LAN-IP>:3000` in `mobile/.env` (or `http://localhost:3000` when testing in an emulator configured to reach the host).
5. Start the Rider app from its `mobile` directory with `npm start` and open it in Expo Go. Use an active Rider account in the development database.

## Routes used

- `POST /api/mobile/auth/login` → access and refresh tokens; tokens are stored with Expo SecureStore.
- `POST /api/mobile/auth/refresh` → rotates tokens after expiry/401.
- `POST /api/mobile/auth/logout` → revokes the refresh session.
- `GET /api/mobile/auth/me` → Rider profile, assigned tasks, collection history and summary.
- `PATCH /api/dashboard/tasks/{taskId}` → progress, skip, or permitted visit completion.
- `POST /api/dashboard/tasks/{taskId}/collection` → cash collection submission.
- `GET|PATCH /api/dashboard/rider/notifications` → task-notification list/read state.

Task/collection ownership checks remain in the Manager API. Box-condition reports are stored in the existing task workflow timeline and, for submitted collection visits, the existing `collections.box_condition` and `field_collection_logs.box_condition` columns. No box-condition migration is needed. Remote push delivery is not configured; the existing notification feed is assignment-based and supports read/unread state only.

## Migration rollback

After confirming no active native sessions need preservation, rollback can remove only the additive mobile-session objects:

```sql
DROP INDEX IF EXISTS mobile_sessions_team_active_idx;
DROP TABLE IF EXISTS mobile_sessions;
```

Do not run this rollback on production without confirming the intended environment and approval. The migration itself is unapplied by this implementation.
