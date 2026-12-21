# NEERAV — Security

## Authentication and sessions

- Better Auth handles email/password and Google OAuth. Passwords use Better Auth's default scrypt hashing, with an 8-character minimum and 128-character maximum.
- Email verification is excluded from the current MVP. Password reset and profile/account management are not implemented yet.
- Google OAuth uses server-side credentials; the browser only redirects through Better Auth. The Google redirect URI is `/api/auth/callback/google`.
- Sessions are stored in MongoDB with a 7-day expiration. Cookie handling, including `HttpOnly`, `Secure` in production, and `SameSite` policy, is managed by Better Auth.
- Rate limiting is stored in MongoDB for production deployments.
- The `role` user field is server-controlled and defaults to `student`; clients cannot set it.

## Secrets and environment

- `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MONGODB_URI`, and `DB_NAME` are environment-only. `.env` is ignored by Git; `.env.example` contains placeholders only.
- `MONGODB_URI` contains database credentials. Use a least-privilege database user and a connection string that is never logged or committed.
- Generate `BETTER_AUTH_SECRET` with a long random value and rotate it if it is exposed.

## Application

- Authentication configuration is server-only; the browser client calls the `/api/auth` route handlers.
- Auth forms validate input with Zod, and Better Auth validates credentials and OAuth state on the server.
- The app disables the `X-Powered-By` response header.
- Error messages shown to users are intentionally generic for credential failures.
- Security headers, HTTPS/HSTS, and production cookie configuration should be reviewed at deployment time.