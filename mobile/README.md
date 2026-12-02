# Mobile App

Expo / React Native client for SyncLift.

Expected responsibilities:
- authentication and session restore
- weekly workout feed and workout detail screens
- result submission and personal history
- leaderboard views
- admin review and publishing screens

Architecture rules:
- keep route files in `app/`
- keep business logic in `src/features/*`
- keep shared client setup in `src/lib/*`

Auth setup note:
- add `synclift://auth/callback` to Supabase Auth redirect URLs for the Expo magic-link flow
