# Saylani Rider Mobile

This folder contains the Expo React Native client. It uses the Saylani Manager Next.js backend in `../backend` as its only backend and uses that backend's existing PostgreSQL database. The mobile client never connects to PostgreSQL directly.

## Development

1. Configure the Manager backend's private environment in `../backend/.env.local` using `../backend/.env.example`. Keep the database URL and `AUTH_SECRET` there; never copy them into the mobile app.
2. Copy `mobile/.env.example` to `mobile/.env` and set `EXPO_PUBLIC_API_URL` to `http://<computer-LAN-IP>:3000` for Expo Go on the same Wi-Fi, or to the deployed Manager HTTPS origin. This value is public configuration, not a secret.
3. Install from this directory with `npm --prefix mobile ci`.
4. Start Next.js in `../backend` using `npm run dev`.
5. Start Expo from `mobile/` using `npx expo start --go --lan`, then scan its QR code with Expo Go.

Use a development/staging Manager database and an approved Rider test account. Native login requires the additive `../backend/database/migrate_mobile_sessions.sql` migration. Confirm the target and backup before applying it; this repository does not run the migration automatically.

## Rider features and API

Authentication, profile/dashboard data, assigned tasks, status updates, cash collection submission, box-condition reports, collection history, and the in-app task notification feed use Manager API routes. Access and refresh tokens are stored with Expo SecureStore. Ownership checks and PostgreSQL access remain server-side.

Remote push notifications are not active in this client. The old separate Rider Node backend and its duplicate notification/database setup have been removed from this system layout.

See [mobile/BACKEND_INTEGRATION.md](mobile/BACKEND_INTEGRATION.md) for route mapping and session details, and [mobile/PLAY_STORE_RELEASE.md](mobile/PLAY_STORE_RELEASE.md) for release steps.

## Android APK

The Android application ID is `org.saylani.rider`. The EAS `preview` profile builds an internal APK and validates release configuration. Configure the linked EAS `production` environment with:

- `EXPO_PUBLIC_API_URL` — the deployed Manager backend HTTPS URL.
- `EXPO_PUBLIC_PRIVACY_POLICY_URL` — a published policy HTTPS URL.
- `EXPO_PUBLIC_EAS_PROJECT_ID` — the linked EAS project UUID.

From `mobile/`, build with:

```powershell
npx eas-cli build --platform android --profile preview
```

This repository does not contain a generated APK. EAS login, project linking, signing credentials, the mobile-session migration, and real Rider acceptance testing are still required before release.
