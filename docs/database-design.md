# NEERAV — Database Design

## Current: Better Auth

- MongoDB is used through `MONGODB_URI` and `DB_NAME=neerav`.
- Better Auth manages its own collections: `user`, `session`, `account`, `verification`, and `rateLimit`.
- The Better Auth MongoDB adapter creates required indexes and is configured with transactions disabled for standalone MongoDB compatibility.
- Core `user` fields include identity, name, email verification state, image, timestamps, and the server-controlled `role` field, which defaults to `student`.
- Google OAuth identities are stored in the `account` collection by Better Auth.
- Session records track active auth sessions; rate-limit records are used when database-backed rate limiting is enabled.

## Pending

- Collections and relationships for Question Bank, examinations, attempts, results, practice tests, and PDF/study materials.
- Domain-specific indexes, validation rules, seed data, and migration strategy.
- Product data model and any requirements for preserving or deleting auth data when user accounts are removed.